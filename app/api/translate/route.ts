import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Vercelの環境変数に GEMINI_API_KEY が設定されていません。' },
        { status: 500 }
      );
    }

    const { text, context, targetLang = '英語', tone = '' } = await req.json();

    if (!text) {
      return NextResponse.json({ error: 'テキストが空です' }, { status: 400 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.8-flash',
      generationConfig: { responseMimeType: 'application/json' },
    });

    const prompt = `
あなたは優秀なバイリンガル翻訳AI「Nani」です。
以下の入力テキストを分析し、指定された言語（デフォルトは英語、入力が英語の場合は日本語）へ自然に翻訳してください。

【入力テキスト】:
${text}

【指定ターゲット言語】: ${targetLang}
【追加の文脈・訳し方指定】: ${context || 'なし'}
【トーン調整】: ${tone || '標準（自然で適切）'}

必ず以下のJSONフォーマットのみで出力してください：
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
}
`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const parsedData = JSON.parse(responseText);

    return NextResponse.json(parsedData);
  } catch (error: any) {
    console.error('Translation API Error:', error);
    return NextResponse.json(
      { error: error?.message || 'AI翻訳処理中にエラーが発生しました' },
      { status: 500 }
    );
  }
}
