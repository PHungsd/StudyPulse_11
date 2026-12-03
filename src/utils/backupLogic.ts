import { DEFAULT_SUBJECTS } from '../data/seedData';
import type {
  AppDataState,
  CardMastery,
  FlashcardDeck,
  HomeworkTask,
  QuizResult,
  QuizSet,
  StudyNote,
  Subject,
} from '../types/study';

export interface BackupEnvelope {
  app: 'StudyPulse 11';
  schemaVersion: number;
  exportedAt: string;
  data: AppDataState;
}

export interface BackupSummary {
  notesCount: number;
  decksCount: number;
  cardsCount: number;
  quizzesCount: number;
  quizResultsCount: number;
  homeworkCount: number;
  exportedAt: string | null;
}

export type ParseBackupResult =
  | { ok: true; state: AppDataState; summary: BackupSummary }
  | { ok: false; error: string };

export function createBackupEnvelope(
  state: AppDataState,
  now: Date = new Date()
): BackupEnvelope {
  return {
    app: 'StudyPulse 11',
    schemaVersion: 1,
    exportedAt: now.toISOString(),
    data: state,
  };
}

export function buildBackupFilename(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `studypulse11-backup-${year}-${month}-${day}.json`;
}

export function summarizeAppState(
  state: AppDataState,
  exportedAt: string | null = null
): BackupSummary {
  return {
    notesCount: state.notes.length,
    decksCount: state.decks.length,
    cardsCount: state.decks.reduce((sum, d) => sum + d.cards.length, 0),
    quizzesCount: state.quizzes.length,
    quizResultsCount: state.quizResults.length,
    homeworkCount: state.homework.length,
    exportedAt,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function parseBackupPayload(rawText: string): ParseBackupResult {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'The selected file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON file. Please choose a valid StudyPulse 11 backup (.json).',
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error: 'Unrecognized backup format. Expected a StudyPulse 11 JSON object.',
    };
  }

  let exportedAt: string | null = null;
  let candidate: Record<string, unknown> = parsed;

  if (isRecord(parsed.data)) {
    if (typeof parsed.exportedAt === 'string') {
      exportedAt = parsed.exportedAt;
    }
    candidate = parsed.data;
  }

  const hasCoreArrays =
    Array.isArray(candidate.notes) &&
    Array.isArray(candidate.decks) &&
    Array.isArray(candidate.homework);

  if (!hasCoreArrays) {
    return {
      ok: false,
      error:
        'This JSON file does not contain StudyPulse 11 notes, flashcard decks, and homework data.',
    };
  }

  const subjects: Subject[] =
    Array.isArray(candidate.subjects) && candidate.subjects.length > 0
      ? (candidate.subjects as Subject[])
      : DEFAULT_SUBJECTS;

  const notes = (candidate.notes as StudyNote[]).filter(
    (n) => isRecord(n) && typeof n.id === 'string' && typeof n.title === 'string'
  );
  const decks = (candidate.decks as FlashcardDeck[]).filter(
    (d) =>
      isRecord(d) &&
      typeof d.id === 'string' &&
      typeof d.title === 'string' &&
      Array.isArray(d.cards)
  );
  const quizzes = Array.isArray(candidate.quizzes)
    ? (candidate.quizzes as QuizSet[]).filter(
        (q) => isRecord(q) && typeof q.id === 'string' && Array.isArray(q.questions)
      )
    : [];
  const quizResults = Array.isArray(candidate.quizResults)
    ? (candidate.quizResults as QuizResult[]).filter(
        (r) => isRecord(r) && typeof r.id === 'string' && typeof r.score === 'number'
      )
    : [];
  const homework = (candidate.homework as HomeworkTask[]).filter(
    (t) => isRecord(t) && typeof t.id === 'string' && typeof t.title === 'string'
  );

  const rawStreak = isRecord(candidate.streak) ? candidate.streak : {};
  const streak = {
    currentDays:
      typeof rawStreak.currentDays === 'number' && rawStreak.currentDays >= 0
        ? rawStreak.currentDays
        : 0,
    lastActiveDate:
      typeof rawStreak.lastActiveDate === 'string' ? rawStreak.lastActiveDate : '',
    totalFocusMinutes:
      typeof rawStreak.totalFocusMinutes === 'number' && rawStreak.totalFocusMinutes >= 0
        ? rawStreak.totalFocusMinutes
        : 0,
  };

  const normalized: AppDataState = {
    version: typeof candidate.version === 'number' ? candidate.version : 1,
    theme: candidate.theme === 'dark' ? 'dark' : 'light',
    subjects,
    notes,
    decks,
    quizzes,
    quizResults,
    homework,
    streak,
  };

  return {
    ok: true,
    state: normalized,
    summary: summarizeAppState(normalized, exportedAt),
  };
}

const MASTERY_RANK: Record<CardMastery, number> = {
  unseen: 0,
  'needs-review': 1,
  mastered: 2,
};

export function mergeAppStates(
  current: AppDataState,
  incoming: AppDataState
): AppDataState {
  // Notes: merge by ID, preferring newer updatedAt
  const noteMap = new Map<string, StudyNote>();
  for (const n of current.notes) noteMap.set(n.id, n);
  for (const n of incoming.notes) {
    const existing = noteMap.get(n.id);
    if (!existing || n.updatedAt > existing.updatedAt) {
      noteMap.set(n.id, n);
    }
  }

  // Decks: merge by ID, merging individual cards and keeping higher mastery
  const deckMap = new Map<string, FlashcardDeck>();
  for (const d of current.decks) deckMap.set(d.id, d);
  for (const d of incoming.decks) {
    const existing = deckMap.get(d.id);
    if (!existing) {
      deckMap.set(d.id, d);
      continue;
    }
    const cardMap = new Map(existing.cards.map((c) => [c.id, c]));
    for (const card of d.cards) {
      const prevCard = cardMap.get(card.id);
      if (!prevCard) {
        cardMap.set(card.id, card);
      } else {
        const bestStatus =
          MASTERY_RANK[card.status] >= MASTERY_RANK[prevCard.status]
            ? card.status
            : prevCard.status;
        cardMap.set(card.id, { ...prevCard, ...card, status: bestStatus });
      }
    }
    deckMap.set(d.id, {
      ...existing,
      updatedAt: d.updatedAt > existing.updatedAt ? d.updatedAt : existing.updatedAt,
      cards: Array.from(cardMap.values()),
    });
  }

  // Quizzes: deduplicate by ID
  const quizMap = new Map<string, QuizSet>();
  for (const q of current.quizzes) quizMap.set(q.id, q);
  for (const q of incoming.quizzes) {
    if (!quizMap.has(q.id)) quizMap.set(q.id, q);
  }

  // Quiz Results: deduplicate by ID
  const resultMap = new Map<string, QuizResult>();
  for (const r of current.quizResults) resultMap.set(r.id, r);
  for (const r of incoming.quizResults) {
    if (!resultMap.has(r.id)) resultMap.set(r.id, r);
  }

  // Homework: deduplicate by ID, keeping completed if either is completed
  const hwMap = new Map<string, HomeworkTask>();
  for (const t of current.homework) hwMap.set(t.id, t);
  for (const t of incoming.homework) {
    const existing = hwMap.get(t.id);
    if (!existing) {
      hwMap.set(t.id, t);
    } else {
      hwMap.set(t.id, {
        ...existing,
        completed: existing.completed || t.completed,
      });
    }
  }

  const lastActiveDate =
    incoming.streak.lastActiveDate > current.streak.lastActiveDate
      ? incoming.streak.lastActiveDate
      : current.streak.lastActiveDate;

  return {
    version: Math.max(current.version, incoming.version),
    theme: current.theme,
    subjects: current.subjects.length > 0 ? current.subjects : incoming.subjects,
    notes: Array.from(noteMap.values()),
    decks: Array.from(deckMap.values()),
    quizzes: Array.from(quizMap.values()),
    quizResults: Array.from(resultMap.values()),
    homework: Array.from(hwMap.values()),
    streak: {
      currentDays: Math.max(current.streak.currentDays, incoming.streak.currentDays),
      lastActiveDate,
      totalFocusMinutes: Math.max(
        current.streak.totalFocusMinutes,
        incoming.streak.totalFocusMinutes
      ),
    },
  };
}
