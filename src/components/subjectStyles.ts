import type { SubjectColor, SubjectId } from '../types/study';

export interface SubjectStyleTokens {
  text: string;
  accentBg: string;
  barBg: string;
  activeTab: string;
  subtleBorder: string;
}

const COLOR_MAP: Record<SubjectColor, SubjectStyleTokens> = {
  blue: {
    text: 'text-blue-700 dark:text-blue-400',
    accentBg: 'bg-blue-600 dark:bg-blue-500',
    barBg: 'bg-blue-600 dark:bg-blue-500',
    activeTab: 'bg-blue-600 text-white dark:bg-blue-500 dark:text-slate-950',
    subtleBorder: 'border-blue-200 dark:border-blue-800/60',
  },
  indigo: {
    text: 'text-indigo-700 dark:text-indigo-400',
    accentBg: 'bg-indigo-600 dark:bg-indigo-500',
    barBg: 'bg-indigo-600 dark:bg-indigo-500',
    activeTab: 'bg-indigo-600 text-white dark:bg-indigo-500 dark:text-slate-950',
    subtleBorder: 'border-indigo-200 dark:border-indigo-800/60',
  },
  emerald: {
    text: 'text-emerald-700 dark:text-emerald-400',
    accentBg: 'bg-emerald-600 dark:bg-emerald-500',
    barBg: 'bg-emerald-600 dark:bg-emerald-500',
    activeTab: 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950',
    subtleBorder: 'border-emerald-200 dark:border-emerald-800/60',
  },
};

export function getSubjectTokens(subjectId: SubjectId): SubjectStyleTokens {
  if (subjectId === 'math') return COLOR_MAP.indigo;
  if (subjectId === 'bio') return COLOR_MAP.emerald;
  return COLOR_MAP.blue;
}
