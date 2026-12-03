import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  Clock,
  Flame,
  Layers,
  Pause,
  Play,
  Plus,
  X,
} from 'lucide-react';
import type {
  ActiveTab,
  AppDataState,
  HomeworkTask,
  TimerMode,
} from '../types/study';
import {
  classifyHomeworkStatus,
  computeProgressReport,
  countCardsNeedingReview,
  formatTimerClock,
  sortHomeworkTasks,
} from '../utils/studyLogic';
import { getSubjectTokens } from './subjectStyles';

interface DashboardViewProps {
  state: AppDataState;
  todayStr: string;
  dueReminders: HomeworkTask[];
  onDismissReminder: (taskId: string) => void;
  onNavigate: (tab: ActiveTab) => void;
  onQuickReviewDeck: (deckId?: string) => void;
  onQuickStartQuiz: (subjectId: string, topic: string) => void;
  onToggleHomework: (taskId: string) => void;
  onOpenNewNote: () => void;
  onOpenNewTask: () => void;
  timerSeconds: number;
  timerRunning: boolean;
  timerMode: TimerMode;
  timerLabel: string;
  onToggleTimer: () => void;
}

export function DashboardView({
  state,
  todayStr,
  dueReminders,
  onDismissReminder,
  onNavigate,
  onQuickReviewDeck,
  onQuickStartQuiz,
  onToggleHomework,
  onOpenNewNote,
  onOpenNewTask,
  timerSeconds,
  timerRunning,
  timerMode,
  timerLabel,
  onToggleTimer,
}: DashboardViewProps) {
  const subjectMap = new Map(state.subjects.map((s) => [s.id, s]));
  const sortedHomework = sortHomeworkTasks(state.homework, todayStr);
  const dueTodayTasks = sortedHomework.filter((t) => {
    const status = classifyHomeworkStatus(t, todayStr);
    return status === 'due-today' || status === 'overdue';
  });

  const cardsToReviewCount = countCardsNeedingReview(state.decks);
  const priorityDeck =
    state.decks.find((d) => d.cards.some((c) => c.status !== 'mastered')) ??
    state.decks[0];

  const progress = computeProgressReport(
    state.subjects,
    state.quizResults,
    state.decks
  );
  const weakestTopics =
    progress.weakTopics.length > 0
      ? progress.weakTopics.slice(0, 3)
      : progress.topicProgress.slice(0, 2);

  const formattedToday = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
            {formattedToday}
          </p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            Ready to study
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-medium text-blue-700 dark:text-blue-400">
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>
                <span className="font-mono-tabular">{state.streak.currentDays}</span>-day streak
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span>
              <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                {state.streak.totalFocusMinutes}m
              </span>{' '}
              focused
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span>
              <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                {progress.totalMasteredCards}/{progress.totalCards}
              </span>{' '}
              cards mastered
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenNewNote}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Note
          </button>
          <button
            type="button"
            onClick={onOpenNewTask}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-3.5 py-2 text-sm font-medium text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Task
          </button>
        </div>
      </div>

      {/* Active In-App Reminders */}
      {dueReminders.length > 0 && (
        <section
          aria-label="Homework reminders"
          className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/40 p-4"
        >
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
              <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Study Reminder ({dueReminders.length} due)</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('homework')}
              className="text-xs font-medium text-amber-800 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0"
            >
              View tasks
            </button>
          </div>
          <ul className="space-y-1.5">
            {dueReminders.map((task) => {
              const subj = subjectMap.get(task.subjectId);
              return (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 text-sm text-amber-950 dark:text-amber-100"
                >
                  <div className="min-w-0">
                    <span className="font-medium truncate block">{task.title}</span>
                    <span className="text-xs text-amber-800/80 dark:text-amber-300/80">
                      {subj?.shortName} · {task.reminderTime}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDismissReminder(task.id)}
                    aria-label={`Dismiss reminder for '${task.title}'`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-amber-800 dark:text-amber-300 hover:bg-amber-200/60 dark:hover:bg-amber-900/50 transition-colors shrink-0"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 4 Core 2-Tap Quick Cards (1-col mobile, 2x2 tablet & desktop) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
        {/* Card 1: Today's Homework Due */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Today&apos;s Homework Due
              </h2>
              <span className="font-mono-tabular text-xs font-semibold text-blue-700 dark:text-blue-400">
                {dueTodayTasks.length} due
              </span>
            </div>

            {dueTodayTasks.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                All caught up for today.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {dueTodayTasks.slice(0, 3).map((task) => {
                  const subj = subjectMap.get(task.subjectId);
                  const tokens = getSubjectTokens(task.subjectId);
                  const status = classifyHomeworkStatus(task, todayStr);
                  return (
                    <li key={task.id} className="flex items-center gap-2.5 py-2 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => onToggleHomework(task.id)}
                        aria-label={`Mark '${task.title}' as completed`}
                        className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0"
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-md border-2 border-slate-300 dark:border-slate-600">
                          {task.completed && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          <span className={`font-medium ${tokens.text}`}>{subj?.shortName}</span>
                          {' · '}
                          <span>{status === 'overdue' ? 'Overdue' : 'Due Today'}</span>
                          {task.reminderTime ? ` · ${task.reminderTime}` : ''}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onNavigate('homework')}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
            >
              Open Homework
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Card 2: Quick Flashcard Review */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Quick Flashcard Review
              </h2>
              <span className="font-mono-tabular text-xs font-semibold text-slate-600 dark:text-slate-300">
                {cardsToReviewCount} to review
              </span>
            </div>

            {priorityDeck ? (
              <div className="mt-3 space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className={getSubjectTokens(priorityDeck.subjectId).text}>
                    {subjectMap.get(priorityDeck.subjectId)?.shortName}
                  </span>{' '}
                  · {priorityDeck.topic}
                </p>
                <p className="text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                  {priorityDeck.title}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {priorityDeck.cards.filter((c) => c.status === 'mastered').length} of{' '}
                  {priorityDeck.cards.length} cards mastered
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                Create your first flashcard deck in Revise.
              </p>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onQuickReviewDeck(priorityDeck?.id)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              Review Now
            </button>
            <button
              type="button"
              onClick={() => onNavigate('revise')}
              className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
            >
              All decks
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Card 3: Focus Timer */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Focus Timer
              </h2>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {timerMode === 'study'
                  ? 'Study'
                  : timerMode === 'short-break'
                  ? 'Short Break'
                  : 'Long Break'}
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-3">
              <span
                className="font-mono-tabular text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
                data-testid="dashboard-timer-display"
              >
                {formatTimerClock(timerSeconds)}
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400 truncate">
                {timerLabel}
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onToggleTimer}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              {timerRunning ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Start Focus
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('timer')}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              Customize
            </button>
          </div>
        </section>

        {/* Card 4: Weakest Topics to Revise */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Weakest Topics to Revise
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Notes
              </button>
            </div>

            {weakestTopics.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                Take a quiz to spot weak topics automatically.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {weakestTopics.slice(0, 2).map((item) => {
                  const tokens = getSubjectTokens(item.subjectId);
                  return (
                    <li
                      key={`${item.subjectId}-${item.topic}`}
                      className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {item.isWeak && (
                            <AlertTriangle
                              className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {item.topic}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          <span className={`font-medium ${tokens.text}`}>
                            {item.subjectName}
                          </span>
                          {' · '}
                          <span className="font-mono-tabular">
                            {item.averageQuizScore !== null
                              ? `Quiz ${item.averageQuizScore}%`
                              : `Mastery ${item.masteryPercent}%`}
                            {item.totalCards > 0
                              ? ` · ${item.masteredCards}/${item.totalCards} cards`
                              : ''}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickStartQuiz(item.subjectId, item.topic)}
                        className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        Revise
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
            >
              View Progress
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
