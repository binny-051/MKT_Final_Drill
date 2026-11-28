import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  HelpCircle,
  LayoutGrid,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { formatDuration } from '../lib/quizEngine';
import type { ActiveSession, ChapterMeta, QuestionProgress } from '../types';

interface QuizViewProps {
  session: ActiveSession;
  chapters: ChapterMeta[];
  caseScenario: string;
  progress: Record<string, QuestionProgress>;
  onSelectOption: (itemIndex: number, origKey: string) => void;
  onToggleGuess: (itemIndex: number) => void;
  onNavigate: (nextIndex: number) => void;
  onToggleInstantFeedback: () => void;
  onSubmitSession: () => void;
  onExitSession: () => void;
}

const CUE_WORDS_RE = /\b(EXCEPT|NOT|EXCLUDING|FALSE|TRUE|MOST|LEAST|FIRST|PRIMARY|ONLY)\b/g;

function renderHighlightedStem(stem: string): React.ReactNode {
  const parts = stem.split(CUE_WORDS_RE);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span
        key={i}
        className="px-1 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 font-bold"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export const QuizView: React.FC<QuizViewProps> = ({
  session,
  chapters,
  caseScenario,
  progress,
  onSelectOption,
  onToggleGuess,
  onNavigate,
  onToggleInstantFeedback,
  onSubmitSession,
  onExitSession,
}) => {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [caseSheetOpen, setCaseSheetOpen] = useState(false);
  const [kotlerOpen, setKotlerOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number | null>(session.config.timedSeconds);

  const items = session.items;
  const idx = session.currentIndex;
  const item = items[idx];
  const q = item.question;
  const chMeta = chapters.find((c) => c.id === q.chapter);

  const isTimed = session.config.timedSeconds !== null;
  const hasCase = q.isCase || items.some((it) => it.question.isCase);
  const answeredCount = items.filter((it) => it.selectedOrigKey !== null).length;

  // Countdown timer for timed mock exams
  useEffect(() => {
    if (session.config.timedSeconds === null) {
      setRemainingSec(null);
      return;
    }
    const deadline = session.startedAt + session.config.timedSeconds * 1000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        onSubmitSession();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session.startedAt, session.config.timedSeconds, onSubmitSession]);

  // Reset per-question Kotler accordion when moving questions
  useEffect(() => {
    setKotlerOpen(false);
  }, [idx]);

  // Desktop keyboard shortcuts: 1-5 select option, G toggle guess, ArrowLeft/ArrowRight/Enter navigate
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key >= '1' && e.key <= '5') {
        const optIdx = Number(e.key) - 1;
        const opt = item.shuffledOptions[optIdx];
        if (opt && !(session.instantFeedback && item.revealed)) {
          e.preventDefault();
          onSelectOption(idx, opt.origKey);
        }
      } else if (e.key.toLowerCase() === 'g') {
        if (!(session.instantFeedback && item.revealed)) {
          e.preventDefault();
          onToggleGuess(idx);
        }
      } else if (e.key === 'ArrowRight' || (e.key === 'Enter' && !paletteOpen)) {
        e.preventDefault();
        if (idx < items.length - 1) onNavigate(idx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (idx > 0) onNavigate(idx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [idx, item, items.length, onNavigate, onSelectOption, onToggleGuess, paletteOpen, session.instantFeedback]);

  const showFeedback = session.instantFeedback && item.revealed && item.selectedOrigKey !== null;
  const isCorrect = item.selectedOrigKey === q.correctKey;
  const correctOpt = item.shuffledOptions.find((o) => o.origKey === q.correctKey);
  const qProg = progress[q.id];

  const timerTone =
    remainingSec !== null && remainingSec <= 60
      ? 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800 animate-pulse'
      : remainingSec !== null && remainingSec <= 300
      ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800'
      : 'bg-stone-100 text-stone-800 border-stone-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';

  const renderPaletteGrid = () => (
    <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-1.5">
      {items.map((it, i) => {
        const current = i === idx;
        let cls = 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
        if (it.revealed && session.instantFeedback && it.selectedOrigKey !== null) {
          if (it.selectedOrigKey === it.question.correctKey) {
            cls = it.guessed
              ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700'
              : 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700';
          } else {
            cls = 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-700';
          }
        } else if (it.selectedOrigKey !== null) {
          cls = it.guessed
            ? 'bg-amber-100 text-amber-900 border-amber-400 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700'
            : 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500';
        }
        return (
          <button
            key={it.question.id + '-' + i}
            onClick={() => {
              onNavigate(i);
              setPaletteOpen(false);
            }}
            className={`h-9 rounded-lg text-xs font-bold border transition ${cls} ${
              current ? 'ring-2 ring-indigo-600 dark:ring-indigo-400 ring-offset-1 dark:ring-offset-slate-900' : ''
            }`}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] sm:min-h-[calc(100dvh-4rem)] flex flex-col">
      {/* Sub-header Bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-stone-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={onExitSession}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Thoát</span>
            </button>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-stone-900 dark:text-slate-100 truncate">
                {session.config.title}
              </div>
              <div className="text-[11px] text-stone-500 dark:text-slate-400">
                Câu {idx + 1}/{items.length} · Đã chọn {answeredCount}/{items.length}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Timer */}
            {remainingSec !== null && (
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold ${timerTone}`}>
                <Clock className="w-3.5 h-3.5" />
                {formatDuration(remainingSec)}
              </div>
            )}

            {/* Instant Feedback Toggle (untimed modes only) */}
            {!isTimed && (
              <button
                onClick={onToggleInstantFeedback}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition ${
                  session.instantFeedback
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-stone-100 text-stone-700 border-stone-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                }`}
                title="Chuyển giữa Chấm ngay từng câu và Làm hết mới nộp"
              >
                {session.instantFeedback ? 'Chấm ngay' : 'Nộp một thể'}
              </button>
            )}

            {/* Ch2 study notes button if applicable */}
            {chMeta?.studyNotes && chMeta.studyNotes.length > 0 && (
              <button
                onClick={() => setNotesOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs font-semibold text-stone-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800"
              >
                <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden sm:inline">Ghi chú Ch.2</span>
              </button>
            )}

            {/* Mobile/Tablet Palette Button */}
            <button
              onClick={() => setPaletteOpen(true)}
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-xs font-semibold text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-800"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{idx + 1}/{items.length}</span>
            </button>

            <button
              onClick={onSubmitSession}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 text-white transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Nộp bài
            </button>
          </div>
        </div>

        {/* Thin Progress Bar */}
        <div className="h-1 w-full bg-stone-100 dark:bg-slate-800">
          <div
            className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
            style={{ width: `${Math.round(((idx + 1) / items.length) * 100)}%` }}
          />
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-8">
        {/* Mobile Case Scenario Trigger + Mode Switch */}
        <div className="flex items-center justify-between gap-2 mb-3 md:hidden">
          {hasCase && (
            <button
              onClick={() => setCaseSheetOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
            >
              <FileText className="w-3.5 h-3.5" />
              Xem tình huống GreenTech
            </button>
          )}
          {!isTimed && (
            <button
              onClick={onToggleInstantFeedback}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 text-[11px] font-semibold text-stone-600 dark:text-slate-300 bg-white dark:bg-slate-900"
            >
              Chế độ: {session.instantFeedback ? 'Chấm ngay' : 'Nộp một thể'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* iPad / Desktop Split Scenario Card when GreenTech Case is active */}
          {hasCase && (
            <aside className="hidden md:block md:col-span-12 lg:col-span-5 lg:sticky lg:top-20 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60 p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 mb-2">
                <FileText className="w-4 h-4" />
                Case Scenario — GreenTech Solutions
              </div>
              <p className="text-sm text-stone-800 dark:text-slate-200 leading-relaxed">
                {caseScenario}
              </p>
            </aside>
          )}

          {/* Question Card */}
          <div className={hasCase ? 'lg:col-span-7' : 'lg:col-span-8'}>
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 p-4 sm:p-6 shadow-xs">
              {/* Metadata badges */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800">
                    {q.displayNum}
                  </span>
                  <span className="text-xs font-medium text-stone-500 dark:text-slate-400">
                    {chMeta?.shortTitle ?? `Chương ${q.chapter}`}
                  </span>
                  {q.isTrueFalse && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-300">
                      Đúng / Sai
                    </span>
                  )}
                </div>

                {qProg && qProg.level > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      qProg.level === 3
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : qProg.level === 2
                        ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                    }`}
                  >
                    {qProg.level === 3 ? 'Đã vững' : qProg.level === 2 ? 'Đang nhớ (1/2)' : 'Câu yếu (0/2)'}
                  </span>
                )}
              </div>

              {/* Stem */}
              <h2 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-slate-100 leading-relaxed mb-5">
                {renderHighlightedStem(q.stem)}
              </h2>

              {/* Options */}
              <div className="space-y-2.5">
                {item.shuffledOptions.map((opt, optIdx) => {
                  const isSelected = item.selectedOrigKey === opt.origKey;
                  const isThisCorrect = opt.origKey === q.correctKey;

                  let btnClass =
                    'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-500 text-stone-800 dark:text-slate-200';
                  let keyClass =
                    'bg-stone-100 text-stone-700 dark:bg-slate-800 dark:text-slate-300';

                  if (showFeedback) {
                    if (isThisCorrect) {
                      btnClass =
                        'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/40 dark:border-emerald-600 text-emerald-950 dark:text-emerald-100';
                      keyClass = 'bg-emerald-600 text-white';
                    } else if (isSelected && !isThisCorrect) {
                      btnClass =
                        'border-rose-500 bg-rose-50/90 dark:bg-rose-950/40 dark:border-rose-600 text-rose-950 dark:text-rose-100';
                      keyClass = 'bg-rose-600 text-white';
                    } else {
                      btnClass =
                        'border-stone-200/70 dark:border-slate-800 bg-stone-50/50 dark:bg-slate-900/40 text-stone-500 dark:text-slate-500';
                    }
                  } else if (isSelected) {
                    btnClass =
                      'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50 dark:border-indigo-500 text-indigo-950 dark:text-indigo-100 ring-1 ring-indigo-600/30';
                    keyClass = 'bg-indigo-700 text-white dark:bg-indigo-500';
                  }

                  return (
                    <button
                      key={opt.origKey}
                      onClick={() => onSelectOption(idx, opt.origKey)}
                      disabled={showFeedback}
                      className={`w-full min-h-[52px] text-left rounded-xl border px-3.5 py-3 flex items-start gap-3 transition cursor-pointer disabled:cursor-default ${btnClass}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${keyClass}`}
                      >
                        {opt.displayKey}
                      </span>
                      <span className="text-sm sm:text-[15px] leading-snug flex-1 pt-0.5">
                        {opt.text}
                      </span>
                      <span className="hidden lg:inline-block text-[10px] font-mono text-stone-400 dark:text-slate-500 pt-1">
                        [{optIdx + 1}]
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Instant Explanation Panel */}
              {showFeedback && (
                <div className="mt-5 rounded-xl border border-stone-200 dark:border-slate-700 bg-stone-50/90 dark:bg-slate-800/50 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    {isCorrect ? (
                      <CheckCircle2
                        className={`w-5 h-5 shrink-0 mt-0.5 ${
                          item.guessed ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      />
                    ) : (
                      <XCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    )}
                    <div className="text-sm">
                      <div className="font-bold text-stone-900 dark:text-slate-100">
                        {isCorrect
                          ? item.guessed
                            ? 'Đúng nhưng bạn đánh dấu Đoán mò — đã thêm vào Hàng đợi ôn lại!'
                            : 'Chính xác!'
                          : `Chưa đúng — Đáp án đúng là ${correctOpt?.displayKey}) ${correctOpt?.text}`}
                      </div>
                      <p className="text-stone-700 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {q.explanation}
                      </p>
                    </div>
                  </div>

                  {/* Collapsible Kotler Textbook Context */}
                  {chMeta && (
                    <div className="pt-2 border-t border-stone-200/80 dark:border-slate-700">
                      <button
                        onClick={() => setKotlerOpen((v) => !v)}
                        className="w-full flex items-center justify-between text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          Đối chiếu giáo trình: {chMeta.kotlerRef}
                        </span>
                        {kotlerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      {kotlerOpen && (
                        <p className="mt-2 text-xs text-stone-600 dark:text-slate-400 leading-relaxed bg-white dark:bg-slate-900 rounded-lg p-3 border border-stone-200/70 dark:border-slate-700">
                          {chMeta.kotlerSummary}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Desktop inline controls */}
              <div className="hidden lg:flex items-center justify-between gap-3 mt-5 pt-4 border-t border-stone-100 dark:border-slate-800">
                <button
                  onClick={() => onNavigate(Math.max(0, idx - 1))}
                  disabled={idx === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800 disabled:opacity-40 transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Câu trước
                </button>

                <button
                  onClick={() => onToggleGuess(idx)}
                  disabled={showFeedback}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                    item.guessed
                      ? 'bg-amber-100 border-amber-400 text-amber-900 dark:bg-amber-950/60 dark:border-amber-600 dark:text-amber-200'
                      : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800'
                  } disabled:opacity-50`}
                >
                  <HelpCircle className="w-4 h-4" />
                  Đoán mò [G]
                </button>

                {idx < items.length - 1 ? (
                  <button
                    onClick={() => onNavigate(idx + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-stone-900 hover:bg-stone-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white transition"
                  >
                    Câu tiếp [Enter]
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={onSubmitSession}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-700 hover:bg-indigo-800 text-white transition"
                  >
                    Nộp bài
                    <Send className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Desktop Right-Hand Question Palette (only for non-case on lg+, or compact below scenario if case) */}
          {!hasCase && (
            <aside className="hidden lg:block lg:col-span-4 sticky top-20 rounded-2xl bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 p-4 shadow-xs max-h-[calc(100dvh-6.5rem)] overflow-y-auto">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-slate-400">
                  Bảng câu hỏi ({answeredCount}/{items.length})
                </h3>
                <span className="text-[11px] text-stone-400 dark:text-slate-500">Phím 1–5 · G · Enter</span>
              </div>
              {renderPaletteGrid()}
            </aside>
          )}
        </div>
      </main>

      {/* Mobile / Tablet Sticky Thumb-Zone Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-20 border-t border-stone-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-2">
          <button
            onClick={() => onNavigate(Math.max(0, idx - 1))}
            disabled={idx === 0}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 disabled:opacity-40"
          >
            ← Trước
          </button>

          <button
            onClick={() => onToggleGuess(idx)}
            disabled={showFeedback}
            className={`flex-1 max-w-[140px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border transition ${
              item.guessed
                ? 'bg-amber-100 border-amber-400 text-amber-900 dark:bg-amber-950/70 dark:border-amber-600 dark:text-amber-200'
                : 'bg-stone-50 dark:bg-slate-800 border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-300'
            } disabled:opacity-50`}
          >
            <HelpCircle className="w-4 h-4" />
            ? Đoán mò
          </button>

          {idx < items.length - 1 ? (
            <button
              onClick={() => onNavigate(idx + 1)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-stone-900 dark:bg-indigo-600 text-white"
            >
              Tiếp →
            </button>
          ) : (
            <button
              onClick={onSubmitSession}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-700 text-white"
            >
              Nộp bài
            </button>
          )}
        </div>
      </div>

      {/* Mobile Question Palette Sheet */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 p-5 max-h-[80dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-stone-900 dark:text-slate-100">
                Chọn nhanh câu hỏi ({answeredCount}/{items.length})
              </h3>
              <button onClick={() => setPaletteOpen(false)} className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderPaletteGrid()}
          </div>
        </div>
      )}

      {/* Mobile GreenTech Scenario Bottom Sheet */}
      {caseSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 backdrop-blur-xs md:hidden"
          onClick={() => setCaseSheetOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl bg-white dark:bg-slate-900 border-t border-stone-200 dark:border-slate-800 p-5 max-h-[80dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                Tình huống GreenTech Solutions
              </span>
              <button onClick={() => setCaseSheetOpen(false)} className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-stone-800 dark:text-slate-200 leading-relaxed pb-4">
              {caseScenario}
            </p>
          </div>
        </div>
      )}

      {/* Chapter 2 Study Notes Modal */}
      {notesOpen && chMeta?.studyNotes && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setNotesOpen(false)}
        >
          <div
            className="w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 p-5 max-h-[85dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-stone-900 dark:text-slate-100">
                Ghi chú Chương 2: MIS & Research
              </h3>
              <button onClick={() => setNotesOpen(false)} className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-3 overflow-y-auto space-y-2 pr-1">
              {chMeta.studyNotes.map((n, i) => (
                <div key={i} className="rounded-xl bg-stone-50 dark:bg-slate-800/60 p-3 text-xs sm:text-sm text-stone-800 dark:text-slate-200">
                  {n}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
