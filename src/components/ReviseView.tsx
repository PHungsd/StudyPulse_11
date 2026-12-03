import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  CardMastery,
  FlashcardDeck,
  QuizResult,
  QuizSet,
  Subject,
  SubjectId,
} from '../types/study';
import { getVisibleFlashcards } from '../utils/studyLogic';
import { getSubjectTokens } from './subjectStyles';

interface ReviseViewProps {
  subjects: Subject[];
  decks: FlashcardDeck[];
  quizzes: QuizSet[];
  initialMode?: 'flashcards' | 'quizzes';
  initialDeckId?: string | null;
  initialQuizId?: string | null;
  initialCardFilter?: 'all' | 'needs-review';
  onClearInitialTarget?: () => void;
  onUpdateCardStatus: (deckId: string, cardId: string, status: CardMastery) => void;
  onAddCardToDeck: (deckId: string, front: string, back: string) => void;
  onCreateDeck: (deck: Omit<FlashcardDeck, 'id' | 'updatedAt'>) => string;
  onRecordQuizResult: (result: Omit<QuizResult, 'id' | 'completedAt'>) => void;
  onOpenAiGenerate: () => void;
}

export function ReviseView({
  subjects,
  decks,
  quizzes,
  initialMode = 'flashcards',
  initialDeckId,
  initialQuizId,
  initialCardFilter = 'all',
  onClearInitialTarget,
  onUpdateCardStatus,
  onAddCardToDeck,
  onCreateDeck,
  onRecordQuizResult,
  onOpenAiGenerate,
}: ReviseViewProps) {
  const [subTab, setSubTab] = useState<'flashcards' | 'quizzes'>(initialMode);
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');

  // Flashcard session state
  const [activeDeckId, setActiveDeckId] = useState<string | null>(initialDeckId ?? null);
  const [cardFilter, setCardFilter] = useState<'all' | 'needs-review'>('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Add card / create deck forms
  const [showNewDeckForm, setShowNewDeckForm] = useState(false);
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [newDeckTopic, setNewDeckTopic] = useState('');
  const [newDeckSubject, setNewDeckSubject] = useState<SubjectId>('cs');
  const [newDeckFirstFront, setNewDeckFirstFront] = useState('');
  const [newDeckFirstBack, setNewDeckFirstBack] = useState('');
  const [deckFormError, setDeckFormError] = useState('');

  const [showAddCardForm, setShowAddCardForm] = useState(false);
  const [addCardFront, setAddCardFront] = useState('');
  const [addCardBack, setAddCardBack] = useState('');

  // Quiz session state
  const [activeQuizId, setActiveQuizId] = useState<string | null>(initialQuizId ?? null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  useEffect(() => {
    if (initialDeckId) {
      setSubTab('flashcards');
      setActiveDeckId(initialDeckId);
      setCardFilter(initialCardFilter);
      setCardIndex(0);
      setIsFlipped(false);
      onClearInitialTarget?.();
    } else if (initialQuizId) {
      setSubTab('quizzes');
      setActiveQuizId(initialQuizId);
      setQuestionIndex(0);
      setSelectedOption(null);
      setCorrectCount(0);
      setQuizFinished(false);
      onClearInitialTarget?.();
    }
  }, [initialDeckId, initialQuizId, initialCardFilter]);

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const filteredDecks = decks.filter(
    (d) => subjectFilter === 'all' || d.subjectId === subjectFilter
  );
  const filteredQuizzes = quizzes.filter(
    (q) => subjectFilter === 'all' || q.subjectId === subjectFilter
  );

  const activeDeck = decks.find((d) => d.id === activeDeckId) ?? null;
  const visibleCards = activeDeck
    ? getVisibleFlashcards(activeDeck.cards, cardFilter)
    : [];
  const safeCardIndex =
    visibleCards.length > 0 ? Math.min(cardIndex, visibleCards.length - 1) : 0;
  const currentCard = visibleCards[safeCardIndex] ?? null;

  const activeQuiz = quizzes.find((q) => q.id === activeQuizId) ?? null;
  const currentQuestion = activeQuiz?.questions[questionIndex] ?? null;

  function handleMarkCard(status: CardMastery) {
    if (!activeDeck || !currentCard) return;
    onUpdateCardStatus(activeDeck.id, currentCard.id, status);
    setIsFlipped(false);
    if (cardFilter === 'needs-review' && status === 'mastered') {
      // Next card automatically shifts into safeCardIndex
      setCardIndex((prev) => Math.max(0, Math.min(prev, visibleCards.length - 2)));
    } else if (safeCardIndex + 1 < visibleCards.length) {
      setCardIndex(safeCardIndex + 1);
    } else {
      setCardIndex(0);
    }
  }

  function handleCreateDeckSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newDeckTitle.trim() || !newDeckTopic.trim()) {
      setDeckFormError('Please provide both a deck title and topic.');
      return;
    }
    if (!newDeckFirstFront.trim() || !newDeckFirstBack.trim()) {
      setDeckFormError('Add at least one starter flashcard front and back.');
      return;
    }
    const createdId = onCreateDeck({
      subjectId: newDeckSubject,
      topic: newDeckTopic.trim(),
      title: newDeckTitle.trim(),
      cards: [
        {
          id: `fc-${Date.now()}`,
          front: newDeckFirstFront.trim(),
          back: newDeckFirstBack.trim(),
          status: 'unseen',
        },
      ],
    });
    setShowNewDeckForm(false);
    setNewDeckTitle('');
    setNewDeckTopic('');
    setNewDeckFirstFront('');
    setNewDeckFirstBack('');
    setDeckFormError('');
    setActiveDeckId(createdId);
    setCardIndex(0);
    setIsFlipped(false);
  }

  function handleAddCardSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDeck || !addCardFront.trim() || !addCardBack.trim()) return;
    onAddCardToDeck(activeDeck.id, addCardFront.trim(), addCardBack.trim());
    setAddCardFront('');
    setAddCardBack('');
    setShowAddCardForm(false);
  }

  function handleSelectQuizOption(optionIdx: number) {
    if (!currentQuestion || selectedOption !== null) return;
    setSelectedOption(optionIdx);
    if (optionIdx === currentQuestion.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  }

  function handleNextQuizQuestion() {
    if (!activeQuiz) return;
    if (questionIndex + 1 < activeQuiz.questions.length) {
      setQuestionIndex((i) => i + 1);
      setSelectedOption(null);
    } else {
      const total = activeQuiz.questions.length;
      const pct = Math.round((correctCount / total) * 100);
      onRecordQuizResult({
        quizId: activeQuiz.id,
        subjectId: activeQuiz.subjectId,
        topic: activeQuiz.topic,
        score: pct,
        correctCount,
        totalCount: total,
      });
      setQuizFinished(true);
    }
  }

  function restartQuiz() {
    setQuestionIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setQuizFinished(false);
  }

  // Active Flashcard Study Session
  if (subTab === 'flashcards' && activeDeck) {
    const subj = subjectMap.get(activeDeck.subjectId);
    const tokens = getSubjectTokens(activeDeck.subjectId);
    const masteredCount = activeDeck.cards.filter((c) => c.status === 'mastered').length;

    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveDeckId(null);
              setShowAddCardForm(false);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All Decks
          </button>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setCardFilter('all');
                  setCardIndex(0);
                  setIsFlipped(false);
                }}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                  cardFilter === 'all'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                All ({activeDeck.cards.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setCardFilter('needs-review');
                  setCardIndex(0);
                  setIsFlipped(false);
                }}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                  cardFilter === 'needs-review'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Needs Review ({activeDeck.cards.length - masteredCount})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAddCardForm((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Card
            </button>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className={tokens.text}>{subj?.name}</span> · {activeDeck.topic} ·{' '}
            <span className="font-mono-tabular">
              {masteredCount}/{activeDeck.cards.length} mastered
            </span>
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
            {activeDeck.title}
          </h1>
        </div>

        {showAddCardForm && (
          <form
            onSubmit={handleAddCardSubmit}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Add Flashcard to Deck
            </h2>
            <div>
              <label htmlFor="add-card-front" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Front (Question / Term)
              </label>
              <input
                id="add-card-front"
                type="text"
                value={addCardFront}
                onChange={(e) => setAddCardFront(e.target.value)}
                placeholder="e.g. What is the function of ATP synthase?"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="add-card-back" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Back (Answer / Explanation)
              </label>
              <textarea
                id="add-card-back"
                rows={3}
                value={addCardBack}
                onChange={(e) => setAddCardBack(e.target.value)}
                placeholder="Produces ATP using the proton gradient across the inner mitochondrial membrane."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddCardForm(false)}
                className="min-h-[44px] px-4 text-sm font-medium text-slate-600 dark:text-slate-400"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Save Card
              </button>
            </div>
          </form>
        )}

        {currentCard ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="font-mono-tabular">
                Card {safeCardIndex + 1} of {visibleCards.length}
              </span>
              <span>
                Status:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {currentCard.status === 'mastered'
                    ? 'Mastered'
                    : currentCard.status === 'needs-review'
                    ? 'Needs Review'
                    : 'Not Reviewed'}
                </strong>
              </span>
            </div>

            {/* 3D Flip Card */}
            <div className="perspective-1000">
              <button
                type="button"
                onClick={() => setIsFlipped((f) => !f)}
                aria-label={isFlipped ? 'Flip flashcard to question front' : 'Flip flashcard to reveal answer'}
                data-testid="flashcard-flip-button"
                className="relative w-full min-h-[260px] sm:min-h-[300px] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-3xl"
              >
                <div
                  className={`flashcard-inner preserve-3d relative w-full min-h-[260px] sm:min-h-[300px] transition-transform duration-300 ease-out ${
                    isFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
                    <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      Prompt
                    </span>
                    <p className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-50 leading-snug text-center my-auto px-2">
                      {currentCard.front}
                    </p>
                    <span className="text-xs text-slate-400 dark:text-slate-500 text-center">
                      Tap card to flip for answer
                    </span>
                  </div>

                  {/* Back */}
                  <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Answer
                    </span>
                    <p className="text-lg sm:text-xl font-medium text-slate-900 dark:text-slate-100 leading-relaxed text-center my-auto px-2">
                      {currentCard.back}
                    </p>
                    <span className="text-xs text-slate-500 dark:text-slate-400 text-center">
                      Tap card to return to prompt
                    </span>
                  </div>
                </div>
              </button>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleMarkCard('needs-review')}
                className="min-h-[52px] rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
              >
                Needs Review
              </button>
              <button
                type="button"
                onClick={() => handleMarkCard('mastered')}
                className="min-h-[52px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 px-4 py-3 text-sm font-semibold text-white dark:text-slate-950 transition-colors"
              >
                Mastered
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              All cards in this filter are mastered!
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Switch back to &ldquo;All&rdquo; to review the complete deck again.
            </p>
            <button
              type="button"
              onClick={() => {
                setCardFilter('all');
                setCardIndex(0);
              }}
              className="mt-4 min-h-[44px] rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Show All Cards
            </button>
          </div>
        )}
      </div>
    );
  }

  // Active Quiz Runner
  if (subTab === 'quizzes' && activeQuiz) {
    const subj = subjectMap.get(activeQuiz.subjectId);
    const tokens = getSubjectTokens(activeQuiz.subjectId);

    if (quizFinished) {
      const total = activeQuiz.questions.length;
      const pct = Math.round((correctCount / total) * 100);
      return (
        <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 text-center space-y-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className={tokens.text}>{subj?.name}</span> · {activeQuiz.topic}
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            Quiz Complete
          </h1>
          <div className="py-2">
            <span
              className="font-mono-tabular text-5xl font-bold text-blue-600 dark:text-blue-400"
              data-testid="quiz-final-score"
            >
              {pct}%
            </span>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              You answered{' '}
              <span className="font-mono-tabular font-semibold">
                {correctCount} of {total}
              </span>{' '}
              questions correctly. Score saved to your Progress Tracker.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={restartQuiz}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Retake Quiz
            </button>
            <button
              type="button"
              onClick={() => setActiveQuizId(null)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950"
            >
              Back to Quizzes
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveQuizId(null)}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All Quizzes
          </button>
          <span className="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-slate-400">
            Question {questionIndex + 1} of {activeQuiz.questions.length}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-200"
            style={{
              width: `${Math.round(
                ((questionIndex + (selectedOption !== null ? 1 : 0)) /
                  activeQuiz.questions.length) *
                  100
              )}%`,
            }}
          />
        </div>

        {currentQuestion && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className={tokens.text}>{subj?.name}</span> · {activeQuiz.topic}
              </p>
              <h1 className="mt-2 text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50 leading-snug">
                {currentQuestion.question}
              </h1>
            </div>

            <div className="space-y-2.5">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQuestion.correctIndex;
                const revealed = selectedOption !== null;

                let optionClasses =
                  'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800';
                if (revealed && isCorrect) {
                  optionClasses =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100';
                } else if (revealed && isSelected && !isCorrect) {
                  optionClasses =
                    'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-950 dark:text-red-100';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={revealed}
                    onClick={() => handleSelectQuizOption(idx)}
                    className={`w-full min-h-[52px] flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${optionClasses}`}
                  >
                    <span>{option}</span>
                    {revealed && isCorrect && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    )}
                    {revealed && isSelected && !isCorrect && (
                      <XCircle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div
                role="status"
                className={`rounded-xl border p-4 text-sm ${
                  selectedOption === currentQuestion.correctIndex
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                    : 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-950 dark:text-amber-100'
                }`}
              >
                <p className="font-semibold">
                  {selectedOption === currentQuestion.correctIndex
                    ? 'Correct!'
                    : `Not quite — Answer: ${currentQuestion.options[currentQuestion.correctIndex]}`}
                </p>
                <p className="mt-1 leading-relaxed opacity-90">
                  {currentQuestion.explanation}
                </p>
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextQuizQuestion}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-100 px-5 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90 transition-opacity"
                  >
                    {questionIndex + 1 < activeQuiz.questions.length
                      ? 'Next Question'
                      : 'Finish & Save Score'}
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Revise Hub Overview (Decks & Quizzes Lists)
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Revise: Flashcards &amp; Quizzes
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Active recall decks and quick topic checks · Works offline anytime
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAiGenerate}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-4 py-2 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            AI Quick-Generate
          </button>
          {subTab === 'flashcards' && (
            <button
              type="button"
              onClick={() => setShowNewDeckForm((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Deck
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher + Subject Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Revision mode"
          className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'flashcards'}
            onClick={() => setSubTab('flashcards')}
            className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'flashcards'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Flashcards ({decks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'quizzes'}
            onClick={() => setSubTab('quizzes')}
            className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              subTab === 'quizzes'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Self-Quizzes ({quizzes.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold border transition-colors ${
              subjectFilter === 'all'
                ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500 dark:text-slate-950'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
            }`}
          >
            All
          </button>
          {subjects.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSubjectFilter(s.id)}
              className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold border transition-colors ${
                subjectFilter === s.id
                  ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500 dark:text-slate-950'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
              }`}
            >
              {s.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* New Deck Inline Form */}
      {showNewDeckForm && subTab === 'flashcards' && (
        <form
          onSubmit={handleCreateDeckSubmit}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Create Custom Flashcard Deck
            </h2>
            <button
              type="button"
              onClick={() => setShowNewDeckForm(false)}
              className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>
          {deckFormError && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {deckFormError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="new-deck-subj" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Subject
              </label>
              <select
                id="new-deck-subj"
                value={newDeckSubject}
                onChange={(e) => setNewDeckSubject(e.target.value as SubjectId)}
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
              <label htmlFor="new-deck-topic" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Topic
              </label>
              <input
                id="new-deck-topic"
                type="text"
                value={newDeckTopic}
                onChange={(e) => setNewDeckTopic(e.target.value)}
                placeholder="e.g. Trigonometry"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-deck-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Deck Title
              </label>
              <input
                id="new-deck-title"
                type="text"
                value={newDeckTitle}
                onChange={(e) => setNewDeckTitle(e.target.value)}
                placeholder="e.g. Exact Trig Values"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="new-deck-front" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                First Card Front
              </label>
              <input
                id="new-deck-front"
                type="text"
                value={newDeckFirstFront}
                onChange={(e) => setNewDeckFirstFront(e.target.value)}
                placeholder="Question or concept..."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-deck-back" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                First Card Back
              </label>
              <input
                id="new-deck-back"
                type="text"
                value={newDeckFirstBack}
                onChange={(e) => setNewDeckFirstBack(e.target.value)}
                placeholder="Answer or definition..."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Create &amp; Study Deck
            </button>
          </div>
        </form>
      )}

      {/* Decks Grid or Quizzes Grid */}
      {subTab === 'flashcards' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDecks.map((deck) => {
            const subj = subjectMap.get(deck.subjectId);
            const tokens = getSubjectTokens(deck.subjectId);
            const mastered = deck.cards.filter((c) => c.status === 'mastered').length;
            const pct = deck.cards.length > 0 ? Math.round((mastered / deck.cards.length) * 100) : 0;

            return (
              <div
                key={deck.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className={`font-semibold ${tokens.text}`}>{subj?.name}</span>
                    {' · '}
                    <span>{deck.topic}</span>
                  </p>
                  <h2 className="mt-1.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {deck.title}
                  </h2>
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular">
                        {mastered}/{deck.cards.length} mastered
                      </span>
                      <span className="font-mono-tabular">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${tokens.barBg}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveDeckId(deck.id);
                    setCardIndex(0);
                    setIsFlipped(false);
                  }}
                  className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-sm font-semibold text-white dark:text-slate-950 transition-colors"
                >
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  Study Deck
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredQuizzes.map((quiz) => {
            const subj = subjectMap.get(quiz.subjectId);
            const tokens = getSubjectTokens(quiz.subjectId);
            return (
              <div
                key={quiz.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className={`font-semibold ${tokens.text}`}>{subj?.name}</span>
                    {' · '}
                    <span>{quiz.topic}</span>
                  </p>
                  <h2 className="mt-1.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {quiz.title}
                  </h2>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {quiz.questions.length} multiple-choice questions · Instant explanations
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveQuizId(quiz.id);
                    setQuestionIndex(0);
                    setSelectedOption(null);
                    setCorrectCount(0);
                    setQuizFinished(false);
                  }}
                  className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 text-sm font-semibold text-white dark:text-slate-950 transition-colors"
                >
                  Start Quiz
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
