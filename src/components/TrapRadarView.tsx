import React, { useMemo, useState } from 'react';
import { Play, Search, ShieldAlert } from 'lucide-react';
import type { ChapterMeta, ConfusablePair } from '../types';

interface TrapRadarViewProps {
  pairs: ConfusablePair[];
  chapters: ChapterMeta[];
  onStartTrapPractice: (pair: ConfusablePair) => void;
}

export const TrapRadarView: React.FC<TrapRadarViewProps> = ({
  pairs,
  chapters,
  onStartTrapPractice,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<number | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pairs.filter((p) => {
      if (selectedChapter !== 'all' && p.chapter !== selectedChapter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.leftTerm.toLowerCase().includes(q) ||
        p.leftDesc.toLowerCase().includes(q) ||
        p.rightTerm.toLowerCase().includes(q) ||
        p.rightDesc.toLowerCase().includes(q) ||
        p.examTip.toLowerCase().includes(q)
      );
    });
  }, [pairs, selectedChapter, query]);

  const activeChapters = useMemo(() => {
    const ids = Array.from(new Set(pairs.map((p) => p.chapter))).sort((a, b) => a - b);
    return ids.map((id) => chapters.find((c) => c.id === id)!).filter(Boolean);
  }, [pairs, chapters]);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              Sổ Bẫy Đề & Cặp Thuật Ngữ Dễ Nhầm
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-400 mt-1">
              Tổng hợp {pairs.length} bẫy kinh điển từ đề ôn cuối kỳ & giáo trình Kotler. Đọc lướt 15 phút trước giờ thi để không mất điểm oan.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm thuật ngữ (VD: Skimming, VMS...)"
              className="w-full pl-9 pr-3 py-2 rounded-xl text-sm border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-950 text-stone-900 dark:text-slate-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Filter Chips */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedChapter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
              selectedChapter === 'all'
                ? 'bg-stone-900 text-white dark:bg-indigo-600'
                : 'bg-stone-100 text-stone-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-stone-200'
            }`}
          >
            Tất cả ({pairs.length})
          </button>
          {activeChapters.map((ch) => (
            <button
              key={ch.id}
              onClick={() => setSelectedChapter(ch.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                selectedChapter === ch.id
                  ? 'bg-stone-900 text-white dark:bg-indigo-600'
                  : 'bg-stone-100 text-stone-700 dark:bg-slate-800 dark:text-slate-300 hover:bg-stone-200'
              }`}
            >
              Ch. {ch.id}
            </button>
          ))}
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-4">
        {filtered.map((pair) => (
          <article
            key={pair.id}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800">
                  Chương {pair.chapter}
                </span>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100">
                  {pair.title}
                </h2>
              </div>
              <button
                onClick={() => onStartTrapPractice(pair)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white transition shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Luyện {pair.relatedQuestionIds.length} câu liên quan
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/80 dark:border-slate-700 p-3.5 sm:p-4">
                <div className="text-sm font-bold text-indigo-800 dark:text-indigo-300 mb-1">
                  {pair.leftTerm}
                </div>
                <p className="text-xs sm:text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
                  {pair.leftDesc}
                </p>
              </div>
              <div className="rounded-xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/80 dark:border-slate-700 p-3.5 sm:p-4">
                <div className="text-sm font-bold text-emerald-800 dark:text-emerald-300 mb-1">
                  {pair.rightTerm}
                </div>
                <p className="text-xs sm:text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
                  {pair.rightDesc}
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
              <strong className="font-bold">Mẹo bắt bẫy: </strong>
              {pair.examTip}
            </div>
          </article>
        ))}

        {filtered.length === 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 p-8 text-center text-sm text-stone-500 dark:text-slate-400">
            Không tìm thấy cặp thuật ngữ nào khớp với "{query}".
          </div>
        )}
      </div>
    </div>
  );
};
