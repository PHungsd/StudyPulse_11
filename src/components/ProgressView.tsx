import { AlertTriangle, Flame, RotateCcw } from 'lucide-react';
import type { AppDataState } from '../types/study';
import { computeProgressReport } from '../utils/studyLogic';
import { getSubjectTokens } from './subjectStyles';

interface ProgressViewProps {
  state: AppDataState;
  onPracticeTopic: (subjectId: string, topic: string) => void;
  onResetSampleData: () => void;
}

export function ProgressView({
  state,
  onPracticeTopic,
  onResetSampleData,
}: ProgressViewProps) {
  const report = computeProgressReport(
    state.subjects,
    state.quizResults,
    state.decks
  );

  const subjectMap = new Map(state.subjects.map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Progress &amp; Study Stats
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Quiz scores, flashcard mastery, and weak topics that need attention
          </p>
        </div>
      </div>

      {/* Top 4 Stat Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Study Streak
          </p>
          <p className="mt-2 flex items-center gap-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
            <Flame className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            {state.streak.currentDays}d
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Quiz Score
          </p>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
            {report.overallQuizAverage !== null ? `${report.overallQuizAverage}%` : '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Flashcards Mastered
          </p>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
            {report.totalMasteredCards}/{report.totalCards}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Focus Time Logged
          </p>
          <p className="mt-2 font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
            {state.streak.totalFocusMinutes}m
          </p>
        </div>
      </div>

      {/* Subject Progress Bars */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
          Progress by Subject
        </h2>
        <div className="space-y-4">
          {report.subjectSummaries.map((sub) => {
            const tokens = getSubjectTokens(sub.subjectId);
            return (
              <div key={sub.subjectId} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className={`font-semibold ${tokens.text}`}>
                    {sub.subjectName}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {sub.averageQuizScore !== null
                      ? `Quiz avg ${sub.averageQuizScore}%`
                      : 'No quizzes yet'}{' '}
                    · {sub.masteredCards}/{sub.totalCards} cards · Overall {sub.overallPercent}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${tokens.barBg}`}
                    style={{ width: `${sub.overallPercent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Topic Breakdown & Weak Topics */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Topic Breakdown &amp; Weak Areas
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Topics below 70% flagged for revision
          </span>
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {report.topicProgress.map((item) => {
            const tokens = getSubjectTokens(item.subjectId);
            return (
              <li
                key={`${item.subjectId}-${item.topic}`}
                className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.isWeak && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Weak Topic
                      </span>
                    )}
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.topic}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className={`font-medium ${tokens.text}`}>{item.subjectName}</span>
                    {' · '}
                    <span className="font-mono-tabular">
                      {item.averageQuizScore !== null
                        ? `Quiz ${item.averageQuizScore}% (${item.quizCount})`
                        : 'No quiz yet'}
                    </span>
                    {' · '}
                    <span className="font-mono-tabular">
                      Cards {item.masteredCards}/{item.totalCards}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="w-28">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          item.isWeak
                            ? 'bg-amber-500'
                            : tokens.barBg
                        }`}
                        style={{ width: `${item.combinedPercent}%` }}
                      />
                    </div>
                  </div>
                  <span className="w-10 text-right font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {item.combinedPercent}%
                  </span>
                  <button
                    type="button"
                    onClick={() => onPracticeTopic(item.subjectId, item.topic)}
                    className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Revise
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Recent Quiz History */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
          Recent Quiz Scores
        </h2>
        {state.quizResults.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No completed quizzes yet. Take any self-quiz to log your first score.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...state.quizResults]
              .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
              .slice(0, 8)
              .map((res) => {
                const subj = subjectMap.get(res.subjectId);
                const tokens = getSubjectTokens(res.subjectId);
                return (
                  <li
                    key={res.id}
                    className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {res.topic}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className={tokens.text}>{subj?.name}</span> ·{' '}
                        {new Date(res.completedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right font-mono-tabular shrink-0">
                      <span
                        className={`text-sm font-bold ${
                          res.score < 70
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {res.score}%
                      </span>
                      <span className="block text-xs text-slate-400">
                        {res.correctCount}/{res.totalCount}
                      </span>
                    </div>
                  </li>
                );
              })}
          </ul>
        )}
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onResetSampleData}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Restore Year 11 Sample Data
        </button>
      </div>
    </div>
  );
}
