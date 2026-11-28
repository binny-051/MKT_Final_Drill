import { useCallback, useEffect, useMemo, useState } from 'react';
import rawExamData from './data/examData.json';
import { Navbar, type MainTab } from './components/Navbar';
import { HomeView, type MockPresetId } from './components/HomeView';
import { TrapRadarView } from './components/TrapRadarView';
import { QuizView } from './components/QuizView';
import { ResultsView } from './components/ResultsView';
import { SyncModal } from './components/SyncModal';
import {
  createSession,
  getRelatedQuestionsForTrap,
  getWeakQuestionIds,
  selectMockQuestions,
  shuffleArray,
} from './lib/quizEngine';
import {
  getDefaultState,
  loadAppState,
  recordQuestionAttempt,
  saveAppState,
} from './lib/storage';
import type { ActiveSession, AppState, ConfusablePair, ExamDataset, Question } from './types';

const dataset = rawExamData as ExamDataset;

export function App() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [syncOpen, setSyncOpen] = useState(false);
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [lastStarter, setLastStarter] = useState<(() => void) | null>(null);

  const validQuestionIds = useMemo(
    () => new Set(dataset.questions.map((q) => q.id)),
    []
  );

  // Persist & apply Light/Dark class on <html>
  useEffect(() => {
    saveAppState(appState);
    const rootEl = document.documentElement;
    if (appState.theme === 'dark') {
      rootEl.classList.add('dark');
    } else {
      rootEl.classList.remove('dark');
    }
  }, [appState]);

  const toggleTheme = () => {
    setAppState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const startMock = useCallback((preset: MockPresetId) => {
    const run = () => {
      const countMap: Record<MockPresetId, 40 | 50 | 60 | 203> = {
        '40': 40,
        '50': 50,
        '60': 60,
        '203': 203,
      };
      const timeMap: Record<MockPresetId, number | null> = {
        '40': 30 * 60,
        '50': 60 * 60,
        '60': 45 * 60,
        '203': null,
      };
      const titleMap: Record<MockPresetId, string> = {
        '40': 'Thi thử 40 câu · 30 phút',
        '50': 'Thi thử 50 câu · 60 phút',
        '60': 'Thi thử 60 câu · 45 phút',
        '203': 'Tổng duyệt 203 câu (12 Chương)',
      };
      const count = countMap[preset];
      const qs = selectMockQuestions(dataset.questions, count, true);
      setSession(
        createSession(
          {
            kind: 'mock',
            title: titleMap[preset],
            subtitle: `${count} câu`,
            timedSeconds: timeMap[preset],
            instantFeedbackDefault: preset === '203',
          },
          qs
        )
      );
    };
    setLastStarter(() => run);
    run();
  }, []);

  const startChapter = useCallback(
    (chapterId: number, weakOnly: boolean) => {
      const run = () => {
        const ch = dataset.chapters.find((c) => c.id === chapterId);
        let qs = dataset.questions.filter((q) => q.chapter === chapterId);
        if (weakOnly) {
          qs = qs.filter((q) => {
            const lvl = appState.progress[q.id]?.level;
            return lvl === 1 || lvl === 2;
          });
        }
        if (qs.length === 0) return;
        setSession(
          createSession(
            {
              kind: 'chapter',
              title: weakOnly
                ? `Ôn câu yếu — Chương ${chapterId}`
                : `Chương ${chapterId}: ${ch?.title ?? ''}`,
              subtitle: `${qs.length} câu`,
              timedSeconds: null,
              instantFeedbackDefault: true,
              chapterId,
            },
            shuffleArray(qs)
          )
        );
      };
      setLastStarter(() => run);
      run();
    },
    [appState.progress]
  );

  const startCase = useCallback(
    (weakOnly: boolean) => {
      const run = () => {
        let qs = dataset.questions.filter((q) => q.chapter === 13);
        if (weakOnly) {
          qs = qs.filter((q) => {
            const lvl = appState.progress[q.id]?.level;
            return lvl === 1 || lvl === 2;
          });
        }
        if (qs.length === 0) return;
        setSession(
          createSession(
            {
              kind: 'case',
              title: weakOnly
                ? 'Ôn câu yếu — Case GreenTech'
                : 'Case Study: GreenTech Solutions (40 câu)',
              subtitle: `${qs.length} câu`,
              timedSeconds: null,
              instantFeedbackDefault: true,
              chapterId: 13,
            },
            weakOnly ? shuffleArray(qs) : qs
          )
        );
      };
      setLastStarter(() => run);
      run();
    },
    [appState.progress]
  );

  const startWeakQueue = useCallback(() => {
    const run = () => {
      const weakIds = new Set(getWeakQuestionIds(appState.progress));
      const qs = dataset.questions.filter((q) => weakIds.has(q.id));
      if (qs.length === 0) return;
      setSession(
        createSession(
          {
            kind: 'weak',
            title: 'Hàng đợi Câu yếu & Đoán mò',
            subtitle: `${qs.length} câu cần củng cố`,
            timedSeconds: null,
            instantFeedbackDefault: true,
          },
          shuffleArray(qs)
        )
      );
    };
    setLastStarter(() => run);
    run();
  }, [appState.progress]);

  const startTrapPractice = useCallback((pair: ConfusablePair) => {
    const run = () => {
      const qs = getRelatedQuestionsForTrap(dataset.questions, pair);
      if (qs.length === 0) return;
      setSession(
        createSession(
          {
            kind: 'trap',
            title: `Luyện bẫy: ${pair.title}`,
            subtitle: `${qs.length} câu liên quan`,
            timedSeconds: null,
            instantFeedbackDefault: true,
          },
          qs
        )
      );
    };
    setLastStarter(() => run);
    run();
  }, []);

  const handleSelectOption = (itemIndex: number, origKey: string) => {
    setSession((prev) => {
      if (!prev || prev.submittedAt !== null) return prev;
      const target = prev.items[itemIndex];
      if (prev.instantFeedback && target.revealed) return prev;

      const updatedItems = prev.items.map((it, i) =>
        i === itemIndex
          ? {
              ...it,
              selectedOrigKey: origKey,
              revealed: prev.instantFeedback ? true : it.revealed,
            }
          : it
      );

      if (prev.instantFeedback) {
        const isCorrect = origKey === target.question.correctKey;
        setAppState((s) => ({
          ...s,
          progress: recordQuestionAttempt(s.progress, target.question.id, isCorrect, target.guessed),
        }));
      }

      return { ...prev, items: updatedItems };
    });
  };

  const handleToggleGuess = (itemIndex: number) => {
    setSession((prev) => {
      if (!prev || prev.submittedAt !== null) return prev;
      const target = prev.items[itemIndex];
      if (prev.instantFeedback && target.revealed) return prev;
      return {
        ...prev,
        items: prev.items.map((it, i) =>
          i === itemIndex ? { ...it, guessed: !it.guessed } : it
        ),
      };
    });
  };

  const handleSubmitSession = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.submittedAt !== null) return prev;
      // Record any answered items that weren't already recorded in instant mode
      setAppState((s) => {
        let nextProg = s.progress;
        for (const it of prev.items) {
          if (it.selectedOrigKey !== null && !(prev.instantFeedback && it.revealed)) {
            const isCorrect = it.selectedOrigKey === it.question.correctKey;
            nextProg = recordQuestionAttempt(nextProg, it.question.id, isCorrect, it.guessed);
          }
        }
        return { ...s, progress: nextProg };
      });
      return { ...prev, submittedAt: Date.now() };
    });
  }, []);

  const handleRetryWeakFromSession = (weakQs: Question[]) => {
    if (weakQs.length === 0) return;
    setSession(
      createSession(
        {
          kind: 'weak',
          title: 'Ôn lại câu sai & đoán mò vừa làm',
          subtitle: `${weakQs.length} câu`,
          timedSeconds: null,
          instantFeedbackDefault: true,
        },
        shuffleArray(weakQs)
      )
    );
  };

  return (
    <div className="min-h-dvh bg-[#FAF8F5] dark:bg-slate-950 text-stone-900 dark:text-slate-100">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        trapCount={dataset.confusablePairs.length}
        theme={appState.theme}
        onToggleTheme={toggleTheme}
        onOpenSync={() => setSyncOpen(true)}
        inSession={session !== null}
      />

      {session === null ? (
        activeTab === 'home' ? (
          <HomeView
            chapters={dataset.chapters}
            questions={dataset.questions}
            progress={appState.progress}
            onStartMock={startMock}
            onStartChapter={startChapter}
            onStartCase={startCase}
            onStartWeakQueue={startWeakQueue}
          />
        ) : (
          <TrapRadarView
            pairs={dataset.confusablePairs}
            chapters={dataset.chapters}
            onStartTrapPractice={startTrapPractice}
          />
        )
      ) : session.submittedAt === null ? (
        <QuizView
          session={session}
          chapters={dataset.chapters}
          caseScenario={dataset.caseScenario}
          progress={appState.progress}
          onSelectOption={handleSelectOption}
          onToggleGuess={handleToggleGuess}
          onNavigate={(nextIdx) =>
            setSession((prev) => (prev ? { ...prev, currentIndex: nextIdx } : prev))
          }
          onToggleInstantFeedback={() =>
            setSession((prev) =>
              prev && prev.config.timedSeconds === null
                ? { ...prev, instantFeedback: !prev.instantFeedback }
                : prev
            )
          }
          onSubmitSession={handleSubmitSession}
          onExitSession={() => setSession(null)}
        />
      ) : (
        <ResultsView
          session={session}
          chapters={dataset.chapters}
          onRetryWeakFromSession={handleRetryWeakFromSession}
          onRetryAllSameMode={() => {
            if (lastStarter) lastStarter();
            else setSession(null);
          }}
          onBackHome={() => setSession(null)}
        />
      )}

      <SyncModal
        open={syncOpen}
        onClose={() => setSyncOpen(false)}
        appState={appState}
        validQuestionIds={validQuestionIds}
        onImportState={(next) => setAppState(next)}
        onResetProgress={() =>
          setAppState((prev) => ({
            ...getDefaultState(),
            theme: prev.theme,
          }))
        }
      />
    </div>
  );
}

export default App;
