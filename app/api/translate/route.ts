export const runtime = 'edge';

const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.6-flash'];

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return new Response('エラー: Vercelの環境変数に GEMINI_API_KEY が設定されていません。', {
        status: 500,
      });
    }

    const { text, context, targetLang = '英語', tone = '' } = await req.json();
    if (!text || !text.trim()) {
      return new Response('エラー: テキストを入力してください。', { status: 400 });
    }

    const prompt = `あなたは高速・高精度なバイリンガル翻訳AI「Nani」です。
入力文を分析し、ターゲット言語へ自然に翻訳してください（入力がすでにターゲット言語の場合は日本語へ翻訳）。

【入力文】:
${text}

【ターゲット言語】: ${targetLang}
【文脈・指示】: ${context || 'なし'}
【トーン】: ${tone || '自然で適切'}

必ず以下の区切りタグをそのまま使って、余計な前置きなしで即座に出力してください：

[TRANSLATION]
最も自然で適切な翻訳文のみをここに書く

[MEANING]
翻訳文を元の言語に直訳・逆翻訳した確認用の意味を1〜2文で書く

[NOTES]
• 全体的なトーンや場面（ビジネス・日常など）についての短いコメント
• 重要なフレーズを「"..."」で引用し、ニュアンスや別の言い換え案を解説
• もう1つの注目表現についての短いアドバイス`;

    let upstreamRes: Response | null = null;
    let lastError = '';

    for (const model of MODELS) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (res.ok && res.body) {
        upstreamRes = res;
        break;
      } else {
        const errText = await res.text();
        lastError = `${model}: ${errText}`;
      }
    }

    if (!upstreamRes || !upstreamRes.body) {
      return new Response(`AI接続エラー: ${lastError}`, { status: 502 });
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const stream = new ReadableStream({
      async start(controller) {
        const reader = upstreamRes!.body!.getReader();
        let buffer = '';

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              const jsonStr = line.slice(6).trim();
              if (!jsonStr || jsonStr === '[DONE]') continue;

              try {
                const parsed = JSON.parse(jsonStr);
                const chunkText = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (chunkText) {
                  controller.enqueue(encoder.encode(chunkText));
                }
              } catch {
                // 不完全なチャンクはスキップ
              }
            }
          }
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '不明なエラー';
    return new Response(`サーバーエラー: ${msg}`, { status: 500 });
  }
}
