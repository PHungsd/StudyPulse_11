import type { AppDataState } from '../types/study';
import { buildBackupFilename, createBackupEnvelope } from './backupLogic';

export interface FileSystemFileHandleLike {
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<{
    write: (data: string) => Promise<void>;
    close: () => Promise<void>;
  }>;
  queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
}

interface WindowWithFilePickers extends Window {
  showSaveFilePicker?: (options?: unknown) => Promise<FileSystemFileHandleLike>;
  showOpenFilePicker?: (options?: unknown) => Promise<FileSystemFileHandleLike[]>;
}

const IDB_NAME = 'studypulse11_fs_db';
const IDB_STORE = 'handles';
const IDB_KEY = 'linked_save_file';

export function isDirectFileApiSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as WindowWithFilePickers;
  return (
    typeof w.showSaveFilePicker === 'function' &&
    typeof w.showOpenFilePicker === 'function'
  );
}

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open handle store'));
  });
}

export async function saveRememberedHandle(
  handle: FileSystemFileHandleLike
): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IDB storage failures gracefully
  }
}

export async function loadRememberedHandle(): Promise<FileSystemFileHandleLike | null> {
  try {
    const db = await openHandleDb();
    const handle = await new Promise<FileSystemFileHandleLike | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as FileSystemFileHandleLike) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return handle;
  } catch {
    return null;
  }
}

export async function clearRememberedHandle(): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore cleanup errors
  }
}

export async function verifyReadWritePermission(
  handle: FileSystemFileHandleLike,
  requestIfNeeded: boolean
): Promise<boolean> {
  try {
    if (handle.queryPermission) {
      const status = await handle.queryPermission({ mode: 'readwrite' });
      if (status === 'granted') return true;
    }
    if (requestIfNeeded && handle.requestPermission) {
      const status = await handle.requestPermission({ mode: 'readwrite' });
      return status === 'granted';
    }
    return false;
  } catch {
    return false;
  }
}

export async function writeStateToHandle(
  handle: FileSystemFileHandleLike,
  state: AppDataState
): Promise<void> {
  const envelope = createBackupEnvelope(state);
  const writable = await handle.createWritable();
  await writable.write(JSON.stringify(envelope, null, 2));
  await writable.close();
}

export async function pickNewSaveFileHandle(): Promise<
  | { status: 'ok'; handle: FileSystemFileHandleLike }
  | { status: 'cancelled' }
  | { status: 'blocked'; message: string }
> {
  const w = window as WindowWithFilePickers;
  if (!w.showSaveFilePicker) {
    return {
      status: 'blocked',
      message: 'Direct file sync is not supported in this browser. Use Export Backup below.',
    };
  }
  try {
    const handle = await w.showSaveFilePicker({
      suggestedName: buildBackupFilename(),
      types: [
        {
          description: 'StudyPulse 11 Save File (JSON)',
          accept: { 'application/json': ['.json'] },
        },
      ],
    });
    return { status: 'ok', handle };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    return {
      status: 'blocked',
      message:
        'Direct file access is restricted in this browser window or preview frame. Use Export / Import Backup below instead.',
    };
  }
}

export async function pickExistingSaveFileHandle(): Promise<
  | { status: 'ok'; handle: FileSystemFileHandleLike }
  | { status: 'cancelled' }
  | { status: 'blocked'; message: string }
> {
  const w = window as WindowWithFilePickers;
  if (!w.showOpenFilePicker) {
    return {
      status: 'blocked',
      message: 'Direct file sync is not supported in this browser. Use Import Backup below.',
    };
  }
  try {
    const handles = await w.showOpenFilePicker({
      multiple: false,
      types: [
        {
          description: 'StudyPulse 11 Save File (JSON)',
          accept: { 'application/json': ['.json'] },
        },
      ],
    });
    if (!handles || handles.length === 0) return { status: 'cancelled' };
    return { status: 'ok', handle: handles[0] };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    return {
      status: 'blocked',
      message:
        'Direct file access is restricted in this browser window or preview frame. Use Import Backup below instead.',
    };
  }
}

export function triggerJsonBackupDownload(state: AppDataState): string {
  const filename = buildBackupFilename();
  const envelope = createBackupEnvelope(state);
  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
