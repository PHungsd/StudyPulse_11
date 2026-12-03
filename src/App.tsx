import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckSquare,
  Clock,
  HardDrive,
  Home,
  Layers,
  Moon,
  Sun,
} from 'lucide-react';
import { AiGenerateModal } from './components/AiGenerateModal';
import { DashboardView } from './components/DashboardView';
import {
  DataBackupsModal,
  type PendingImportPreview,
} from './components/DataBackupsModal';
import { HomeworkView } from './components/HomeworkView';
import { NotesView } from './components/NotesView';
import { ProgressView } from './components/ProgressView';
import { ReviseView } from './components/ReviseView';
import { TimerView } from './components/TimerView';
import { addDaysToDateString, getLocalDateString } from './data/seedData';
import type {
  ActiveTab,
  AppDataState,
  CardMastery,
  FlashcardDeck,
  HomeworkTask,
  QuizResult,
  QuizSet,
  StudyNote,
  SubjectId,
  TimerMode,
} from './types/study';
import { mergeAppStates, parseBackupPayload } from './utils/backupLogic';
import {
  clearRememberedHandle,
  type FileSystemFileHandleLike,
  isDirectFileApiSupported,
  loadRememberedHandle,
  pickExistingSaveFileHandle,
  pickNewSaveFileHandle,
  saveRememberedHandle,
  triggerJsonBackupDownload,
  verifyReadWritePermission,
  writeStateToHandle,
} from './utils/fileSystemSync';
import { loadAppState, resetAppStateToSeed, saveAppState } from './utils/storage';
import {
  formatTimerClock,
  getDueReminders,
  updateStreakOnActivity,
} from './utils/studyLogic';

const NAV_ITEMS: { id: ActiveTab; label: string; mobileLabel: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: Home },
  { id: 'notes', label: 'Notes', mobileLabel: 'Notes', icon: BookOpen },
  { id: 'revise', label: 'Revise', mobileLabel: 'Revise', icon: Layers },
  { id: 'homework', label: 'Homework', mobileLabel: 'Tasks', icon: CheckSquare },
  { id: 'progress', label: 'Progress', mobileLabel: 'Stats', icon: BarChart3 },
];

export default function App() {
  const [state, setState] = useState<AppDataState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  // Navigation deep-link triggers
  const [openCreateNote, setOpenCreateNote] = useState(false);
  const [openCreateTask, setOpenCreateTask] = useState(false);
  const [reviseInitialMode, setReviseInitialMode] = useState<'flashcards' | 'quizzes'>('flashcards');
  const [reviseTargetDeckId, setReviseTargetDeckId] = useState<string | null>(null);
  const [reviseTargetQuizId, setReviseTargetQuizId] = useState<string | null>(null);
  const [reviseCardFilter, setReviseCardFilter] = useState<'all' | 'needs-review'>('all');

  // AI Quick-Generate modal state
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiSeedText, setAiSeedText] = useState('');
  const [aiSeedSubject, setAiSeedSubject] = useState<SubjectId>('cs');
  const [aiSeedTopic, setAiSeedTopic] = useState('');

  // Focus timer state
  const [timerMode, setTimerMode] = useState<TimerMode>('study');
  const [studyMinutes, setStudyMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerLinkedValue, setTimerLinkedValue] = useState('subject:cs');
  const [timerNotice, setTimerNotice] = useState('');

  // Local Save File & Backups state
  const directFileSupported = useMemo(() => isDirectFileApiSupported(), []);
  const linkedHandleRef = useRef<FileSystemFileHandleLike | null>(null);
  const pendingHandleRef = useRef<FileSystemFileHandleLike | null>(null);
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [linkedFileName, setLinkedFileName] = useState<string | null>(null);
  const [permissionActive, setPermissionActive] = useState(false);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [fileStatusMessage, setFileStatusMessage] = useState('');
  const [fileErrorMessage, setFileErrorMessage] = useState('');
  const [pendingImport, setPendingImport] = useState<PendingImportPreview | null>(null);

  // Time tick for reminders
  const [nowClock, setNowClock] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowClock(new Date());
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  // Load remembered local save file handle from IndexedDB if available
  useEffect(() => {
    if (!directFileSupported) return;
    let cancelled = false;
    loadRememberedHandle().then(async (handle) => {
      if (cancelled || !handle) return;
      linkedHandleRef.current = handle;
      setLinkedFileName(handle.name);
      const granted = await verifyReadWritePermission(handle, false);
      if (!cancelled) {
        setPermissionActive(granted);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [directFileSupported]);

  // Persist to localStorage synchronously on every state update
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Auto-sync to linked local file when enabled and permission is active
  useEffect(() => {
    if (!autoSyncEnabled || !permissionActive || !linkedHandleRef.current) return;
    const handle = linkedHandleRef.current;
    const timer = window.setTimeout(() => {
      writeStateToHandle(handle, state)
        .then(() => {
          setLastSavedAt(
            new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          );
        })
        .catch(() => {
          setPermissionActive(false);
        });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [state, autoSyncEnabled, permissionActive]);

  // Apply dark mode class cleanly on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, [state.theme]);

  // Focus timer countdown
  const totalDurationSeconds =
    timerMode === 'study'
      ? studyMinutes * 60
      : timerMode === 'short-break'
      ? 5 * 60
      : 15 * 60;

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          const today = getLocalDateString();
          const yesterday = addDaysToDateString(new Date(), -1);
          if (timerMode === 'study') {
            setState((s) => ({
              ...s,
              streak: updateStreakOnActivity(s.streak, today, yesterday, studyMinutes),
            }));
            setTimerNotice(`Focus session complete! ${studyMinutes} minutes added to your study log.`);
          } else {
            setTimerNotice('Break complete — ready for your next focus block.');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerMode, studyMinutes]);

  const todayStr = getLocalDateString(nowClock);
  const yesterdayStr = addDaysToDateString(nowClock, -1);
  const currentHHMM = `${String(nowClock.getHours()).padStart(2, '0')}:${String(
    nowClock.getMinutes()
  ).padStart(2, '0')}`;

  const dueReminders = useMemo(
    () => getDueReminders(state.homework, todayStr, currentHHMM),
    [state.homework, todayStr, currentHHMM]
  );

  const timerLabel = useMemo(() => {
    if (timerLinkedValue.startsWith('task:')) {
      const id = timerLinkedValue.slice(5);
      const found = state.homework.find((t) => t.id === id);
      if (found) return found.title;
    }
    if (timerLinkedValue.startsWith('subject:')) {
      const id = timerLinkedValue.slice(8) as SubjectId;
      const subj = state.subjects.find((s) => s.id === id);
      if (subj) return subj.name;
    }
    return 'General Study';
  }, [timerLinkedValue, state.homework, state.subjects]);

  function toggleTheme() {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }

  function formatCurrentSaveTime(): string {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function openDataBackupsModal() {
    setFileErrorMessage('');
    setFileStatusMessage('');
    setDataModalOpen(true);
  }

  const handleSaveNow = useCallback(async () => {
    const handle = linkedHandleRef.current;
    if (!handle) {
      setDataModalOpen(true);
      return;
    }
    setFileErrorMessage('');
    try {
      const granted = await verifyReadWritePermission(handle, true);
      if (!granted) {
        setPermissionActive(false);
        setFileErrorMessage('Write permission was not granted. Export a backup below if needed.');
        return;
      }
      await writeStateToHandle(handle, state);
      setPermissionActive(true);
      const timeLabel = formatCurrentSaveTime();
      setLastSavedAt(timeLabel);
      setFileStatusMessage(`Saved to ${handle.name} at ${timeLabel}.`);
    } catch {
      setPermissionActive(false);
      setFileErrorMessage('Could not write to the linked file. Try Reconnect & Save or Export Backup.');
    }
  }, [state]);

  // Ctrl+S / Cmd+S shortcut to save to linked file or open Data & Backups
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (linkedHandleRef.current && permissionActive) {
          void handleSaveNow();
        } else {
          setFileErrorMessage('');
          setFileStatusMessage('');
          setDataModalOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSaveNow, permissionActive]);

  async function handleCreateSaveFile() {
    setFileErrorMessage('');
    setFileStatusMessage('');
    const picked = await pickNewSaveFileHandle();
    if (picked.status === 'cancelled') return;
    if (picked.status === 'blocked') {
      setFileErrorMessage(picked.message);
      return;
    }
    try {
      await writeStateToHandle(picked.handle, state);
      await saveRememberedHandle(picked.handle);
      linkedHandleRef.current = picked.handle;
      setLinkedFileName(picked.handle.name);
      setPermissionActive(true);
      const timeLabel = formatCurrentSaveTime();
      setLastSavedAt(timeLabel);
      setFileStatusMessage(`Linked and saved to ${picked.handle.name}.`);
    } catch {
      setFileErrorMessage('Could not write to that file location. Try Export Backup below.');
    }
  }

  async function handleLinkExistingFile() {
    setFileErrorMessage('');
    setFileStatusMessage('');
    const picked = await pickExistingSaveFileHandle();
    if (picked.status === 'cancelled') return;
    if (picked.status === 'blocked') {
      setFileErrorMessage(picked.message);
      return;
    }
    try {
      const file = await picked.handle.getFile();
      const rawText = await file.text();
      if (!rawText.trim()) {
        const granted = await verifyReadWritePermission(picked.handle, true);
        if (!granted) {
          setFileErrorMessage('Write permission was declined for this file.');
          return;
        }
        await writeStateToHandle(picked.handle, state);
        await saveRememberedHandle(picked.handle);
        linkedHandleRef.current = picked.handle;
        setLinkedFileName(picked.handle.name);
        setPermissionActive(true);
        setLastSavedAt(formatCurrentSaveTime());
        setFileStatusMessage(`Linked empty file ${picked.handle.name} and saved your workspace.`);
        return;
      }

      const parsed = parseBackupPayload(rawText);
      if (!parsed.ok) {
        setFileErrorMessage(parsed.error);
        return;
      }

      pendingHandleRef.current = picked.handle;
      setPendingImport({
        sourceName: picked.handle.name,
        incomingState: parsed.state,
        summary: parsed.summary,
        linkHandleAfterImport: true,
      });
    } catch {
      setFileErrorMessage('Could not read the selected file.');
    }
  }

  async function handleReconnectAndSave() {
    await handleSaveNow();
  }

  async function handleUnlinkFile() {
    await clearRememberedHandle();
    linkedHandleRef.current = null;
    setLinkedFileName(null);
    setPermissionActive(false);
    setLastSavedAt(null);
    setFileErrorMessage('');
    setFileStatusMessage('Unlinked local save file. Browser auto-save stays active.');
  }

  function handleExportBackup() {
    setFileErrorMessage('');
    const filename = triggerJsonBackupDownload(state);
    setFileStatusMessage(`Downloaded ${filename}`);
  }

  async function handleSelectImportFile(file: File) {
    setFileErrorMessage('');
    setFileStatusMessage('');
    try {
      const text = await file.text();
      const parsed = parseBackupPayload(text);
      if (!parsed.ok) {
        setFileErrorMessage(parsed.error);
        return;
      }
      pendingHandleRef.current = null;
      setPendingImport({
        sourceName: file.name,
        incomingState: parsed.state,
        summary: parsed.summary,
        linkHandleAfterImport: false,
      });
    } catch {
      setFileErrorMessage('Could not read the chosen backup file.');
    }
  }

  async function handleConfirmImport(mode: 'merge' | 'replace') {
    if (!pendingImport) return;
    const nextState: AppDataState =
      mode === 'merge'
        ? mergeAppStates(state, pendingImport.incomingState)
        : pendingImport.incomingState;

    setState(nextState);

    const handleToLink =
      pendingImport.linkHandleAfterImport ? pendingHandleRef.current : null;
    const sourceName = pendingImport.sourceName;

    pendingHandleRef.current = null;
    setPendingImport(null);
    setFileErrorMessage('');

    if (handleToLink) {
      const granted = await verifyReadWritePermission(handleToLink, true);
      await saveRememberedHandle(handleToLink);
      linkedHandleRef.current = handleToLink;
      setLinkedFileName(handleToLink.name);
      setPermissionActive(granted);
      if (granted && mode === 'merge') {
        try {
          await writeStateToHandle(handleToLink, nextState);
          setLastSavedAt(formatCurrentSaveTime());
        } catch {
          setPermissionActive(false);
        }
      }
    }

    setFileStatusMessage(
      mode === 'merge'
        ? `Merged data from ${sourceName} into your workspace.`
        : `Replaced workspace with data from ${sourceName}.`
    );
  }

  function handleCancelPendingImport() {
    pendingHandleRef.current = null;
    setPendingImport(null);
  }

  function handleSaveNote(
    payload: Omit<StudyNote, 'id' | 'updatedAt'>,
    existingId?: string
  ): StudyNote {
    const nowIso = new Date().toISOString();
    if (existingId) {
      const updated: StudyNote = { ...payload, id: existingId, updatedAt: nowIso };
      setState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === existingId ? updated : n)),
      }));
      return updated;
    }
    const created: StudyNote = {
      ...payload,
      id: `note-${Date.now()}`,
      updatedAt: nowIso,
    };
    setState((prev) => ({
      ...prev,
      notes: [created, ...prev.notes],
    }));
    return created;
  }

  function handleDeleteNote(noteId: string) {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== noteId),
    }));
  }

  function handleUpdateCardStatus(deckId: string, cardId: string, status: CardMastery) {
    setState((prev) => ({
      ...prev,
      streak: updateStreakOnActivity(prev.streak, todayStr, yesterdayStr, 0),
      decks: prev.decks.map((d) =>
        d.id === deckId
          ? {
              ...d,
              updatedAt: new Date().toISOString(),
              cards: d.cards.map((c) => (c.id === cardId ? { ...c, status } : c)),
            }
          : d
      ),
    }));
  }

  function handleAddCardToDeck(deckId: string, front: string, back: string) {
    setState((prev) => ({
      ...prev,
      decks: prev.decks.map((d) =>
        d.id === deckId
          ? {
              ...d,
              updatedAt: new Date().toISOString(),
              cards: [
                ...d.cards,
                { id: `fc-${Date.now()}`, front, back, status: 'unseen' },
              ],
            }
          : d
      ),
    }));
  }

  function handleCreateDeck(deck: Omit<FlashcardDeck, 'id' | 'updatedAt'>): string {
    const id = `deck-${Date.now()}`;
    const created: FlashcardDeck = {
      ...deck,
      id,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      decks: [created, ...prev.decks],
    }));
    return id;
  }

  function handleSaveAiDeck(deck: Omit<FlashcardDeck, 'id' | 'updatedAt'>) {
    const id = handleCreateDeck(deck);
    setReviseInitialMode('flashcards');
    setReviseTargetDeckId(id);
    setActiveTab('revise');
  }

  function handleSaveAiQuiz(quiz: Omit<QuizSet, 'id'>) {
    const id = `quiz-${Date.now()}`;
    const created: QuizSet = { ...quiz, id };
    setState((prev) => ({
      ...prev,
      quizzes: [created, ...prev.quizzes],
    }));
    setReviseInitialMode('quizzes');
    setReviseTargetQuizId(id);
    setActiveTab('revise');
  }

  function handleRecordQuizResult(result: Omit<QuizResult, 'id' | 'completedAt'>) {
    const entry: QuizResult = {
      ...result,
      id: `res-${Date.now()}`,
      completedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      quizResults: [entry, ...prev.quizResults],
      streak: updateStreakOnActivity(prev.streak, todayStr, yesterdayStr, 0),
    }));
  }

  function handleAddHomework(task: Omit<HomeworkTask, 'id' | 'completed' | 'createdAt'>) {
    const created: HomeworkTask = {
      ...task,
      id: `hw-${Date.now()}`,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      homework: [created, ...prev.homework],
    }));
  }

  function handleToggleHomework(taskId: string) {
    setState((prev) => ({
      ...prev,
      homework: prev.homework.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    }));
  }

  function handleDeleteHomework(taskId: string) {
    setState((prev) => ({
      ...prev,
      homework: prev.homework.filter((t) => t.id !== taskId),
    }));
  }

  function handleDismissReminder(taskId: string) {
    setState((prev) => ({
      ...prev,
      homework: prev.homework.map((t) =>
        t.id === taskId ? { ...t, dismissedReminderDate: todayStr } : t
      ),
    }));
  }

  function handleStartFocusForTask(task: HomeworkTask) {
    setTimerLinkedValue(`task:${task.id}`);
    setTimerMode('study');
    setSecondsLeft(studyMinutes * 60);
    setTimerRunning(true);
    setTimerNotice('');
    setActiveTab('timer');
  }

  function handleChangeTimerMode(mode: TimerMode) {
    setTimerRunning(false);
    setTimerNotice('');
    setTimerMode(mode);
    if (mode === 'study') setSecondsLeft(studyMinutes * 60);
    else if (mode === 'short-break') setSecondsLeft(5 * 60);
    else setSecondsLeft(15 * 60);
  }

  function handleChangeStudyMinutes(mins: number) {
    setStudyMinutes(mins);
    if (timerMode === 'study') {
      setTimerRunning(false);
      setSecondsLeft(mins * 60);
    }
  }

  function handleResetTimer() {
    setTimerRunning(false);
    setTimerNotice('');
    setSecondsLeft(totalDurationSeconds);
  }

  function handleCompleteEarly() {
    const elapsedMinutes = Math.max(
      1,
      Math.round((totalDurationSeconds - secondsLeft) / 60)
    );
    setTimerRunning(false);
    setSecondsLeft(totalDurationSeconds);
    setState((prev) => ({
      ...prev,
      streak: updateStreakOnActivity(prev.streak, todayStr, yesterdayStr, elapsedMinutes),
    }));
    setTimerNotice(`Logged ${elapsedMinutes} focus minute${elapsedMinutes === 1 ? '' : 's'}.`);
  }

  function handleQuickStartTopic(subjectId: string, topic: string) {
    const matchingQuiz =
      state.quizzes.find(
        (q) =>
          q.subjectId === subjectId &&
          q.topic.toLowerCase() === topic.toLowerCase()
      ) ?? state.quizzes.find((q) => q.subjectId === subjectId);

    if (matchingQuiz) {
      setReviseInitialMode('quizzes');
      setReviseTargetQuizId(matchingQuiz.id);
      setActiveTab('revise');
      return;
    }

    const matchingDeck =
      state.decks.find(
        (d) =>
          d.subjectId === subjectId &&
          d.topic.toLowerCase() === topic.toLowerCase()
      ) ?? state.decks.find((d) => d.subjectId === subjectId);

    if (matchingDeck) {
      setReviseInitialMode('flashcards');
      setReviseTargetDeckId(matchingDeck.id);
      setActiveTab('revise');
      return;
    }

    setActiveTab('revise');
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop / Laptop Sidebar Navigation (1024px+) */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-6 justify-between z-30">
        <div className="space-y-6">
          <div className="px-2">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="text-left font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap"
            >
              StudyPulse 11
            </button>
          </div>

          <nav aria-label="Main navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Data & Backups, Focus Timer & Theme Switcher */}
        <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={openDataBackupsModal}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-left text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
          >
            <span className="flex items-center gap-2 whitespace-nowrap">
              <HardDrive className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span>Data &amp; Backups</span>
            </span>
            {linkedFileName && (
              <span className="text-[11px] font-mono-tabular text-blue-600 dark:text-blue-400 shrink-0">
                {permissionActive ? 'Synced' : 'Linked'}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('timer')}
            className={`w-full min-h-[48px] flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
              activeTab === 'timer'
                ? 'border-blue-600 bg-blue-50 dark:border-blue-500 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60'
            }`}
          >
            <span className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap">
              <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              Focus Timer
            </span>
            <span className="font-mono-tabular text-sm font-semibold text-slate-900 dark:text-slate-100">
              {formatTimerClock(secondsLeft)}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-full min-h-[44px] flex items-center justify-between rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
          >
            <span>{state.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            {state.theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-slate-500" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {/* Mobile (<768px) & Tablet (768px-1023px) Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 h-14 md:h-16 flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3.5 md:px-4">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="font-display text-base md:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
        >
          StudyPulse 11
        </button>

        {/* Tablet Inline Navigation (768px-1023px) */}
        <nav aria-label="Tablet navigation" className="hidden md:flex items-center gap-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[40px] rounded-xl px-2 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={openDataBackupsModal}
            aria-label="Open Data and Backups"
            className="min-h-[44px] min-w-[44px] md:px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <HardDrive className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline text-xs font-semibold">Backups</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('timer')}
            aria-label="Open Focus Timer"
            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold font-mono-tabular transition-colors whitespace-nowrap shrink-0 ${
              timerRunning || activeTab === 'timer'
                ? 'bg-blue-600 text-white dark:bg-blue-500 dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatTimerClock(secondsLeft)}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {state.theme === 'dark' ? (
              <Sun className="h-5 w-5 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-60 pb-24 md:pb-10 lg:pb-12">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 md:py-7 lg:px-8">
          {timerNotice && (
            <div
              role="status"
              className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200"
            >
              <span>{timerNotice}</span>
              <button
                type="button"
                onClick={() => setTimerNotice('')}
                className="text-xs font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              todayStr={todayStr}
              dueReminders={dueReminders}
              onDismissReminder={handleDismissReminder}
              onNavigate={setActiveTab}
              onQuickReviewDeck={(deckId) => {
                setReviseInitialMode('flashcards');
                setReviseCardFilter('needs-review');
                setReviseTargetDeckId(deckId ?? state.decks[0]?.id ?? null);
                setActiveTab('revise');
              }}
              onQuickStartQuiz={handleQuickStartTopic}
              onToggleHomework={handleToggleHomework}
              onOpenNewNote={() => {
                setOpenCreateNote(true);
                setActiveTab('notes');
              }}
              onOpenNewTask={() => {
                setOpenCreateTask(true);
                setActiveTab('homework');
              }}
              timerSeconds={secondsLeft}
              timerRunning={timerRunning}
              timerMode={timerMode}
              timerLabel={timerLabel}
              onToggleTimer={() => {
                setTimerNotice('');
                setTimerRunning((r) => !r);
              }}
            />
          )}

          {activeTab === 'notes' && (
            <NotesView
              subjects={state.subjects}
              notes={state.notes}
              initialCreateOpen={openCreateNote}
              onClearInitialCreate={() => setOpenCreateNote(false)}
              onSaveNote={handleSaveNote}
              onDeleteNote={handleDeleteNote}
              onGenerateFromNote={(note) => {
                setAiSeedText(`${note.title}\n\n${note.content}`);
                setAiSeedSubject(note.subjectId);
                setAiSeedTopic(note.topic);
                setAiModalOpen(true);
              }}
            />
          )}

          {activeTab === 'revise' && (
            <ReviseView
              subjects={state.subjects}
              decks={state.decks}
              quizzes={state.quizzes}
              initialMode={reviseInitialMode}
              initialDeckId={reviseTargetDeckId}
              initialQuizId={reviseTargetQuizId}
              initialCardFilter={reviseCardFilter}
              onClearInitialTarget={() => {
                setReviseTargetDeckId(null);
                setReviseTargetQuizId(null);
                setReviseCardFilter('all');
              }}
              onUpdateCardStatus={handleUpdateCardStatus}
              onAddCardToDeck={handleAddCardToDeck}
              onCreateDeck={handleCreateDeck}
              onRecordQuizResult={handleRecordQuizResult}
              onOpenAiGenerate={() => {
                setAiSeedText('');
                setAiSeedTopic('');
                setAiModalOpen(true);
              }}
            />
          )}

          {activeTab === 'homework' && (
            <HomeworkView
              subjects={state.subjects}
              tasks={state.homework}
              todayStr={todayStr}
              dueReminders={dueReminders}
              initialAddOpen={openCreateTask}
              onClearInitialAdd={() => setOpenCreateTask(false)}
              onAddTask={handleAddHomework}
              onToggleTask={handleToggleHomework}
              onDeleteTask={handleDeleteHomework}
              onDismissReminder={handleDismissReminder}
              onStartFocusForTask={handleStartFocusForTask}
            />
          )}

          {activeTab === 'timer' && (
            <TimerView
              subjects={state.subjects}
              homework={state.homework}
              mode={timerMode}
              secondsLeft={secondsLeft}
              totalDurationSeconds={totalDurationSeconds}
              isRunning={timerRunning}
              studyMinutes={studyMinutes}
              linkedValue={timerLinkedValue}
              totalFocusMinutes={state.streak.totalFocusMinutes}
              onChangeMode={handleChangeTimerMode}
              onChangeStudyMinutes={handleChangeStudyMinutes}
              onToggleRun={() => {
                setTimerNotice('');
                setTimerRunning((r) => !r);
              }}
              onReset={handleResetTimer}
              onChangeLinkedValue={setTimerLinkedValue}
              onCompleteEarly={handleCompleteEarly}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressView
              state={state}
              onPracticeTopic={handleQuickStartTopic}
              onResetSampleData={() => setState(resetAppStateToSeed())}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Thumb Navigation Bar (64px) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 grid grid-cols-5 items-center border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive
                  ? 'text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] leading-none">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* AI Quick-Generate Modal */}
      <AiGenerateModal
        open={aiModalOpen}
        subjects={state.subjects}
        initialNoteText={aiSeedText}
        initialSubjectId={aiSeedSubject}
        initialTopic={aiSeedTopic}
        onClose={() => setAiModalOpen(false)}
        onSaveDeck={handleSaveAiDeck}
        onSaveQuiz={handleSaveAiQuiz}
      />

      {/* Data & Backups Modal */}
      <DataBackupsModal
        open={dataModalOpen}
        state={state}
        directFileSupported={directFileSupported}
        linkedFileName={linkedFileName}
        permissionActive={permissionActive}
        autoSyncEnabled={autoSyncEnabled}
        lastSavedAt={lastSavedAt}
        fileStatusMessage={fileStatusMessage}
        fileErrorMessage={fileErrorMessage}
        pendingImport={pendingImport}
        onClose={() => setDataModalOpen(false)}
        onCreateSaveFile={() => {
          void handleCreateSaveFile();
        }}
        onLinkExistingFile={() => {
          void handleLinkExistingFile();
        }}
        onReconnectAndSave={() => {
          void handleReconnectAndSave();
        }}
        onSaveNow={() => {
          void handleSaveNow();
        }}
        onToggleAutoSync={() => setAutoSyncEnabled((v) => !v)}
        onUnlinkFile={() => {
          void handleUnlinkFile();
        }}
        onExportBackup={handleExportBackup}
        onSelectImportFile={(file) => {
          void handleSelectImportFile(file);
        }}
        onConfirmImport={(mode) => {
          void handleConfirmImport(mode);
        }}
        onCancelPendingImport={handleCancelPendingImport}
        onResetSampleData={() => {
          setState(resetAppStateToSeed());
          setFileErrorMessage('');
          setFileStatusMessage('Restored default Year 11 sample data.');
        }}
      />
    </div>
  );
}
