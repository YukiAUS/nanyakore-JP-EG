import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Vercelの環境変数に GEMINI_API_KEY が設定されていません。' },
        { status: 500 }
      );
    }

    const { text, context, targetLang = '英語', tone = '' } = await req.json();

    if (!text || !text.trim()) {
      return NextResponse.json({ error: 'テキストが空です' }, { status: 400 });
    }

    const prompt = `あなたは優秀なバイリンガル翻訳AI「Nani」です。
以下の入力テキストを分析し、指定された言語（デフォルトは英語、入力が英語の場合は日本語）へ自然に翻訳してください。

【入力テキスト】:
${text}

【指定ターゲット言語】: ${targetLang}
【追加の文脈・訳し方指定】: ${context || 'なし'}
【トーン調整】: ${tone || '標準（自然で適切）'}

必ず以下のJSONフォーマットのみで出力してください（マークダウン記号は不要）：
{
  "sourceLang": "入力された言語名（例: 日本語, 英語）",
  "targetLang": "翻訳先の言語名（例: 英語, 日本語）",
  "translation": "最も自然で適切な翻訳文",
  "backTranslation": "翻訳文を元の言語に直訳・逆翻訳した確認用の文章（「意味」欄に表示されます）",
  "naturalnessTitle": "自然な表現（または調整済みの表現）",
  "critiques": [
    "全体的なトーンやビジネス・日常での適切さについてのコメント",
    "翻訳文中の重要なフレーズを引用（\"...\"）し、そのニュアンスや別表現の提案をする解説1",
    "翻訳文中の別のフレーズを引用（\"...\"）し、丁寧さや自然さについて解説するコメント2"
  ]
}`;

    const apiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    const apiData = await apiRes.json();

    if (!apiRes.ok) {
      const msg = apiData?.error?.message || `API Error (${apiRes.status})`;
      return NextResponse.json({ error: msg }, { status: apiRes.status });
    }

    const rawText = apiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsedData = JSON.parse(cleanedJson);

    return NextResponse.json(parsedData);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'AI翻訳処理中にエラーが発生しました';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
