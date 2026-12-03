import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCheck,
  FolderOpen,
  HardDrive,
  RefreshCw,
  RotateCcw,
  Save,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import type { AppDataState } from '../types/study';
import { summarizeAppState, type BackupSummary } from '../utils/backupLogic';

export interface PendingImportPreview {
  sourceName: string;
  incomingState: AppDataState;
  summary: BackupSummary;
  linkHandleAfterImport?: boolean;
}

interface DataBackupsModalProps {
  open: boolean;
  state: AppDataState;
  directFileSupported: boolean;
  linkedFileName: string | null;
  permissionActive: boolean;
  autoSyncEnabled: boolean;
  lastSavedAt: string | null;
  fileStatusMessage: string;
  fileErrorMessage: string;
  pendingImport: PendingImportPreview | null;
  onClose: () => void;
  onCreateSaveFile: () => void;
  onLinkExistingFile: () => void;
  onReconnectAndSave: () => void;
  onSaveNow: () => void;
  onToggleAutoSync: () => void;
  onUnlinkFile: () => void;
  onExportBackup: () => void;
  onSelectImportFile: (file: File) => void;
  onConfirmImport: (mode: 'merge' | 'replace') => void;
  onCancelPendingImport: () => void;
  onResetSampleData: () => void;
}

export function DataBackupsModal({
  open,
  state,
  directFileSupported,
  linkedFileName,
  permissionActive,
  autoSyncEnabled,
  lastSavedAt,
  fileStatusMessage,
  fileErrorMessage,
  pendingImport,
  onClose,
  onCreateSaveFile,
  onLinkExistingFile,
  onReconnectAndSave,
  onSaveNow,
  onToggleAutoSync,
  onUnlinkFile,
  onExportBackup,
  onSelectImportFile,
  onConfirmImport,
  onCancelPendingImport,
  onResetSampleData,
}: DataBackupsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const currentSummary = summarizeAppState(state);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-backups-title"
    >
      <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <HardDrive className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h2
                id="data-backups-title"
                className="text-lg font-bold text-slate-900 dark:text-slate-50"
              >
                Data &amp; Backups
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Your workspace auto-saves in this browser. Link a local file or export portable backups anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Data and Backups dialog"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Status / Error Alerts */}
        {fileStatusMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{fileStatusMessage}</span>
          </div>
        )}

        {fileErrorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200"
          >
            {fileErrorMessage}
          </div>
        )}

        {/* Pending Import Preview (Replace vs Merge Confirmation) */}
        {pendingImport ? (
          <section
            aria-label="Confirm backup import"
            className="rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/35 p-5 space-y-4"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                Import Preview
              </p>
              <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-50">
                {pendingImport.sourceName}
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 font-mono-tabular">
                {pendingImport.summary.notesCount} notes · {pendingImport.summary.decksCount} decks (
                {pendingImport.summary.cardsCount} cards) · {pendingImport.summary.quizzesCount} quizzes ·{' '}
                {pendingImport.summary.homeworkCount} tasks
              </p>
              {pendingImport.summary.exportedAt && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Saved {new Date(pendingImport.summary.exportedAt).toLocaleString()}
                </p>
              )}
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300">
              How should this file update your current Year 11 workspace?
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => onConfirmImport('merge')}
                className="min-h-[48px] flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 transition-colors"
              >
                Merge with Current Data
              </button>
              <button
                type="button"
                onClick={() => onConfirmImport('replace')}
                className="min-h-[48px] flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Replace Current Data
              </button>
              <button
                type="button"
                onClick={onCancelPendingImport}
                className="min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Section 1: Direct Local Save File Sync */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    Direct Local Save File
                  </h3>
                  <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Link a .json file on your computer so updates write straight to disk (Ctrl+S).
                  </p>
                </div>
                {linkedFileName && (
                  <span className="text-xs font-medium font-mono-tabular text-blue-700 dark:text-blue-400">
                    {permissionActive ? 'Connected' : 'Needs reconnect'}
                  </span>
                )}
              </div>

              {!directFileSupported ? (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Direct file linking is unavailable in this browser. Use Export &amp; Import Backup below to save and restore .json files cleanly on any device.
                </p>
              ) : linkedFileName ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 border border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileCheck className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {linkedFileName}
                      </span>
                    </div>
                    {lastSavedAt && (
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                        Saved {lastSavedAt}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {permissionActive ? (
                      <button
                        type="button"
                        onClick={onSaveNow}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-4 text-sm font-semibold text-white dark:text-slate-950 transition-colors"
                      >
                        <Save className="h-4 w-4" aria-hidden="true" />
                        Save Now
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onReconnectAndSave}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-4 text-sm font-semibold text-white dark:text-slate-950 transition-colors"
                      >
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                        Reconnect &amp; Save
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onToggleAutoSync}
                      aria-pressed={autoSyncEnabled}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs sm:text-sm font-medium transition-colors ${
                        autoSyncEnabled
                          ? 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Auto-sync: {autoSyncEnabled ? 'On' : 'Off'}
                    </button>

                    <button
                      type="button"
                      onClick={onUnlinkFile}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs sm:text-sm font-medium text-slate-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    >
                      <Unlink className="h-4 w-4" aria-hidden="true" />
                      Unlink
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={onCreateSaveFile}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 transition-colors"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Create Save File
                  </button>
                  <button
                    type="button"
                    onClick={onLinkExistingFile}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <FolderOpen className="h-4 w-4" aria-hidden="true" />
                    Open &amp; Link File
                  </button>
                </div>
              )}
            </section>

            {/* Section 2: Portable JSON Export & Import Backup */}
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Portable Backup (.json)
                </h3>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Works on all phones, tablets, and laptops. Transfer study data between devices anytime.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 transition-colors"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Export Backup
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  aria-label="Choose JSON backup file to import"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onSelectImportFile(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Import Backup
                </button>
              </div>
            </section>

            {/* Section 3: Local Workspace Summary */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono-tabular">
                Stored offline: {currentSummary.notesCount} notes · {currentSummary.decksCount} decks ·{' '}
                {currentSummary.quizzesCount} quizzes · {currentSummary.homeworkCount} tasks
              </span>

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetSampleData();
                      setConfirmReset(false);
                    }}
                    className="min-h-[36px] rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[36px] px-2 text-xs font-medium text-slate-500"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restore Sample Data
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
