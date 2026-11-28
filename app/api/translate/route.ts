import { NextResponse } from 'next/server';

const MODELS = ['gemini-3.8-flash', 'gemini-3.1-flash-lite'];

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'APIキーが読み込めません。Vercelの Environment Variables に GEMINI_API_KEY を設定して Redeploy してください。' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const text = (body.text || '').trim();
    const context = (body.context || '').trim();
    const targetLang = body.targetLang || '英語';
    const tone = (body.tone || '').trim();

    if (!text) {
      return NextResponse.json({ error: '翻訳するテキストを入力してください。' }, { status: 400 });
    }

    const prompt = `あなたはバイリンガル翻訳AI「Nani」です。
以下の入力文を「${targetLang}」へ自然に翻訳してください（入力文がすでに${targetLang}の場合は日本語へ翻訳）。

【入力文】:
${text}

【文脈・指示】: ${context || 'なし'}
【トーン】: ${tone || '自然で適切'}

必ず以下のJSON形式のみで返答してください（前置きや\`\`\`は不要）：
{
  "translation": "最も自然な翻訳文",
  "meaning": "翻訳文を元の言語に直訳・逆翻訳した確認用の意味",
  "notes": [
    "全体的なトーンや場面についての短いコメント",
    "重要なフレーズを引用（\"...\"）し、ニュアンスや言い換え案を解説"
  ]
}`;

    let lastError = '';

    for (const model of MODELS) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      const data = await res.json();

      if (res.ok) {
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        return NextResponse.json(JSON.parse(cleaned));
      }

      lastError = data?.error?.message || `HTTP ${res.status}`;
    }

    return NextResponse.json({ error: `Gemini APIエラー: ${lastError}` }, { status: 502 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'サーバーエラーが発生しました';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
