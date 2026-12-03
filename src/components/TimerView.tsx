import { Pause, Play, RotateCcw } from 'lucide-react';
import type { HomeworkTask, Subject, TimerMode } from '../types/study';
import { formatTimerClock } from '../utils/studyLogic';

interface TimerViewProps {
  subjects: Subject[];
  homework: HomeworkTask[];
  mode: TimerMode;
  secondsLeft: number;
  totalDurationSeconds: number;
  isRunning: boolean;
  studyMinutes: number;
  linkedValue: string; // "subject:cs" or "task:hw-1"
  totalFocusMinutes: number;
  onChangeMode: (mode: TimerMode) => void;
  onChangeStudyMinutes: (mins: number) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onChangeLinkedValue: (value: string) => void;
  onCompleteEarly: () => void;
}

export function TimerView({
  subjects,
  homework,
  mode,
  secondsLeft,
  totalDurationSeconds,
  isRunning,
  studyMinutes,
  linkedValue,
  totalFocusMinutes,
  onChangeMode,
  onChangeStudyMinutes,
  onToggleRun,
  onReset,
  onChangeLinkedValue,
  onCompleteEarly,
}: TimerViewProps) {
  const progress =
    totalDurationSeconds > 0
      ? Math.min(1, Math.max(0, (totalDurationSeconds - secondsLeft) / totalDurationSeconds))
      : 0;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const activeTasks = homework.filter((t) => !t.completed);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Focus Study Timer
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Distraction-free Pomodoro countdown linked to your subjects or homework
          </p>
        </div>
        <span className="font-mono-tabular text-sm font-semibold text-blue-700 dark:text-blue-400">
          {totalFocusMinutes}m logged total
        </span>
      </div>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Timer session mode"
        className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 dark:bg-slate-900 p-1.5 border border-slate-200 dark:border-slate-800"
      >
        {(
          [
            ['study', `Study (${studyMinutes}m)`],
            ['short-break', 'Short Break (5m)'],
            ['long-break', 'Long Break (15m)'],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => onChangeMode(m)}
            className={`min-h-[44px] rounded-xl px-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              mode === m
                ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main Clock Card */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col items-center space-y-6">
        <div className="relative flex items-center justify-center">
          <svg className="h-60 w-60 -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              strokeWidth="10"
              className="stroke-slate-100 dark:stroke-slate-800"
            />
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="stroke-blue-600 dark:stroke-blue-500 transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className="font-mono-tabular text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
              data-testid="timer-main-clock"
            >
              {formatTimerClock(secondsLeft)}
            </span>
            <span className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              {isRunning ? 'Session active' : 'Paused'}
            </span>
          </div>
        </div>

        {/* Custom Study Duration Presets */}
        {mode === 'study' && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[15, 25, 40, 50].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onChangeStudyMinutes(mins)}
                className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold font-mono-tabular border transition-colors ${
                  studyMinutes === mins
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          <button
            type="button"
            onClick={onToggleRun}
            className="inline-flex min-h-[52px] min-w-[160px] items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-6 py-3 text-base font-semibold text-white dark:text-slate-950 transition-colors"
          >
            {isRunning ? (
              <>
                <Pause className="h-5 w-5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-5 w-5" aria-hidden="true" />
                Start Focus
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            aria-label="Reset focus timer"
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </button>

          {mode === 'study' && secondsLeft < totalDurationSeconds && (
            <button
              type="button"
              onClick={onCompleteEarly}
              className="inline-flex min-h-[52px] items-center justify-center rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
            >
              Log Elapsed Time
            </button>
          )}
        </div>

        {/* Linked Subject or Task Selector */}
        <div className="w-full pt-4 border-t border-slate-100 dark:border-slate-800">
          <label
            htmlFor="timer-link-select"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
          >
            Linked Subject or Homework Task
          </label>
          <select
            id="timer-link-select"
            value={linkedValue}
            onChange={(e) => onChangeLinkedValue(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
          >
            <optgroup label="Year 11 Subjects">
              {subjects.map((s) => (
                <option key={s.id} value={`subject:${s.id}`}>
                  {s.name}
                </option>
              ))}
            </optgroup>
            {activeTasks.length > 0 && (
              <optgroup label="Pending Homework Tasks">
                {activeTasks.map((t) => (
                  <option key={t.id} value={`task:${t.id}`}>
                    Task: {t.title}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
      </div>
    </div>
  );
}
