export type SubjectId = 'cs' | 'math' | 'bio';

export type SubjectColor = 'blue' | 'indigo' | 'emerald';

export interface Subject {
  id: SubjectId;
  name: string;
  shortName: string;
  color: SubjectColor;
}

export interface StudyNote {
  id: string;
  subjectId: SubjectId;
  topic: string;
  title: string;
  content: string;
  updatedAt: string; // ISO date string
}

export type CardMastery = 'unseen' | 'needs-review' | 'mastered';

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  status: CardMastery;
}

export interface FlashcardDeck {
  id: string;
  subjectId: SubjectId;
  topic: string;
  title: string;
  cards: Flashcard[];
  updatedAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizSet {
  id: string;
  subjectId: SubjectId;
  topic: string;
  title: string;
  questions: QuizQuestion[];
}

export interface QuizResult {
  id: string;
  quizId: string;
  subjectId: SubjectId;
  topic: string;
  score: number; // percentage 0..100
  correctCount: number;
  totalCount: number;
  completedAt: string; // ISO timestamp
}

export type HomeworkPriority = 'high' | 'medium' | 'low';

export type HomeworkStatus = 'due-today' | 'overdue' | 'upcoming' | 'completed';

export interface HomeworkTask {
  id: string;
  title: string;
  subjectId: SubjectId;
  dueDate: string; // YYYY-MM-DD
  reminderTime: string; // HH:MM (24h) or ''
  priority: HomeworkPriority;
  completed: boolean;
  dismissedReminderDate?: string; // YYYY-MM-DD
  createdAt: string;
}

export interface StudyStreak {
  currentDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  totalFocusMinutes: number;
}

export type ActiveTab = 'dashboard' | 'notes' | 'revise' | 'homework' | 'timer' | 'progress';

export type TimerMode = 'study' | 'short-break' | 'long-break';

export interface AppDataState {
  version: number;
  theme: 'light' | 'dark';
  subjects: Subject[];
  notes: StudyNote[];
  decks: FlashcardDeck[];
  quizzes: QuizSet[];
  quizResults: QuizResult[];
  homework: HomeworkTask[];
  streak: StudyStreak;
}
