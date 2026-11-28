import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import type { ChapterMeta, Question, QuestionProgress } from '../types';

export type MockPresetId = '40' | '50' | '60' | '203';

interface HomeViewProps {
  chapters: ChapterMeta[];
  questions: Question[];
  progress: Record<string, QuestionProgress>;
  onStartMock: (preset: MockPresetId) => void;
  onStartChapter: (chapterId: number, weakOnly: boolean) => void;
  onStartCase: (weakOnly: boolean) => void;
  onStartWeakQueue: () => void;
}

const MOCK_PRESETS: Array<{
  id: MockPresetId;
  countLabel: string;
  timeLabel: string;
  desc: string;
}> = [
  { id: '40', countLabel: '40 câu', timeLabel: '30 phút', desc: 'Ôn tốc độ' },
  { id: '50', countLabel: '50 câu', timeLabel: '60 phút', desc: 'Chuẩn đề thi' },
  { id: '60', countLabel: '60 câu', timeLabel: '45 phút', desc: 'Áp lực cao' },
  { id: '203', countLabel: '203 câu', timeLabel: 'Không giới hạn', desc: 'Tổng duyệt 12 chương' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  chapters,
  questions,
  progress,
  onStartMock,
  onStartChapter,
  onStartCase,
  onStartWeakQueue,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<MockPresetId>('50');
  const [notesChapter, setNotesChapter] = useState<ChapterMeta | null>(null);

  const totalMastered = questions.filter((q) => progress[q.id]?.level === 3).length;
  const totalWeak = questions.filter((q) => progress[q.id]?.level === 1).length;
  const totalLearning = questions.filter((q) => progress[q.id]?.level === 2).length;
  const weakQueueTotal = totalWeak + totalLearning;
  const overallPct = Math.round((totalMastered / questions.length) * 100);

  const caseChapter = chapters.find((c) => c.id === 13);
  const caseQuestions = questions.filter((q) => q.chapter === 13);
  const caseMastered = caseQuestions.filter((q) => progress[q.id]?.level === 3).length;
  const caseWeak = caseQuestions.filter((q) => {
    const lvl = progress[q.id]?.level;
    return lvl === 1 || lvl === 2;
  }).length;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-7">
      {/* Top Progress Banner + Hero Action Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Card 1: Mock Exam Builder (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800">
                <Clock className="w-3.5 h-3.5" />
                Thi thử & Tổng duyệt
              </span>
              <span className="text-xs text-stone-500 dark:text-slate-400">
                Đã vững: <strong className="text-stone-800 dark:text-slate-200">{totalMastered}/{questions.length}</strong> ({overallPct}%)
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-slate-100 tracking-tight">
              Phòng Thi Thử Cuối Kỳ
            </h1>
            <p className="text-sm text-stone-600 dark:text-slate-400 mt-1">
              Chọn ngẫu nhiên tỷ lệ chuẩn theo 12 chương & tự động xáo trộn thứ tự đáp án A–E chống học vẹt.
            </p>

            {/* 4 Preset Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
              {MOCK_PRESETS.map((p) => {
                const active = selectedPreset === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setSelectedPreset(p.id)}
                    className={`text-left rounded-xl p-3 border transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50 dark:border-indigo-500 ring-1 ring-indigo-600/30'
                        : 'border-stone-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-800/40 hover:border-stone-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className={`text-sm font-bold ${active ? 'text-indigo-800 dark:text-indigo-300' : 'text-stone-900 dark:text-slate-100'}`}>
                      {p.countLabel}
                    </div>
                    <div className="text-xs font-medium text-stone-600 dark:text-slate-400 mt-0.5">
                      {p.timeLabel}
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-slate-500 mt-1">
                      {p.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-stone-100 dark:border-slate-800">
            <div className="text-xs text-stone-500 dark:text-slate-400">
              {selectedPreset === '203'
                ? 'Mặc định chấm ngay từng câu (có công tắc đổi sang nộp một thể).'
                : 'Chế độ thi thật: nộp bài xong mới chấm điểm & hiện giải thích.'}
            </div>
            <button
              onClick={() => onStartMock(selectedPreset)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-indigo-700 hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white shadow-sm transition cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              Bắt đầu ngay
            </button>
          </div>
        </div>

        {/* Right Stack: Weak Queue + GreenTech Case (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4 sm:gap-5">
          {/* Card 2: Weak & Guessed Queue */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 p-5 shadow-xs flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800">
                  <Flame className="w-3.5 h-3.5" />
                  Hàng đợi Câu yếu & Đoán mò
                </span>
                <span className="text-xs font-bold text-stone-700 dark:text-slate-300">
                  {weakQueueTotal} câu
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-400 leading-relaxed">
                {weakQueueTotal > 0 ? (
                  <>
                    Hiện có <strong className="text-rose-600 dark:text-rose-400">{totalWeak} câu yếu</strong> và{' '}
                    <strong className="text-amber-600 dark:text-amber-400">{totalLearning} câu đang nhớ (1/2)</strong>. Trả lời đúng <strong>2 lần liên tiếp không đoán mò</strong> để chuyển xanh.
                  </>
                ) : (
                  'Tuyệt vời! Chưa có câu sai hoặc đánh dấu đoán mò nào trong hàng đợi. Hãy làm thử 1 đề hoặc luyện chương.'
                )}
              </p>
            </div>
            <button
              onClick={onStartWeakQueue}
              disabled={weakQueueTotal === 0}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Target className="w-4 h-4" />
              {weakQueueTotal > 0 ? `Ôn ngay ${weakQueueTotal} câu cần củng cố` : 'Hàng đợi đang trống'}
            </button>
          </div>

          {/* Card 3: GreenTech Solutions Case Scenario */}
          {caseChapter && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-stone-200/90 dark:border-slate-800 p-5 shadow-xs flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800">
                    <Briefcase className="w-3.5 h-3.5" />
                    Case Tổng hợp · 40 câu
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Vững {caseMastered}/40
                  </span>
                </div>
                <h2 className="text-base font-bold text-stone-900 dark:text-slate-100">
                  Case Study: GreenTech Solutions
                </h2>
                <p className="text-xs text-stone-600 dark:text-slate-400 mt-1">
                  20 câu MCQ tình huống (1A–1T) + 20 câu True/False (2A–2T). Chia đôi màn hình trên PC/iPad, mở nhanh trên iPhone.
                </p>
              </div>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => onStartCase(false)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Làm cả 40 câu
                </button>
                {caseWeak > 0 && (
                  <button
                    onClick={() => onStartCase(true)}
                    className="px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 bg-rose-50/70 dark:bg-rose-950/40 hover:bg-rose-100 transition"
                  >
                    Ôn {caseWeak} câu yếu
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Heatmap 13 Ô */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Heatmap Thành Thạo Theo 12 Chương & Case Tổng Hợp
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-slate-400 mt-0.5">
              Bấm trực tiếp vào chương muốn ôn. Chương 8 (Pricing) có 36 câu — trọng tâm lớn nhất trong đề.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-medium text-stone-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> &lt;60%</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> 60–84%</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> ≥85%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {chapters.map((ch) => {
            const chQs = questions.filter((q) => q.chapter === ch.id);
            const attempted = chQs.filter((q) => (progress[q.id]?.attempts ?? 0) > 0).length;
            const mastered = chQs.filter((q) => progress[q.id]?.level === 3).length;
            const weakCnt = chQs.filter((q) => {
              const lvl = progress[q.id]?.level;
              return lvl === 1 || lvl === 2;
            }).length;
            const pct = Math.round((mastered / chQs.length) * 100);

            let barColor = 'bg-stone-300 dark:bg-slate-700';
            let badgeClass = 'bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-400';
            let borderTint = 'border-stone-200/90 dark:border-slate-800';
            if (attempted > 0) {
              if (pct >= 85) {
                barColor = 'bg-emerald-500';
                badgeClass = 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
                borderTint = 'border-emerald-200 dark:border-emerald-900/60';
              } else if (pct >= 60) {
                barColor = 'bg-amber-500';
                badgeClass = 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
                borderTint = 'border-amber-200 dark:border-amber-900/60';
              } else {
                barColor = 'bg-rose-500';
                badgeClass = 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
                borderTint = 'border-rose-200 dark:border-rose-900/60';
              }
            }

            return (
              <div
                key={ch.id}
                className={`rounded-2xl bg-white dark:bg-slate-900 border ${borderTint} p-4 shadow-xs flex flex-col justify-between transition hover:shadow-md`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                      {ch.id === 13 ? 'Tổng hợp' : `Chương ${ch.id}`}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgeClass}`}>
                      {attempted === 0 ? `0/${chQs.length} câu` : `${mastered}/${chQs.length} vững (${pct}%)`}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-[15px] font-bold text-stone-900 dark:text-slate-100 mt-1.5 leading-snug">
                    {ch.title}
                  </h3>
                  <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-1">
                    {ch.kotlerRef} · {chQs.length} câu
                  </p>

                  {/* Mastery Bar */}
                  <div className="mt-3 h-2 w-full rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${attempted === 0 ? 0 : Math.max(pct, 4)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3.5 pt-3 border-t border-stone-100 dark:border-slate-800 flex items-center gap-2">
                  <button
                    onClick={() => (ch.id === 13 ? onStartCase(false) : onStartChapter(ch.id, false))}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-stone-900 hover:bg-stone-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Luyện chương
                  </button>

                  {weakCnt > 0 && (
                    <button
                      onClick={() => (ch.id === 13 ? onStartCase(true) : onStartChapter(ch.id, true))}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 transition"
                      title="Chỉ ôn câu sai hoặc đoán mò trong chương này"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {weakCnt} yếu
                    </button>
                  )}

                  {ch.studyNotes && ch.studyNotes.length > 0 && (
                    <button
                      onClick={() => setNotesChapter(ch)}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800 transition"
                      title="Xem 17 ghi chú kiến thức cần nhớ của Chương 2"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      Note
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Study Notes Modal (Chapter 2) */}
      {notesChapter && notesChapter.studyNotes && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setNotesChapter(null)}
        >
          <div
            className="w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 max-h-[85dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-slate-800">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-slate-100">
                  Ghi chú kiến thức cần nhớ — Chương {notesChapter.id}
                </h3>
                <p className="text-xs text-stone-500 dark:text-slate-400">{notesChapter.kotlerRef}</p>
              </div>
              <button
                onClick={() => setNotesChapter(null)}
                className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 overflow-y-auto space-y-2.5 pr-1">
              {notesChapter.studyNotes.map((note, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200/70 dark:border-slate-700 p-3 text-xs sm:text-sm text-stone-800 dark:text-slate-200 leading-relaxed"
                >
                  {note}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
