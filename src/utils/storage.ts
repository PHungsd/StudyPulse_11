import { createSeedState } from '../data/seedData';
import type { AppDataState } from '../types/study';

const STORAGE_KEY = 'studypulse11_state_v1';

export function loadAppState(): AppDataState {
  if (typeof window === 'undefined') {
    return createSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      saveAppState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.notes)) {
      const seed = createSeedState();
      saveAppState(seed);
      return seed;
    }
    const fallback = createSeedState();
    return {
      version: parsed.version ?? 1,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      subjects: Array.isArray(parsed.subjects) && parsed.subjects.length > 0 ? parsed.subjects : fallback.subjects,
      notes: Array.isArray(parsed.notes) ? parsed.notes : fallback.notes,
      decks: Array.isArray(parsed.decks) ? parsed.decks : fallback.decks,
      quizzes: Array.isArray(parsed.quizzes) ? parsed.quizzes : fallback.quizzes,
      quizResults: Array.isArray(parsed.quizResults) ? parsed.quizResults : fallback.quizResults,
      homework: Array.isArray(parsed.homework) ? parsed.homework : fallback.homework,
      streak: parsed.streak ?? fallback.streak,
    };
  } catch {
    return createSeedState();
  }
}

export function saveAppState(state: AppDataState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully so UI never crashes
  }
}

export function resetAppStateToSeed(): AppDataState {
  const fresh = createSeedState();
  saveAppState(fresh);
  return fresh;
}
