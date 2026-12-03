import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState } from '../data/seedData';
import {
  buildBackupFilename,
  createBackupEnvelope,
  mergeAppStates,
  parseBackupPayload,
} from './backupLogic';

test('createBackupEnvelope wraps state and parseBackupPayload validates envelope and bare state', () => {
  const seed = createSeedState(new Date('2026-11-30T10:00:00Z'));
  const envelope = createBackupEnvelope(seed, new Date('2026-11-30T10:05:00Z'));

  const parsedEnvelope = parseBackupPayload(JSON.stringify(envelope));
  assert.equal(parsedEnvelope.ok, true);
  if (parsedEnvelope.ok) {
    assert.equal(parsedEnvelope.summary.notesCount, seed.notes.length);
    assert.equal(parsedEnvelope.summary.decksCount, seed.decks.length);
    assert.equal(parsedEnvelope.summary.exportedAt, '2026-11-30T10:05:00.000Z');
  }

  const parsedBare = parseBackupPayload(JSON.stringify(seed));
  assert.equal(parsedBare.ok, true);
});

test('parseBackupPayload rejects empty, malformed JSON, and unrelated JSON objects', () => {
  const emptyRes = parseBackupPayload('   ');
  assert.equal(emptyRes.ok, false);

  const badJson = parseBackupPayload('{not valid json');
  assert.equal(badJson.ok, false);

  const wrongShape = parseBackupPayload(JSON.stringify({ hello: 'world' }));
  assert.equal(wrongShape.ok, false);
});

test('mergeAppStates combines new notes/tasks, avoids duplicates, and preserves higher card mastery', () => {
  const current = createSeedState(new Date('2026-11-30T10:00:00Z'));
  current.theme = 'dark';

  const incoming = createSeedState(new Date('2026-11-30T10:00:00Z'));
  incoming.theme = 'light';
  incoming.notes = [
    ...incoming.notes,
    {
      id: 'note-new-99',
      subjectId: 'bio',
      topic: 'Genetics',
      title: 'Protein Synthesis',
      content: 'Transcription occurs in the nucleus; translation occurs at ribosomes.',
      updatedAt: '2026-11-30T12:00:00Z',
    },
  ];
  incoming.decks[0].cards[1].status = 'mastered';
  incoming.streak.totalFocusMinutes = 120;

  const merged = mergeAppStates(current, incoming);

  // Preserves current user theme
  assert.equal(merged.theme, 'dark');
  // Adds new note without duplicating existing notes
  assert.equal(merged.notes.length, current.notes.length + 1);
  assert.ok(merged.notes.some((n) => n.id === 'note-new-99'));
  // Upgrades card mastery from needs-review to mastered
  assert.equal(merged.decks[0].cards[1].status, 'mastered');
  // Keeps higher focus minutes
  assert.equal(merged.streak.totalFocusMinutes, 120);
});

test('buildBackupFilename produces clean dated .json filename', () => {
  const name = buildBackupFilename(new Date('2026-11-30T10:00:00'));
  assert.equal(name, 'studypulse11-backup-2026-11-30.json');
});
