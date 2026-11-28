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
  AlertCircle,
} from 'lucide-react';

interface TranslationItem {
  id: string;
  sourceText: string;
  context: string;
  targetLang: string;
  rawOutput: string;
  createdAt: number;
}

function parseStreamOutput(raw: string) {
  const transMatch = raw.match(/\[TRANSLATION\]([\s\S]*?)(?=\[MEANING\]|\[NOTES\]|$)/);
  const meanMatch = raw.match(/\[MEANING\]([\s\S]*?)(?=\[NOTES\]|$)/);
  const notesMatch = raw.match(/\[NOTES\]([\s\S]*)$/);

  const translation = transMatch ? transMatch[1].trim() : raw.replace(/\[.*?\]/g, '').trim();
  const meaning = meanMatch ? meanMatch[1].trim() : '';
  const notesRaw = notesMatch ? notesMatch[1].trim() : '';
  const notes = notesRaw
    .split('\n')
    .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean);

  return { translation, meaning, notes };
}

export default function NaniFastPage() {
  const [inputText, setInputText] = useState('');
  const [contextText, setContextText] = useState('');
  const [targetLang, setTargetLang] = useState<'英語' | '日本語'>('英語');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [history, setHistory] = useState<TranslationItem[]>([]);
  const [currentItem, setCurrentItem] = useState<TranslationItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showToneMenu, setShowToneMenu] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('nani_fast_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setHistory(parsed);
        if (parsed.length > 0) setCurrentItem(parsed[0]);
      } catch {
        // ignore
      }
    }
  }, []);

  const saveHistory = (items: TranslationItem[]) => {
    setHistory(items);
    localStorage.setItem('nani_fast_history', JSON.stringify(items));
  };

  const handleTranslate = async (overrideTone = '', overrideText?: string) => {
    const textToTranslate = (overrideText ?? inputText).trim();
    if (!textToTranslate || loading) return;

    setLoading(true);
    setErrorMsg('');
    setShowToneMenu(false);

    const newId = Date.now().toString();
    const initialItem: TranslationItem = {
      id: newId,
      sourceText: textToTranslate,
      context: contextText,
      targetLang,
      rawOutput: '',
      createdAt: Date.now(),
    };

    setCurrentItem(initialItem);
    if (!overrideText) setInputText('');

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

      if (!res.ok || !res.body) {
        const errText = await res.text();
        setErrorMsg(errText || `エラーが発生しました (${res.status})`);
        setLoading(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setCurrentItem((prev) => (prev ? { ...prev, rawOutput: accumulated } : null));
      }

      const completedItem: TranslationItem = {
        ...initialItem,
        rawOutput: accumulated,
      };
      setCurrentItem(completedItem);
      saveHistory([completedItem, ...history.filter((h) => h.id !== newId)]);
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : '通信エラーが発生しました');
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

  const parsed = currentItem ? parseStreamOutput(currentItem.rawOutput) : null;

  return (
    <div className="flex h-screen w-full bg-[#F7F8FA] text-slate-800 overflow-hidden font-sans">
      {/* 左サイドバー：履歴 */}
      <aside className="hidden md:flex w-64 flex-col border-r border-slate-200/80 bg-[#F7F8FA] p-3 shrink-0">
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
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 rounded-lg shadow-2xs transition cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-slate-400" />
            <span>{targetLang === '英語' ? '英語 🇺🇸' : '日本語 🇯🇵'}</span>
          </button>
        </div>

        <button
          onClick={() => {
            setInputText('');
            setContextText('');
            setErrorMsg('');
          }}
          className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs py-2.5 px-3 rounded-xl border border-slate-200/90 shadow-2xs mb-4 transition cursor-pointer"
        >
          <PlusSquare className="w-4 h-4 text-slate-500" />
          <span>あたらしく翻訳</span>
        </button>

        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          {history.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">翻訳履歴がここに表示されます</p>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setCurrentItem(item);
                  setErrorMsg('');
                }}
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
                    if (currentItem?.id === item.id) setCurrentItem(filtered[0] || null);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="pt-2 border-t border-slate-200/70 text-[11px] text-slate-400 px-1">
          🔒 端末に保存済み
        </div>
      </aside>

      {/* 中央カラム：入力 */}
      <section className="w-full md:w-[350px] lg:w-[390px] p-3 md:py-4 md:pl-3 md:pr-2 flex flex-col shrink-0">
        <div className="flex-1 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col p-4">
          <div className="flex md:hidden items-center justify-between pb-3 mb-2 border-b border-slate-100">
            <span className="font-bold text-sm text-slate-800">👀 Nani!?</span>
            <button
              onClick={() => setTargetLang(targetLang === '英語' ? '日本語' : '英語')}
              className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg"
            >
              ⇄ {targetLang}
            </button>
          </div>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                handleTranslate();
              }
            }}
            placeholder="別のテキストを翻訳（Ctrl + Enter で即翻訳）"
            className="w-full flex-1 resize-none text-sm text-slate-800 placeholder-slate-400 focus:outline-none leading-relaxed"
          />

          <div className="my-2">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 focus-within:border-blue-400 focus-within:bg-white transition">
              <span className="text-xs font-bold text-slate-400">@</span>
              <input
                type="text"
                value={contextText}
                onChange={(e) => setContextText(e.target.value)}
                placeholder="文脈や訳し方を追加（例: ビジネスメールで）"
                className="w-full bg-transparent text-xs text-slate-700 placeholder-slate-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <div className="flex items-center gap-1 text-slate-400">
              <button
                onClick={() => setContextText('ビジネスメールとして丁寧で自然な表現で')}
                title="ビジネス風"
                className="p-1.5 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button
                onClick={() => setContextText('ネイティブの日常会話のようなカジュアルな表現で')}
                title="カジュアル風"
                className="p-1.5 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => handleTranslate()}
              disabled={loading || !inputText.trim()}
              className="bg-[#2B7FFF] hover:bg-blue-600 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <span>{loading ? '生成中...' : '翻訳する'}</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 右カラム：ストリーミング結果表示 */}
      <main className="flex-1 p-3 md:py-4 md:pr-4 md:pl-2 overflow-y-auto">
        <div className="min-h-full bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 md:p-8">
          {errorMsg && (
            <div className="max-w-2xl mx-auto mb-6 bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 flex items-start gap-3 text-xs leading-relaxed">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <div className="break-all">{errorMsg}</div>
            </div>
          )}

          {!currentItem ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-20 text-slate-400 space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-[#2B7FFF] flex items-center justify-center text-xl">
                👀
              </div>
              <p className="text-sm font-medium text-slate-500">
                左の枠に文章を入力して「翻訳する」を押すと、リアルタイムで翻訳が始まります
              </p>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto space-y-6">
              {/* 原文 */}
              <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-slate-200/60 space-y-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                  <span className="bg-white px-2 py-0.5 rounded border border-slate-200/80">自動検出</span>
                  <ArrowRight className="w-3 h-3 text-slate-400" />
                  <span className="bg-white px-2 py-0.5 rounded border border-slate-200/80">
                    {currentItem.targetLang}
                  </span>
                </div>
                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {currentItem.sourceText}
                </p>
              </div>

              {/* AIヘッダー */}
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
                  {loading ? '翻訳しています...' : '翻訳しました'}{' '}
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                </span>
              </div>

              {/* 翻訳結果（リアルタイム表示） */}
              <div className="space-y-4">
                <p className="text-base md:text-[17px] text-slate-900 font-medium leading-relaxed whitespace-pre-wrap min-h-[28px]">
                  {parsed?.translation || (loading ? '▍' : '')}
                </p>

                {parsed?.translation && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleCopy(parsed.translation, 'main')}
                        className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        {copiedId === 'main' ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={() => handleSpeak(parsed.translation, currentItem.targetLang)}
                        className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="relative flex items-center gap-2">
                      <button
                        onClick={() => setShowToneMenu(!showToneMenu)}
                        className="flex items-center gap-1 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs transition cursor-pointer"
                      >
                        <span>調整</span>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      </button>

                      <button
                        onClick={() => handleTranslate('', currentItem.sourceText)}
                        className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-700 bg-slate-100/80 px-3 py-1.5 rounded-lg transition cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>再翻訳</span>
                      </button>

                      {showToneMenu && (
                        <div className="absolute right-0 top-9 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-20 text-xs">
                          {[
                            { label: 'より丁寧に・ビジネス風', tone: 'より丁寧でフォーマルなビジネス表現にしてください' },
                            { label: 'カジュアル・親しみやすく', tone: '友達や同僚に話すような自然なカジュアル表現にしてください' },
                            { label: '短くシンプルに', tone: '無駄を省いて簡潔で分かりやすい表現にしてください' },
                            { label: '柔らかく角が立たないように', tone: '相手を気遣うクッション言葉を入れた柔らかい表現にしてください' },
                          ].map((option) => (
                            <button
                              key={option.label}
                              onClick={() => handleTranslate(option.tone, currentItem.sourceText)}
                              className="w-full text-left px-3.5 py-2 hover:bg-blue-50 hover:text-blue-600 text-slate-700 transition cursor-pointer"
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 意味（逆翻訳） */}
              {parsed?.meaning && (
                <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-slate-200/60 space-y-1.5">
                  <span className="inline-block text-[10px] font-bold text-slate-500 bg-slate-200/70 px-2 py-0.5 rounded">
                    意味
                  </span>
                  <p className="text-xs md:text-[13px] text-slate-700 leading-relaxed">
                    {parsed.meaning}
                  </p>
                </div>
              )}

              {/* 自然な表現・フレーズ解説 */}
              {parsed?.notes && parsed.notes.length > 0 && (
                <div className="pt-2 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <CheckCircle2 className="w-4 h-4 text-[#2B7FFF]" />
                    <span>自然な表現</span>
                  </div>
                  <ul className="space-y-2.5 pl-1">
                    {parsed.notes.map((point, idx) => (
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
          )}
        </div>
      </main>
    </div>
  );
}
