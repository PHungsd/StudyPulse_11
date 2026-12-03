import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { StudyNote, Subject, SubjectId } from '../types/study';
import { filterNotes } from '../utils/studyLogic';
import { getSubjectTokens } from './subjectStyles';

interface NotesViewProps {
  subjects: Subject[];
  notes: StudyNote[];
  initialCreateOpen?: boolean;
  onClearInitialCreate?: () => void;
  onSaveNote: (note: Omit<StudyNote, 'id' | 'updatedAt'>, existingId?: string) => StudyNote;
  onDeleteNote: (noteId: string) => void;
  onGenerateFromNote: (note: StudyNote) => void;
}

export function NotesView({
  subjects,
  notes,
  initialCreateOpen,
  onClearInitialCreate,
  onSaveNote,
  onDeleteNote,
  onGenerateFromNote,
}: NotesViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    notes[0]?.id ?? null
  );
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  // Editor state
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [formSubjectId, setFormSubjectId] = useState<SubjectId>('cs');
  const [formTopic, setFormTopic] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (initialCreateOpen) {
      startCreate();
      onClearInitialCreate?.();
    }
  }, [initialCreateOpen]);

  const filteredNotes = filterNotes(notes, subjectFilter, searchQuery);
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const activeNote =
    filteredNotes.find((n) => n.id === selectedNoteId) ??
    notes.find((n) => n.id === selectedNoteId) ??
    filteredNotes[0] ??
    null;

  function startCreate() {
    setEditingId(undefined);
    setFormSubjectId(subjectFilter === 'all' ? 'cs' : subjectFilter);
    setFormTopic('');
    setFormTitle('');
    setFormContent('');
    setFormError('');
    setIsEditing(true);
    setMobileShowDetail(true);
  }

  function startEdit(note: StudyNote) {
    setEditingId(note.id);
    setFormSubjectId(note.subjectId);
    setFormTopic(note.topic);
    setFormTitle(note.title);
    setFormContent(note.content);
    setFormError('');
    setIsEditing(true);
    setMobileShowDetail(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError('Please enter a note title.');
      return;
    }
    if (!formTopic.trim()) {
      setFormError('Please enter a topic name (e.g. Quadratic Functions).');
      return;
    }
    if (!formContent.trim()) {
      setFormError('Please enter your study notes.');
      return;
    }

    const saved = onSaveNote(
      {
        subjectId: formSubjectId,
        topic: formTopic.trim(),
        title: formTitle.trim(),
        content: formContent.trim(),
      },
      editingId
    );
    setSelectedNoteId(saved.id);
    setIsEditing(false);
    setFormError('');
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Study Notes
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Organized by Year 11 subject and topic · Instant offline search
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Note
        </button>
      </div>

      {/* Filter Tabs + Search Bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="Filter notes by subject"
          className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200/80 dark:border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subjectFilter === 'all'}
            onClick={() => setSubjectFilter('all')}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              subjectFilter === 'all'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            All
          </button>
          {subjects.map((subject) => {
            const active = subjectFilter === subject.id;
            const tokens = getSubjectTokens(subject.id);
            return (
              <button
                key={subject.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubjectFilter(subject.id)}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-800 shadow-xs ' + tokens.text
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="sm:hidden">{subject.shortName}</span>
                <span className="hidden sm:inline">{subject.name}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 lg:w-80">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="notes-search-input" className="sr-only">
            Search study notes
          </label>
          <input
            id="notes-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes, topics, keywords..."
            className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      {/* Master-Detail Workspace (stacked mobile, 2-col split on tablet md+ & desktop) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12 items-start">
        {/* Notes List */}
        <div
          className={`md:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden ${
            mobileShowDetail ? 'hidden md:block' : 'block'
          }`}
        >
          {filteredNotes.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No matching notes found
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try clearing your search or create a new Year 11 note.
              </p>
              <button
                type="button"
                onClick={startCreate}
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create Note
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredNotes.map((note) => {
                const subj = subjectMap.get(note.subjectId);
                const tokens = getSubjectTokens(note.subjectId);
                const isSelected = !isEditing && activeNote?.id === note.id;
                return (
                  <li key={note.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNoteId(note.id);
                        setIsEditing(false);
                        setMobileShowDetail(true);
                      }}
                      className={`w-full text-left px-5 py-4 transition-colors ${
                        isSelected
                          ? 'bg-blue-50/80 dark:bg-blue-950/35'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className={`font-semibold ${tokens.text}`}>
                          {subj?.name}
                        </span>
                        {' · '}
                        <span>{note.topic}</span>
                      </p>
                      <h2 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {note.title}
                      </h2>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {note.content}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Reader / Editor Pane */}
        <div
          className={`md:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 ${
            mobileShowDetail ? 'block' : 'hidden md:block'
          }`}
        >
          {isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                  {editingId ? 'Edit Study Note' : 'New Study Note'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setMobileShowDetail(false);
                  }}
                  className="min-h-[44px] px-3 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  Cancel
                </button>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm text-red-700 dark:text-red-300"
                >
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="note-subject-select"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                  >
                    Subject
                  </label>
                  <select
                    id="note-subject-select"
                    value={formSubjectId}
                    onChange={(e) => setFormSubjectId(e.target.value as SubjectId)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="note-topic-input"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                  >
                    Topic
                  </label>
                  <input
                    id="note-topic-input"
                    type="text"
                    value={formTopic}
                    onChange={(e) => setFormTopic(e.target.value)}
                    placeholder="e.g. Algorithms & Big-O"
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="note-title-input"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Note Title
                </label>
                <input
                  id="note-title-input"
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Binary Search vs Linear Search"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="note-content-input"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Study Content
                </label>
                <textarea
                  id="note-content-input"
                  rows={8}
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder="Write key concepts, formulas, definitions, or examples..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="submit"
                  className="min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-6 py-2.5 text-sm font-semibold text-white dark:text-slate-950 transition-colors"
                >
                  Save Note
                </button>
              </div>
            </form>
          ) : activeNote ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="md:hidden inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  All Notes
                </button>

                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className={getSubjectTokens(activeNote.subjectId).text}>
                    {subjectMap.get(activeNote.subjectId)?.name}
                  </span>
                  {' · '}
                  <span>{activeNote.topic}</span>
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onGenerateFromNote(activeNote)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    AI Quick-Generate
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(activeNote)}
                    aria-label={`Edit note '${activeNote.title}'`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteNote(activeNote.id);
                      setMobileShowDetail(false);
                    }}
                    aria-label={`Delete note '${activeNote.title}'`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <h2 className="mt-5 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50">
                {activeNote.title}
              </h2>

              <div className="mt-4 space-y-3 text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                {activeNote.content}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Select a note from the list or create a new one.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
