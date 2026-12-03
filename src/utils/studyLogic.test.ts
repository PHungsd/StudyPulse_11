import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyHomeworkStatus,
  computeProgressReport,
  countCardsNeedingReview,
  filterNotes,
  formatTimerClock,
  getDueReminders,
  sortHomeworkTasks,
  updateStreakOnActivity,
} from './studyLogic';
import { createSeedState } from '../data/seedData';

test('filterNotes filters by subject and keyword across title, topic, and content', () => {
  const seed = createSeedState(new Date('2026-11-25T10:00:00Z'));
  const allNotes = seed.notes;

  const csNotes = filterNotes(allNotes, 'cs', '');
  assert.equal(csNotes.length, 2);
  assert.ok(csNotes.every((n) => n.subjectId === 'cs'));

  const searchDiscriminant = filterNotes(allNotes, 'all', 'discriminant');
  assert.equal(searchDiscriminant.length, 1);
  assert.equal(searchDiscriminant[0].subjectId, 'math');

  const noMatch = filterNotes(allNotes, 'bio', 'binary search');
  assert.equal(noMatch.length, 0);
});

test('classifyHomeworkStatus and sortHomeworkTasks prioritize overdue and due-today incomplete tasks', () => {
  const today = '2026-11-25';
  assert.equal(
    classifyHomeworkStatus({ completed: false, dueDate: '2026-11-25' }, today),
    'due-today'
  );
  assert.equal(
    classifyHomeworkStatus({ completed: false, dueDate: '2026-11-24' }, today),
    'overdue'
  );
  assert.equal(
    classifyHomeworkStatus({ completed: false, dueDate: '2026-11-27' }, today),
    'upcoming'
  );
  assert.equal(
    classifyHomeworkStatus({ completed: true, dueDate: '2026-11-25' }, today),
    'completed'
  );

  const sorted = sortHomeworkTasks(
    [
      {
        id: '1',
        title: 'Done',
        subjectId: 'cs',
        dueDate: '2026-11-25',
        reminderTime: '',
        priority: 'high',
        completed: true,
        createdAt: '',
      },
      {
        id: '2',
        title: 'Upcoming',
        subjectId: 'math',
        dueDate: '2026-11-27',
        reminderTime: '',
        priority: 'high',
        completed: false,
        createdAt: '',
      },
      {
        id: '3',
        title: 'Today Low',
        subjectId: 'bio',
        dueDate: '2026-11-25',
        reminderTime: '',
        priority: 'low',
        completed: false,
        createdAt: '',
      },
      {
        id: '4',
        title: 'Today High',
        subjectId: 'cs',
        dueDate: '2026-11-25',
        reminderTime: '',
        priority: 'high',
        completed: false,
        createdAt: '',
      },
    ],
    today
  );

  assert.deepEqual(
    sorted.map((t) => t.id),
    ['4', '3', '2', '1']
  );
});

test('getDueReminders returns due-today uncompleted tasks whose reminder time has passed and not dismissed', () => {
  const today = '2026-11-25';
  const tasks = [
    {
      id: 'a',
      title: 'Due now',
      subjectId: 'cs' as const,
      dueDate: today,
      reminderTime: '14:00',
      priority: 'high' as const,
      completed: false,
      createdAt: '',
    },
    {
      id: 'b',
      title: 'Later today',
      subjectId: 'math' as const,
      dueDate: today,
      reminderTime: '19:30',
      priority: 'medium' as const,
      completed: false,
      createdAt: '',
    },
    {
      id: 'c',
      title: 'Already dismissed',
      subjectId: 'bio' as const,
      dueDate: today,
      reminderTime: '09:00',
      priority: 'low' as const,
      completed: false,
      dismissedReminderDate: today,
      createdAt: '',
    },
  ];

  const due = getDueReminders(tasks, today, '15:15');
  assert.equal(due.length, 1);
  assert.equal(due[0].id, 'a');
});

test('computeProgressReport identifies weak topics below 70% and aggregates flashcard mastery', () => {
  const seed = createSeedState(new Date('2026-11-25T10:00:00Z'));
  const report = computeProgressReport(seed.subjects, seed.quizResults, seed.decks);

  assert.equal(report.overallQuizAverage, 75); // (50 + 75 + 100) / 3 = 75
  assert.ok(report.weakTopics.some((t) => t.topic === 'Quadratic Functions' && t.isWeak));
  assert.ok(!report.weakTopics.some((t) => t.topic === 'Cellular Respiration'));
  assert.ok(countCardsNeedingReview(seed.decks) > 0);
});

test('updateStreakOnActivity preserves same-day streak, increments consecutive day, and resets gap', () => {
  const base = { currentDays: 4, lastActiveDate: '2026-11-24', totalFocusMinutes: 50 };

  const consecutive = updateStreakOnActivity(base, '2026-11-25', '2026-11-24', 25);
  assert.equal(consecutive.currentDays, 5);
  assert.equal(consecutive.totalFocusMinutes, 75);

  const sameDay = updateStreakOnActivity(consecutive, '2026-11-25', '2026-11-24', 10);
  assert.equal(sameDay.currentDays, 5);
  assert.equal(sameDay.totalFocusMinutes, 85);

  const missedGap = updateStreakOnActivity(base, '2026-11-27', '2026-11-26', 0);
  assert.equal(missedGap.currentDays, 1);
});

test('formatTimerClock formats MM:SS accurately with zero padding', () => {
  assert.equal(formatTimerClock(1500), '25:00');
  assert.equal(formatTimerClock(65), '01:05');
  assert.equal(formatTimerClock(0), '00:00');
  assert.equal(formatTimerClock(-5), '00:00');
});
