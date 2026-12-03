import { useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Clock,
  Plus,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type {
  HomeworkPriority,
  HomeworkStatus,
  HomeworkTask,
  Subject,
  SubjectId,
} from '../types/study';
import { classifyHomeworkStatus, sortHomeworkTasks } from '../utils/studyLogic';
import { getSubjectTokens } from './subjectStyles';

interface HomeworkViewProps {
  subjects: Subject[];
  tasks: HomeworkTask[];
  todayStr: string;
  dueReminders: HomeworkTask[];
  initialAddOpen?: boolean;
  onClearInitialAdd?: () => void;
  onAddTask: (task: Omit<HomeworkTask, 'id' | 'completed' | 'createdAt'>) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onDismissReminder: (taskId: string) => void;
  onStartFocusForTask: (task: HomeworkTask) => void;
}

const STATUS_BADGE: Record<
  HomeworkStatus,
  { label: string; classes: string }
> = {
  'due-today': {
    label: 'Due Today',
    classes:
      'bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  overdue: {
    label: 'Overdue',
    classes:
      'bg-red-100 text-red-900 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
  },
  upcoming: {
    label: 'Upcoming',
    classes:
      'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  },
  completed: {
    label: 'Completed',
    classes:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
};

export function HomeworkView({
  subjects,
  tasks,
  todayStr,
  dueReminders,
  initialAddOpen,
  onClearInitialAdd,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onDismissReminder,
  onStartFocusForTask,
}: HomeworkViewProps) {
  const [filter, setFilter] = useState<'all' | 'due-today' | 'upcoming' | 'completed'>('all');
  const [showForm, setShowForm] = useState(Boolean(initialAddOpen));
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState<SubjectId>('cs');
  const [dueDate, setDueDate] = useState(todayStr);
  const [reminderTime, setReminderTime] = useState('17:00');
  const [priority, setPriority] = useState<HomeworkPriority>('medium');
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialAddOpen) {
      setShowForm(true);
      onClearInitialAdd?.();
    }
  }, [initialAddOpen]);

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const sortedTasks = sortHomeworkTasks(tasks, todayStr);

  const visibleTasks = sortedTasks.filter((task) => {
    const status = classifyHomeworkStatus(task, todayStr);
    if (filter === 'all') return true;
    if (filter === 'due-today') return status === 'due-today' || status === 'overdue';
    if (filter === 'upcoming') return status === 'upcoming';
    return status === 'completed';
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a homework task description.');
      return;
    }
    if (!dueDate) {
      setError('Please pick a due date.');
      return;
    }
    onAddTask({
      title: title.trim(),
      subjectId,
      dueDate,
      reminderTime,
      priority,
    });
    setTitle('');
    setDueDate(todayStr);
    setReminderTime('17:00');
    setPriority('medium');
    setError('');
    setShowForm(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Homework &amp; Reminders
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track due dates, priorities, and in-app study reminders
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Homework
        </button>
      </div>

      {/* Active Reminders */}
      {dueReminders.length > 0 && (
        <div
          role="region"
          aria-label="Active homework reminders"
          className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span>Reminder Triggered</span>
          </div>
          {dueReminders.map((task) => (
            <div key={task.id} className="flex items-center justify-between gap-3 text-sm text-amber-950 dark:text-amber-100">
              <span>
                {task.title} · <span className="font-mono-tabular">{task.reminderTime}</span>
              </span>
              <button
                type="button"
                onClick={() => onDismissReminder(task.id)}
                aria-label={`Dismiss reminder for '${task.title}'`}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-amber-200/60 dark:hover:bg-amber-900/50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add Homework Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              New Homework Task
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div>
            <label
              htmlFor="hw-title-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Task Title
            </label>
            <input
              id="hw-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Complete Chapter 4 Biology Questions"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div>
              <label htmlFor="hw-subject" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Subject
              </label>
              <select
                id="hw-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value as SubjectId)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hw-due-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Due Date
              </label>
              <input
                id="hw-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="hw-priority" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Priority
              </label>
              <select
                id="hw-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as HomeworkPriority)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              >
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>

            <div>
              <label htmlFor="hw-reminder" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Reminder Time
              </label>
              <input
                id="hw-reminder"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 px-6 text-sm font-semibold text-white transition-colors"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter homework tasks"
        className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 gap-1"
      >
        {(
          [
            ['all', 'All'],
            ['due-today', 'Due Today'],
            ['upcoming', 'Upcoming'],
            ['completed', 'Completed'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              filter === key
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {visibleTasks.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No homework tasks in this filter
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Add a task with a due date and reminder to stay on top of Year 11 deadlines.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {visibleTasks.map((task) => {
              const status = classifyHomeworkStatus(task, todayStr);
              const badge = STATUS_BADGE[status];
              const subj = subjectMap.get(task.subjectId);
              const tokens = getSubjectTokens(task.subjectId);

              return (
                <li
                  key={task.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      aria-label={
                        task.completed
                          ? `Mark '${task.title}' as incomplete`
                          : `Mark '${task.title}' as completed`
                      }
                      className="min-h-[44px] min-w-[44px] -ml-1.5 -mt-1.5 flex items-center justify-center rounded-xl shrink-0"
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border-2 transition-colors ${
                          task.completed
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
                        }`}
                      >
                        {task.completed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                        <p
                          className={`text-sm font-semibold ${
                            task.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className={`font-semibold ${tokens.text}`}>{subj?.name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          {task.dueDate}
                        </span>
                        {task.reminderTime && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-mono-tabular">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              {task.reminderTime}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{task.priority} priority</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => onStartFocusForTask(task)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                        Focus
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete task '${task.title}'`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
