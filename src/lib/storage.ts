import type { AppState, MasteryLevel, QuestionProgress } from '../types';

const STORAGE_KEY = 'mkt_exam_prep_v1';

export function getDefaultState(): AppState {
  return {
    theme: 'light',
    progress: {},
  };
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
    };
  } catch {
    return getDefaultState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function recordQuestionAttempt(
  prev: Record<string, QuestionProgress>,
  qid: string,
  isCorrect: boolean,
  isGuessed: boolean
): Record<string, QuestionProgress> {
  const cur: QuestionProgress = prev[qid] ?? {
    level: 0,
    streak: 0,
    attempts: 0,
    wrong: 0,
    guessed: 0,
    lastUpdated: 0,
  };

  let nextLevel: MasteryLevel = cur.level;
  let nextStreak = cur.streak;

  if (!isCorrect || isGuessed) {
    nextLevel = 1;
    nextStreak = 0;
  } else {
    if (cur.level === 0) {
      nextLevel = 3;
      nextStreak = 2;
    } else if (cur.level === 1) {
      nextLevel = 2;
      nextStreak = 1;
    } else {
      nextLevel = 3;
      nextStreak = Math.max(2, cur.streak + 1);
    }
  }

  return {
    ...prev,
    [qid]: {
      level: nextLevel,
      streak: nextStreak,
      attempts: cur.attempts + 1,
      wrong: cur.wrong + (isCorrect ? 0 : 1),
      guessed: cur.guessed + (isGuessed ? 1 : 0),
      lastUpdated: Date.now(),
    },
  };
}

export function exportSyncCode(state: AppState): string {
  // Compact encoding: { t: 'l'|'d', p: { qid: [level, streak, attempts, wrong, guessed] } }
  const compactProgress: Record<string, [number, number, number, number, number]> = {};
  for (const [qid, rec] of Object.entries(state.progress)) {
    compactProgress[qid] = [rec.level, rec.streak, rec.attempts, rec.wrong, rec.guessed];
  }
  const payload = JSON.stringify({
    v: 1,
    t: state.theme === 'dark' ? 'd' : 'l',
    p: compactProgress,
  });
  const bytes = new TextEncoder().encode(payload);
  let bin = '';
  for (const b of bytes) {
    bin += String.fromCharCode(b);
  }
  return 'MKT1:' + btoa(bin);
}

export function importSyncCode(rawCode: string, validQuestionIds: Set<string>): AppState {
  const trimmed = rawCode.trim();
  if (!trimmed.startsWith('MKT1:')) {
    throw new Error('Mã đồng bộ không hợp lệ (phải bắt đầu bằng "MKT1:").');
  }
  const b64 = trimmed.slice(5);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(json) as {
    v?: number;
    t?: string;
    p?: Record<string, unknown>;
  };

  if (parsed.v !== 1 || !parsed.p || typeof parsed.p !== 'object') {
    throw new Error('Định dạng dữ liệu bên trong mã đồng bộ không đúng.');
  }

  const nextProgress: Record<string, QuestionProgress> = {};
  const now = Date.now();
  for (const [qid, val] of Object.entries(parsed.p)) {
    if (!validQuestionIds.has(qid) || !Array.isArray(val) || val.length < 5) continue;
    const [lvl, streak, attempts, wrong, guessed] = val.map(Number);
    if (![0, 1, 2, 3].includes(lvl)) continue;
    nextProgress[qid] = {
      level: lvl as MasteryLevel,
      streak: Number.isFinite(streak) ? Math.max(0, streak) : 0,
      attempts: Number.isFinite(attempts) ? Math.max(0, attempts) : 0,
      wrong: Number.isFinite(wrong) ? Math.max(0, wrong) : 0,
      guessed: Number.isFinite(guessed) ? Math.max(0, guessed) : 0,
      lastUpdated: now,
    };
  }

  return {
    theme: parsed.t === 'd' ? 'dark' : 'light',
    progress: nextProgress,
  };
}
