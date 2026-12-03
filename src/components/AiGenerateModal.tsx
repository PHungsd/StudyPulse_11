import { useEffect, useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import type {
  FlashcardDeck,
  QuizSet,
  Subject,
  SubjectId,
} from '../types/study';

interface AiGenerateModalProps {
  open: boolean;
  subjects: Subject[];
  initialNoteText?: string;
  initialSubjectId?: SubjectId;
  initialTopic?: string;
  onClose: () => void;
  onSaveDeck: (deck: Omit<FlashcardDeck, 'id' | 'updatedAt'>) => void;
  onSaveQuiz: (quiz: Omit<QuizSet, 'id'>) => void;
}

export function AiGenerateModal({
  open,
  subjects,
  initialNoteText = '',
  initialSubjectId = 'cs',
  initialTopic = '',
  onClose,
  onSaveDeck,
  onSaveQuiz,
}: AiGenerateModalProps) {
  const [mode, setMode] = useState<'flashcards' | 'quiz'>('flashcards');
  const [subjectId, setSubjectId] = useState<SubjectId>(initialSubjectId);
  const [topic, setTopic] = useState(initialTopic);
  const [noteText, setNoteText] = useState(initialNoteText);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setSubjectId(initialSubjectId);
      setTopic(initialTopic);
      setNoteText(initialNoteText);
      setError('');
      setLoading(false);
    }
  }, [open, initialNoteText, initialSubjectId, initialTopic]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const subjectName = subjects.find((s) => s.id === subjectId)?.name ?? 'Year 11';

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (noteText.trim().length < 15) {
      setError('Paste at least 15 characters of study notes to generate.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteText: noteText.trim(),
          mode,
          subjectName,
          topic: topic.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Could not generate study set. Check your connection.');
        setLoading(false);
        return;
      }

      const resolvedTopic = topic.trim() || 'AI Study Notes';
      if (mode === 'flashcards' && Array.isArray(data.cards)) {
        onSaveDeck({
          subjectId,
          topic: resolvedTopic,
          title: `${resolvedTopic} (AI Set)`,
          cards: data.cards.map((c: { front: string; back: string }, idx: number) => ({
            id: `ai-fc-${Date.now()}-${idx}`,
            front: String(c.front ?? ''),
            back: String(c.back ?? ''),
            status: 'unseen' as const,
          })),
        });
        onClose();
      } else if (mode === 'quiz' && Array.isArray(data.questions)) {
        onSaveQuiz({
          subjectId,
          topic: resolvedTopic,
          title: `${resolvedTopic} Quick Quiz`,
          questions: data.questions.map(
            (
              q: {
                question: string;
                options: string[];
                correctIndex: number;
                explanation: string;
              },
              idx: number
            ) => ({
              id: `ai-q-${Date.now()}-${idx}`,
              question: q.question,
              options: q.options,
              correctIndex: q.correctIndex,
              explanation: q.explanation,
            })
          ),
        });
        onClose();
      } else {
        setError('Unexpected AI response format. Please try again.');
      }
    } catch {
      setError(
        'AI Quick-Generate requires an internet connection. Offline notes, flashcards, quizzes, and timers still work normally.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-generate-title"
    >
      <div className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2
              id="ai-generate-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-50"
            >
              AI Quick-Generate
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Quick-Generate modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Turn any pasted Year 11 study note into 5 flashcards or a 5-question multiple-choice quiz saved locally.
        </p>

        <form onSubmit={handleGenerate} className="mt-4 space-y-4">
          {/* Output Mode */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMode('flashcards')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                mode === 'flashcards'
                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              5 Flashcards
            </button>
            <button
              type="button"
              onClick={() => setMode('quiz')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                mode === 'quiz'
                  ? 'bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              5-Question Quiz
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ai-subject"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Subject
              </label>
              <select
                id="ai-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value as SubjectId)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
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
                htmlFor="ai-topic"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Topic
              </label>
              <input
                id="ai-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Cellular Respiration"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="ai-note-text"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
            >
              Paste Study Notes
            </label>
            <textarea
              id="ai-note-text"
              rows={6}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Paste class notes, textbook summary, or revision points here..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-400 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Generate {mode === 'flashcards' ? '5 Flashcards' : '5-Question Quiz'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
