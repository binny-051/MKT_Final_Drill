import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import { formatDuration } from '../lib/quizEngine';
import type { ActiveSession, ChapterMeta, Question } from '../types';

interface ResultsViewProps {
  session: ActiveSession;
  chapters: ChapterMeta[];
  onRetryWeakFromSession: (weakQuestions: Question[]) => void;
  onRetryAllSameMode: () => void;
  onBackHome: () => void;
}

type ReviewFilter = 'all' | 'wrong' | 'guessed';

export const ResultsView: React.FC<ResultsViewProps> = ({
  session,
  chapters,
  onRetryWeakFromSession,
  onRetryAllSameMode,
  onBackHome,
}) => {
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const elapsedSec = Math.max(
    1,
    Math.round(((session.submittedAt ?? Date.now()) - session.startedAt) / 1000)
  );

  const stats = useMemo(() => {
    let cleanCorrect = 0;
    let guessedCorrect = 0;
    let wrong = 0;
    let unanswered = 0;
    const byChapter = new Map<number, { total: number; ok: number }>();

    for (const it of session.items) {
      const ch = it.question.chapter;
      const rec = byChapter.get(ch) ?? { total: 0, ok: 0 };
      rec.total += 1;

      if (it.selectedOrigKey === null) {
        unanswered += 1;
      } else if (it.selectedOrigKey === it.question.correctKey) {
        rec.ok += 1;
        if (it.guessed) guessedCorrect += 1;
        else cleanCorrect += 1;
      } else {
        wrong += 1;
      }
      byChapter.set(ch, rec);
    }

    const totalCorrect = cleanCorrect + guessedCorrect;
    const pct = Math.round((totalCorrect / session.items.length) * 100);
    return {
      cleanCorrect,
      guessedCorrect,
      totalCorrect,
      wrong,
      unanswered,
      pct,
      byChapter,
    };
  }, [session.items]);

  const weakItemsInSession = useMemo(
    () =>
      session.items.filter(
        (it) =>
          it.selectedOrigKey === null ||
          it.selectedOrigKey !== it.question.correctKey ||
          it.guessed
      ),
    [session.items]
  );

  const filteredItems = useMemo(() => {
    return session.items.filter((it) => {
      if (filter === 'wrong') {
        return it.selectedOrigKey === null || it.selectedOrigKey !== it.question.correctKey;
      }
      if (filter === 'guessed') {
        return it.guessed;
      }
      return true;
    });
  }, [session.items, filter]);

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
      {/* Top Score Summary */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              Kết quả bài làm
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-slate-100 mt-1">
              {session.config.title}
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-slate-400 mt-0.5">
              Thời gian hoàn thành: <strong className="text-stone-800 dark:text-slate-200">{formatDuration(elapsedSec)}</strong>
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-3xl sm:text-4xl font-extrabold text-indigo-700 dark:text-indigo-400">
                {stats.totalCorrect}/{session.items.length}
              </div>
              <div className="text-xs font-semibold text-stone-500 dark:text-slate-400">
                Đạt {stats.pct}% chính xác
              </div>
            </div>
          </div>
        </div>

        {/* Stat Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
          <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-3">
            <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">Đúng chắc</div>
            <div className="text-xl font-bold text-emerald-800 dark:text-emerald-200 mt-0.5">{stats.cleanCorrect}</div>
          </div>
          <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 p-3">
            <div className="text-xs text-amber-800 dark:text-amber-300 font-medium">Đúng (Đoán mò)</div>
            <div className="text-xl font-bold text-amber-900 dark:text-amber-200 mt-0.5">{stats.guessedCorrect}</div>
          </div>
          <div className="rounded-xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 p-3">
            <div className="text-xs text-rose-700 dark:text-rose-300 font-medium">Trả lời sai</div>
            <div className="text-xl font-bold text-rose-800 dark:text-rose-200 mt-0.5">{stats.wrong}</div>
          </div>
          <div className="rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 p-3">
            <div className="text-xs text-stone-600 dark:text-slate-400 font-medium">Bỏ trống</div>
            <div className="text-xl font-bold text-stone-800 dark:text-slate-200 mt-0.5">{stats.unanswered}</div>
          </div>
        </div>

        {/* Per-chapter Breakdown */}
        {stats.byChapter.size > 1 && (
          <div className="mt-5 pt-5 border-t border-stone-100 dark:border-slate-800">
            <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400 mb-3">
              Phân tích theo chương trong bài này
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {Array.from(stats.byChapter.entries())
                .sort((a, b) => a[0] - b[0])
                .map(([chId, rec]) => {
                  const meta = chapters.find((c) => c.id === chId);
                  const chPct = Math.round((rec.ok / rec.total) * 100);
                  return (
                    <div
                      key={chId}
                      className="rounded-xl bg-stone-50 dark:bg-slate-800/50 border border-stone-200/70 dark:border-slate-700 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-medium text-stone-700 dark:text-slate-300 truncate">
                        {meta?.shortTitle ?? `Chương ${chId}`}
                      </span>
                      <span
                        className={`font-bold shrink-0 ${
                          chPct >= 80
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : chPct >= 50
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {rec.ok}/{rec.total} ({chPct}%)
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          {weakItemsInSession.length > 0 && (
            <button
              onClick={() => onRetryWeakFromSession(weakItemsInSession.map((it) => it.question))}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold bg-amber-600 hover:bg-amber-700 text-white transition cursor-pointer"
            >
              <Target className="w-4 h-4" />
              Ôn lại ngay {weakItemsInSession.length} câu sai & đoán mò
            </button>
          )}
          <button
            onClick={onRetryAllSameMode}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-800 dark:text-slate-200 hover:bg-stone-50 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Làm đề mới cùng chế độ
          </button>
          <button
            onClick={onBackHome}
            className="sm:ml-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Về trang chủ
          </button>
        </div>
      </section>

      {/* Detailed Inline Review */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
            Xem lại chi tiết & Giải thích
          </h2>
          <div className="flex items-center gap-1.5 bg-stone-200/70 dark:bg-slate-900 p-1 rounded-xl border border-stone-200 dark:border-slate-800">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                filter === 'all' ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-100 shadow-xs' : 'text-stone-600 dark:text-slate-400'
              }`}
            >
              Tất cả ({session.items.length})
            </button>
            <button
              onClick={() => setFilter('wrong')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                filter === 'wrong' ? 'bg-white dark:bg-slate-800 text-rose-700 dark:text-rose-300 shadow-xs' : 'text-stone-600 dark:text-slate-400'
              }`}
            >
              Sai / Trống ({stats.wrong + stats.unanswered})
            </button>
            <button
              onClick={() => setFilter('guessed')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                filter === 'guessed' ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 shadow-xs' : 'text-stone-600 dark:text-slate-400'
              }`}
            >
              Đoán mò ({session.items.filter((i) => i.guessed).length})
            </button>
          </div>
        </div>

        {filteredItems.map((it) => {
          const q = it.question;
          const chMeta = chapters.find((c) => c.id === q.chapter);
          const isRight = it.selectedOrigKey === q.correctKey;
          const selectedOpt = it.shuffledOptions.find((o) => o.origKey === it.selectedOrigKey);
          const correctOpt = it.shuffledOptions.find((o) => o.origKey === q.correctKey);

          return (
            <article
              key={q.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-300">
                    {q.displayNum}
                  </span>
                  <span className="text-xs text-stone-500 dark:text-slate-400">
                    {chMeta?.shortTitle}
                  </span>
                  {it.guessed && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <HelpCircle className="w-3 h-3" /> Đoán mò
                    </span>
                  )}
                </div>
                {isRight ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                )}
              </div>

              <p className="text-sm sm:text-base font-semibold text-stone-900 dark:text-slate-100">
                {q.stem}
              </p>

              <div className="text-xs sm:text-sm space-y-1">
                {!isRight && (
                  <div className="text-rose-700 dark:text-rose-300">
                    <strong>Bạn chọn:</strong>{' '}
                    {selectedOpt ? `${selectedOpt.displayKey}) ${selectedOpt.text}` : 'Chưa trả lời'}
                  </div>
                )}
                <div className="text-emerald-700 dark:text-emerald-300">
                  <strong>Đáp án đúng:</strong> {correctOpt?.displayKey}) {correctOpt?.text}
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200/70 dark:border-slate-700 p-3 text-xs sm:text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
                <div>{q.explanation}</div>
                {chMeta && (
                  <div className="mt-2 pt-2 border-t border-stone-200/70 dark:border-slate-700 text-[11px] text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>{chMeta.kotlerRef}</span>
                  </div>
                )}
              </div>
            </article>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 p-8 text-center text-sm text-stone-500 dark:text-slate-400">
            Không có câu nào trong mục lọc này.
          </div>
        )}
      </section>
    </div>
  );
};
