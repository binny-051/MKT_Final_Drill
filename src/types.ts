export interface QuestionOption {
  origKey: string;
  text: string;
}

export interface ShuffledOption extends QuestionOption {
  displayKey: string;
}

export interface Question {
  id: string;
  displayNum: string;
  chapter: number;
  stem: string;
  options: QuestionOption[];
  correctKey: string;
  explanation: string;
  isTrueFalse: boolean;
  isCase: boolean;
}

export interface ChapterMeta {
  id: number;
  title: string;
  shortTitle: string;
  kotlerRef: string;
  kotlerSummary: string;
  questionCount: number;
  studyNotes?: string[];
}

export interface ConfusablePair {
  id: string;
  chapter: number;
  title: string;
  leftTerm: string;
  leftDesc: string;
  rightTerm: string;
  rightDesc: string;
  examTip: string;
  relatedQuestionIds: string[];
}

export interface ExamDataset {
  meta: {
    title: string;
    totalQuestions: number;
    chapterQuestions: number;
    caseQuestions: number;
  };
  chapters: ChapterMeta[];
  caseScenario: string;
  questions: Question[];
  confusablePairs: ConfusablePair[];
}

// 0 = chưa làm, 1 = Yếu (0/2), 2 = Đang nhớ (1/2), 3 = Đã vững (2/2)
export type MasteryLevel = 0 | 1 | 2 | 3;

export interface QuestionProgress {
  level: MasteryLevel;
  streak: number;
  attempts: number;
  wrong: number;
  guessed: number;
  lastUpdated: number;
}

export interface AppState {
  theme: 'light' | 'dark';
  progress: Record<string, QuestionProgress>;
}

export type SessionKind = 'mock' | 'chapter' | 'case' | 'weak' | 'trap';

export interface SessionConfig {
  kind: SessionKind;
  title: string;
  subtitle: string;
  timedSeconds: number | null; // null = untimed
  instantFeedbackDefault: boolean;
  chapterId?: number;
}

export interface SessionItem {
  question: Question;
  shuffledOptions: ShuffledOption[];
  selectedOrigKey: string | null;
  guessed: boolean;
  revealed: boolean; // used in instant feedback mode
}

export interface ActiveSession {
  config: SessionConfig;
  items: SessionItem[];
  currentIndex: number;
  instantFeedback: boolean;
  startedAt: number;
  submittedAt: number | null;
}
