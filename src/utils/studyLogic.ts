import type {
  Flashcard,
  FlashcardDeck,
  HomeworkPriority,
  HomeworkStatus,
  HomeworkTask,
  QuizResult,
  StudyNote,
  StudyStreak,
  Subject,
  SubjectId,
} from '../types/study';

export function filterNotes(
  notes: StudyNote[],
  subjectFilter: SubjectId | 'all',
  searchQuery: string
): StudyNote[] {
  const q = searchQuery.trim().toLowerCase();
  return notes.filter((note) => {
    if (subjectFilter !== 'all' && note.subjectId !== subjectFilter) {
      return false;
    }
    if (!q) return true;
    return (
      note.title.toLowerCase().includes(q) ||
      note.topic.toLowerCase().includes(q) ||
      note.content.toLowerCase().includes(q)
    );
  });
}

export function classifyHomeworkStatus(
  task: Pick<HomeworkTask, 'completed' | 'dueDate'>,
  todayDateStr: string
): HomeworkStatus {
  if (task.completed) return 'completed';
  if (task.dueDate === todayDateStr) return 'due-today';
  if (task.dueDate < todayDateStr) return 'overdue';
  return 'upcoming';
}

const PRIORITY_RANK: Record<HomeworkPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function sortHomeworkTasks(
  tasks: HomeworkTask[],
  todayDateStr: string
): HomeworkTask[] {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    const statusA = classifyHomeworkStatus(a, todayDateStr);
    const statusB = classifyHomeworkStatus(b, todayDateStr);
    const statusRank = (s: HomeworkStatus) =>
      s === 'overdue' ? 0 : s === 'due-today' ? 1 : s === 'upcoming' ? 2 : 3;

    if (statusRank(statusA) !== statusRank(statusB)) {
      return statusRank(statusA) - statusRank(statusB);
    }
    if (a.dueDate !== b.dueDate) {
      return a.dueDate.localeCompare(b.dueDate);
    }
    return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  });
}

export function getDueReminders(
  tasks: HomeworkTask[],
  todayDateStr: string,
  currentTimeHHMM: string
): HomeworkTask[] {
  return tasks.filter((task) => {
    if (task.completed) return false;
    if (task.dueDate !== todayDateStr) return false;
    if (!task.reminderTime) return false;
    if (task.dismissedReminderDate === todayDateStr) return false;
    return task.reminderTime <= currentTimeHHMM;
  });
}

export interface TopicProgressItem {
  subjectId: SubjectId;
  subjectName: string;
  topic: string;
  averageQuizScore: number | null;
  quizCount: number;
  masteredCards: number;
  totalCards: number;
  masteryPercent: number;
  combinedPercent: number;
  isWeak: boolean;
}

export interface SubjectProgressSummary {
  subjectId: SubjectId;
  subjectName: string;
  averageQuizScore: number | null;
  masteredCards: number;
  totalCards: number;
  overallPercent: number;
}

export function computeProgressReport(
  subjects: Subject[],
  quizResults: QuizResult[],
  decks: FlashcardDeck[]
): {
  subjectSummaries: SubjectProgressSummary[];
  topicProgress: TopicProgressItem[];
  weakTopics: TopicProgressItem[];
  overallQuizAverage: number | null;
  totalMasteredCards: number;
  totalCards: number;
} {
  const subjectNameMap = new Map<SubjectId, string>(subjects.map((s) => [s.id, s.name]));
  const topicMap = new Map<
    string,
    {
      subjectId: SubjectId;
      topic: string;
      scores: number[];
      masteredCards: number;
      totalCards: number;
    }
  >();

  const ensureTopic = (subjectId: SubjectId, topic: string) => {
    const key = `${subjectId}::${topic.toLowerCase()}`;
    let entry = topicMap.get(key);
    if (!entry) {
      entry = {
        subjectId,
        topic,
        scores: [],
        masteredCards: 0,
        totalCards: 0,
      };
      topicMap.set(key, entry);
    }
    return entry;
  };

  for (const res of quizResults) {
    const entry = ensureTopic(res.subjectId, res.topic);
    entry.scores.push(res.score);
  }

  for (const deck of decks) {
    const entry = ensureTopic(deck.subjectId, deck.topic);
    entry.totalCards += deck.cards.length;
    entry.masteredCards += deck.cards.filter((c) => c.status === 'mastered').length;
  }

  const topicProgress: TopicProgressItem[] = Array.from(topicMap.values()).map((entry) => {
    const averageQuizScore =
      entry.scores.length > 0
        ? Math.round(entry.scores.reduce((sum, s) => sum + s, 0) / entry.scores.length)
        : null;
    const masteryPercent =
      entry.totalCards > 0 ? Math.round((entry.masteredCards / entry.totalCards) * 100) : 0;

    let combinedPercent = 0;
    if (averageQuizScore !== null && entry.totalCards > 0) {
      combinedPercent = Math.round(averageQuizScore * 0.65 + masteryPercent * 0.35);
    } else if (averageQuizScore !== null) {
      combinedPercent = averageQuizScore;
    } else {
      combinedPercent = masteryPercent;
    }

    const isWeak =
      (averageQuizScore !== null && averageQuizScore < 70) ||
      (entry.totalCards > 0 && masteryPercent < 50 && (averageQuizScore === null || averageQuizScore < 80));

    return {
      subjectId: entry.subjectId,
      subjectName: subjectNameMap.get(entry.subjectId) ?? entry.subjectId,
      topic: entry.topic,
      averageQuizScore,
      quizCount: entry.scores.length,
      masteredCards: entry.masteredCards,
      totalCards: entry.totalCards,
      masteryPercent,
      combinedPercent,
      isWeak,
    };
  });

  topicProgress.sort((a, b) => a.combinedPercent - b.combinedPercent);

  const weakTopics = topicProgress.filter((t) => t.isWeak);

  const subjectSummaries: SubjectProgressSummary[] = subjects.map((subject) => {
    const subResults = quizResults.filter((r) => r.subjectId === subject.id);
    const subDecks = decks.filter((d) => d.subjectId === subject.id);
    const totalCards = subDecks.reduce((acc, d) => acc + d.cards.length, 0);
    const masteredCards = subDecks.reduce(
      (acc, d) => acc + d.cards.filter((c) => c.status === 'mastered').length,
      0
    );
    const averageQuizScore =
      subResults.length > 0
        ? Math.round(subResults.reduce((sum, r) => sum + r.score, 0) / subResults.length)
        : null;
    const cardPct = totalCards > 0 ? Math.round((masteredCards / totalCards) * 100) : 0;
    const overallPercent =
      averageQuizScore !== null && totalCards > 0
        ? Math.round(averageQuizScore * 0.65 + cardPct * 0.35)
        : averageQuizScore ?? cardPct;

    return {
      subjectId: subject.id,
      subjectName: subject.name,
      averageQuizScore,
      masteredCards,
      totalCards,
      overallPercent,
    };
  });

  const overallQuizAverage =
    quizResults.length > 0
      ? Math.round(quizResults.reduce((s, r) => s + r.score, 0) / quizResults.length)
      : null;

  const totalCards = decks.reduce((s, d) => s + d.cards.length, 0);
  const totalMasteredCards = decks.reduce(
    (s, d) => s + d.cards.filter((c) => c.status === 'mastered').length,
    0
  );

  return {
    subjectSummaries,
    topicProgress,
    weakTopics,
    overallQuizAverage,
    totalMasteredCards,
    totalCards,
  };
}

export function updateStreakOnActivity(
  streak: StudyStreak,
  todayDateStr: string,
  yesterdayDateStr: string,
  addedFocusMinutes = 0
): StudyStreak {
  let nextDays = streak.currentDays;
  if (streak.lastActiveDate === todayDateStr) {
    nextDays = Math.max(1, streak.currentDays);
  } else if (streak.lastActiveDate === yesterdayDateStr) {
    nextDays = streak.currentDays + 1;
  } else {
    nextDays = 1;
  }

  return {
    currentDays: nextDays,
    lastActiveDate: todayDateStr,
    totalFocusMinutes: streak.totalFocusMinutes + Math.max(0, addedFocusMinutes),
  };
}

export function formatTimerClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function countCardsNeedingReview(decks: FlashcardDeck[]): number {
  return decks.reduce(
    (total, deck) =>
      total + deck.cards.filter((c) => c.status !== 'mastered').length,
    0
  );
}

export function getVisibleFlashcards(
  cards: Flashcard[],
  filterMode: 'all' | 'needs-review'
): Flashcard[] {
  if (filterMode === 'all') return cards;
  return cards.filter((c) => c.status !== 'mastered');
}
