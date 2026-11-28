import type {
  ActiveSession,
  ConfusablePair,
  Question,
  QuestionProgress,
  SessionConfig,
  SessionItem,
  ShuffledOption,
} from '../types';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const POSITIONAL_OPTION_RE =
  /\b(all|none|both|neither|either)\s+of\s+(the\s+)?(above|these|those|them)\b|\b(all\s+the\s+above|all\s+are\s+correct|none\s+are\s+correct)\b|\b[A-E]\s+(?:and|or)\s+[A-E]\b|\b[A-E]\s*[&,]\s*[A-E]\b/i;

export function hasPositionalOptions(question: Question): boolean {
  return question.options.some((opt) => POSITIONAL_OPTION_RE.test(opt.text));
}

export function prepareSessionOptions(question: Question): ShuffledOption[] {
  // Never shuffle True/False questions or questions whose options reference letters/positions
  // (e.g. "A and B", "C and D", "A & C", "All of the above", "None of the above")
  const keepOrder =
    question.isTrueFalse ||
    question.options.length <= 2 ||
    hasPositionalOptions(question);

  const ordered = keepOrder ? question.options : shuffleArray(question.options);

  return ordered.map((opt, idx) => ({
    ...opt,
    displayKey: LETTERS[idx] ?? opt.origKey,
  }));
}

export function buildSessionItems(questions: Question[]): SessionItem[] {
  return questions.map((q) => ({
    question: q,
    shuffledOptions: prepareSessionOptions(q),
    selectedOrigKey: null,
    guessed: false,
    revealed: false,
  }));
}

export function createSession(
  config: SessionConfig,
  selectedQuestions: Question[]
): ActiveSession {
  return {
    config,
    items: buildSessionItems(selectedQuestions),
    currentIndex: 0,
    instantFeedback: config.instantFeedbackDefault,
    startedAt: Date.now(),
    submittedAt: null,
  };
}

/**
 * Proportional stratified sampling across Chapters 1..12 (excluding GreenTech Case Ch 13)
 * for realistic timed mock exams (40 / 50 / 60 questions), or full 203 questions.
 */
export function selectMockQuestions(
  allQuestions: Question[],
  targetCount: 40 | 50 | 60 | 203,
  shuffleOrder = true
): Question[] {
  const pool = allQuestions.filter((q) => !q.isCase);
  if (targetCount >= pool.length) {
    return shuffleOrder ? shuffleArray(pool) : [...pool];
  }

  const byChapter = new Map<number, Question[]>();
  for (const q of pool) {
    const list = byChapter.get(q.chapter) ?? [];
    list.push(q);
    byChapter.set(q.chapter, list);
  }

  // Allocate quotas proportionally with min 1 per chapter
  const chapters = Array.from(byChapter.keys()).sort((a, b) => a - b);
  const exactQuotas = chapters.map((ch) => {
    const len = byChapter.get(ch)!.length;
    return {
      ch,
      exact: (len / pool.length) * targetCount,
    };
  });

  const quotas = new Map<number, number>();
  let assigned = 0;
  for (const item of exactQuotas) {
    const floorVal = Math.max(1, Math.floor(item.exact));
    quotas.set(item.ch, floorVal);
    assigned += floorVal;
  }

  // Distribute remaining slots by largest fractional remainder
  const remainders = [...exactQuotas].sort(
    (a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact))
  );
  let idx = 0;
  while (assigned < targetCount) {
    const ch = remainders[idx % remainders.length].ch;
    const maxLen = byChapter.get(ch)!.length;
    const cur = quotas.get(ch)!;
    if (cur < maxLen) {
      quotas.set(ch, cur + 1);
      assigned++;
    }
    idx++;
  }
  while (assigned > targetCount) {
    const ch = remainders[idx % remainders.length].ch;
    const cur = quotas.get(ch)!;
    if (cur > 1) {
      quotas.set(ch, cur - 1);
      assigned--;
    }
    idx++;
  }

  const chosen: Question[] = [];
  for (const ch of chapters) {
    const chQs = shuffleArray(byChapter.get(ch)!);
    chosen.push(...chQs.slice(0, quotas.get(ch)!));
  }
  return shuffleOrder ? shuffleArray(chosen) : chosen;
}

export function getWeakQuestionIds(progress: Record<string, QuestionProgress>): string[] {
  return Object.entries(progress)
    .filter(([, rec]) => rec.level === 1 || rec.level === 2)
    .sort((a, b) => a[1].level - b[1].level || b[1].wrong - a[1].wrong)
    .map(([qid]) => qid);
}

export function getRelatedQuestionsForTrap(allQuestions: Question[], pair: ConfusablePair): Question[] {
  const idSet = new Set(pair.relatedQuestionIds);
  return allQuestions.filter((q) => idSet.has(q.id));
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
