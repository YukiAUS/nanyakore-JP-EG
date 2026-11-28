'use client';

import { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Volume2,
  PlusSquare,
  SlidersHorizontal,
  Sparkles,
  ArrowRight,
  ArrowLeftRight,
  Send,
  Trash2,
  CheckCircle2,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';

interface TranslationItem {
  id: string;
  sourceText: string;
  context: string;
  sourceLang: string;
  targetLang: string;
  translation: string;
  backTranslation: string;
  naturalnessTitle: string;
  critiques: string[];
  createdAt: number;
}

export default function NaniClonePage() {
  const [inputText, setInputText] = useState('');
  const [contextText, setContextText] = useState('');
  const [targetLang, setTargetLang] = useState<'英語' | '日本語'>('英語');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<TranslationItem[]>([]);
  const [currentItem, setCurrentItem] = useState<TranslationItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showToneMenu, setShowToneMenu] = useState(false);

  // ローカルストレージから履歴を読み込み
  useEffect(() => {
    const saved = localStorage.getItem('nani_clone_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setHistory(parsed);
        if (parsed.length > 0) setCurrentItem(parsed[0]);
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const saveHistory = (newHistory: TranslationItem[]) => {
    setHistory(newHistory);
    localStorage.setItem('nani_clone_history', JSON.stringify(newHistory));
  };

  const handleTranslate = async (overrideTone = '', overrideText?: string) => {
    const textToTranslate = overrideText ?? inputText;
    if (!textToTranslate.trim()) return;

    setLoading(true);
    setShowToneMenu(false);

    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToTranslate,
          context: contextText,
          targetLang,
          tone: overrideTone,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(`エラー: ${data.error || '翻訳に失敗しました'}`);
        return;
      }

      const newItem: TranslationItem = {
        id: Date.now().toString(),
        sourceText: textToTranslate,
        context: contextText,
        sourceLang: data.sourceLang || '日本語',
        targetLang: data.targetLang || targetLang,
        translation: data.translation,
        backTranslation: data.backTranslation,
        naturalnessTitle: data.naturalnessTitle || '自然な表現',
        critiques: data.critiques || [],
        createdAt: Date.now(),
      };

      setCurrentItem(newItem);
      saveHistory([newItem, ...history]);
      if (!overrideText) {
        setInputText('');
      }
    } catch (err) {
      alert('通信エラーが発生しました。インターネット接続またはVercelの設定を確認してください。');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleSpeak = (text: string, lang: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang.includes('英') ? 'en-US' : 'ja-JP';
    window.speechSynthesis.speak(utterance);
  };

  const startNew = () => {
    setInputText('');
    setContextText('');
  };

  return (
    <div className="flex h-screen w-full bg-[#F7F8FA] text-slate-800 overflow-hidden font-sans">
      {/* 左サイドバー：履歴一覧 */}
      <aside className="hidden md:flex w-64 flex-col border-r border-slate-200/80 bg-[#F7F8FA] p-3 shrink-0">
        {/* ロゴ＆言語切替 */}
        <div className="flex items-center justify-between px-1 mb-3">
          <div className="w-8 h-8 rounded-full bg-[#2B7FFF] flex items-center justify-center shadow-sm">
            <div className="flex gap-1">
              <span className="w-2 h-2.5 bg-white rounded-full flex items-center justify-center">
                <span className="w-1 h-1 bg-slate-900 rounded-full" />
              </span>
              <span className="w-2 h-2.5 bg-white rounded-full flex items-center justify-center">
                <span className="w-1 h-1 bg-slate-900 rounded-full" />
              </span>
            </div>
          </div>

          <button
            onClick={() => setTargetLang(targetLang === '英語' ? '日本語' : '英語')}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 rounded-lg shadow-2xs transition"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-slate-400" />
            <span>{targetLang === '英語' ? '英語 🇺🇸' : '日本語 🇯🇵'}</span>
          </button>
        </div>

        {/* あたらしく翻訳ボタン */}
        <button
          onClick={startNew}
          className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs py-2.5 px-3 rounded-xl border border-slate-200/90 shadow-2xs mb-4 transition"
        >
          <PlusSquare className="w-4 h-4 text-slate-500" />
          <span>あたらしく翻訳</span>
        </button>

        {/* 履歴リスト */}
        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          {history.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">翻訳履歴がここに表示されます</p>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                onClick={() => setCurrentItem(item)}
                className={`group flex items-center justify-between px-3 py-2 rounded-lg text-xs cursor-pointer transition ${
                  currentItem?.id === item.id
                    ? 'bg-slate-200/80 font-semibold text-slate-900'
                    : 'text-slate-600 hover:bg-slate-200/40'
                }`}
              >
                <span className="truncate pr-2">{item.sourceText}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const filtered = history.filter((h) => h.id !== item.id);
                    saveHistory(filtered);
                    if (currentItem?.id === item.id) {
                      setCurrentItem(filtered[0] || null);
                    }
                  }}
                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="pt-2 border-t border-slate-200/70 text-[11px] text-slate-400 flex items-center justify-between px-1">
          <span>🔒 端末に保存済み</span>
        </div>
      </aside>

      {/* 中央カラム：入力エリア */}
      <section className="w-full md:w-[340px] lg:w-[380px] p-3 md:py-4 md:pl-3 md:pr-2 flex flex-col shrink-0">
        <div className="flex-1 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col p-4">
          {/* モバイル用ヘッダー */}
          <div className="flex md:hidden items-center justify-between pb-3 mb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-[#2B7FFF] flex items-center justify-center text-white text-xs font-bold">
                👀
              </div>
              <span className="font-bold text-sm text-slate-800">Nani!?</span>
            </div>
            <button
              onClick={() => setTargetLang(targetLang === '英語' ? '日本語' : '英語')}
              className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg"
            >
              ⇄ {targetLang}
            </button>
          </div>

          {/* テキスト入力 */}
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                handleTranslate();
              }
            }}
            placeholder="別のテキストを翻訳"
            className="w-full flex-1 resize-none text-sm text-slate-800 placeholder-slate-400 focus:outline-none leading-relaxed"
          />

          {/* @ 文脈や訳し方を追加 */}
          <div className="my-2">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 focus-within:border-blue-400 focus-within:bg-white transition">
              <span className="text-xs font-bold text-slate-400">@</span>
              <input
                type="text"
                value={contextText}
                onChange={(e) => setContextText(e.target.value)}
                placeholder="文脈や訳し方を追加（例: ビジネスメールで丁寧に）"
                className="w-full bg-transparent text-xs text-slate-700 placeholder-slate-400 focus:outline-none"
              />
            </div>
          </div>

          {/* 下部ツールバー */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <div className="flex items-center gap-2 text-slate-400">
              <button
                onClick={() => setContextText('ビジネスメールとして丁寧で自然な表現にしてください')}
                title="ビジネス風に設定"
                className="p-1.5 hover:bg-slate-100 rounded-lg transition text-xs flex items-center gap-1"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button
                onClick={() => setContextText('ネイティブが日常会話で使うカジュアルな表現にしてください')}
                title="カジュアル風に設定"
                className="p-1.5 hover:bg-slate-100 rounded-lg transition text-xs flex items-center gap-1"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => handleTranslate()}
              disabled={loading || !inputText.trim()}
              className="bg-[#2B7FFF] hover:bg-blue-600 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              {loading ? (
                <span>翻訳中...</span>
              ) : (
                <>
                  <span>翻訳する</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* 右カラム：翻訳結果＆詳細解説 */}
      <main className="flex-1 p-3 md:py-4 md:pr-4 md:pl-2 overflow-y-auto">
        <div className="min-h-full bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 md:p-8">
          {!currentItem && !loading ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-20 text-slate-400 space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-[#2B7FFF] flex items-center justify-center text-xl">
                👀
              </div>
              <p className="text-sm font-medium text-slate-500">
                左の枠に文章を入力して翻訳すると、ここに詳しい解説が表示されます
              </p>
            </div>
          ) : loading ? (
            <div className="max-w-2xl mx-auto py-12 space-y-4 animate-pulse">
              <div className="h-24 bg-slate-100 rounded-2xl" />
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-blue-200" />
                <div className="h-4 w-32 bg-slate-100 rounded" />
              </div>
              <div className="h-32 bg-slate-100 rounded-2xl" />
              <div className="h-40 bg-slate-100 rounded-2xl" />
            </div>
          ) : (
            currentItem && (
              <div className="max-w-2xl mx-auto space-y-6">
                {/* 1. 原文カード */}
                <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-slate-200/60 space-y-2.5">
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200/80">
                      {currentItem.sourceLang}
                    </span>
                    <ArrowRight className="w-3 h-3 text-slate-400" />
                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200/80">
                      {currentItem.targetLang}
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {currentItem.sourceText}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => handleCopy(currentItem.sourceText, 'src')}
                      className="text-slate-400 hover:text-slate-600 p-1 rounded transition"
                      title="原文をコピー"
                    >
                      {copiedId === 'src' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* 2. AIステータスヘッダー */}
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-[#2B7FFF] flex items-center justify-center shadow-2xs">
                    <div className="flex gap-0.5">
                      <span className="w-1.5 h-2 bg-white rounded-full flex items-center justify-center">
                        <span className="w-0.5 h-0.5 bg-slate-900 rounded-full" />
                      </span>
                      <span className="w-1.5 h-2 bg-white rounded-full flex items-center justify-center">
                        <span className="w-0.5 h-0.5 bg-slate-900 rounded-full" />
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    翻訳しました <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  </span>
                </div>

                {/* 3. メイン翻訳結果 */}
                <div className="space-y-4">
                  <p className="text-base md:text-[17px] text-slate-900 font-medium leading-relaxed whitespace-pre-wrap">
                    {currentItem.translation}
                  </p>

                  {/* アクションバー（コピー・音声・調整） */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleCopy(currentItem.translation, 'main')}
                        className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 px-2.5 py-1.5 rounded-lg transition"
                      >
                        {copiedId === 'main' ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={() => handleSpeak(currentItem.translation, currentItem.targetLang)}
                        className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 px-2.5 py-1.5 rounded-lg transition"
                        title="音声を聞く"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* トーン調整ドロップダウン */}
                    <div className="relative flex items-center gap-2">
                      <button
                        onClick={() => setShowToneMenu(!showToneMenu)}
                        className="flex items-center gap-1 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs transition"
                      >
                        <span>調整</span>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      </button>

                      <button
                        onClick={() => handleTranslate('', currentItem.sourceText)}
                        className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-700 bg-slate-100/80 px-3 py-1.5 rounded-lg transition"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>再翻訳</span>
                      </button>

                      {showToneMenu && (
                        <div className="absolute right-0 top-9 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-20 text-xs">
                          {[
                            { label: 'より丁寧に・ビジネス風', tone: 'より丁寧でフォーマルなビジネス表現にしてください' },
                            { label: 'カジュアル・親しみやすく', tone: '友達や同僚に話すような自然なカジュアル表現にしてください' },
                            { label: '短くシンプルに', tone: '無駄を省いて簡潔で分かりやすい表現にしてください' },
                            { label: '柔らかく角が立たないように', tone: '相手を気遣うクッション言葉を入れた柔らかい表現にしてください' },
                          ].map((option) => (
                            <button
                              key={option.label}
                              onClick={() => handleTranslate(option.tone, currentItem.sourceText)}
                              className="w-full text-left px-3.5 py-2 hover:bg-blue-50 hover:text-blue-600 text-slate-700 transition"
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 4. 「意味（逆翻訳）」ボックス */}
                {currentItem.backTranslation && (
                  <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-slate-200/60 space-y-1.5">
                    <span className="inline-block text-[10px] font-bold text-slate-500 bg-slate-200/70 px-2 py-0.5 rounded">
                      意味
                    </span>
                    <p className="text-xs md:text-[13px] text-slate-700 leading-relaxed">
                      {currentItem.backTranslation}
                    </p>
                  </div>
                )}

                {/* 5. 「自然な表現」フレーズ別解説 */}
                {currentItem.critiques && currentItem.critiques.length > 0 && (
                  <div className="pt-2 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <CheckCircle2 className="w-4 h-4 text-[#2B7FFF]" />
                      <span>{currentItem.naturalnessTitle}</span>
                    </div>
                    <ul className="space-y-2.5 pl-1">
                      {currentItem.critiques.map((point, idx) => (
                        <li
                          key={idx}
                          className="text-xs md:text-[13px] text-slate-600 leading-relaxed flex items-start gap-2.5"
                        >
                          <span className="text-slate-400 mt-1">•</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}
