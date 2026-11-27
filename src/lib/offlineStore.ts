import { CustomTagItem, McqAttempt, UserSettings } from '../types/fmge';
import { formatLocalDate } from './analytics';

const DB_NAME = 'pulseprep-fmge-db';
const DB_VERSION = 1;
const STORE_ATTEMPTS = 'attempts';
const STORE_TAGS = 'tags';
const STORE_META = 'meta';

export function getDefaultSettings(): UserSettings {
  const target = new Date();
  target.setDate(target.getDate() + 90);
  return {
    displayName: 'FMGE Aspirant',
    examSession: 'FMGE Dec 2026',
    targetExamDate: formatLocalDate(target),
    dailyMcqGoal: 150,
    reminderEnabled: false,
    reminderTime: '20:00',
    leaderboardOptIn: true,
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ATTEMPTS)) {
        db.createObjectStore(STORE_ATTEMPTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_TAGS)) {
        db.createObjectStore(STORE_TAGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadLocalState(): Promise<{
  attempts: McqAttempt[];
  tags: CustomTagItem[];
  settings: UserSettings;
}> {
  try {
    const db = await openDB();
    const tx = db.transaction([STORE_ATTEMPTS, STORE_TAGS, STORE_META], 'readonly');

    const attempts = await new Promise<McqAttempt[]>((resolve) => {
      const req = tx.objectStore(STORE_ATTEMPTS).getAll();
      req.onsuccess = () => resolve((req.result as McqAttempt[]) ?? []);
      req.onerror = () => resolve([]);
    });

    const tags = await new Promise<CustomTagItem[]>((resolve) => {
      const req = tx.objectStore(STORE_TAGS).getAll();
      req.onsuccess = () => resolve((req.result as CustomTagItem[]) ?? []);
      req.onerror = () => resolve([]);
    });

    const settingsRecord = await new Promise<{ key: string; value: UserSettings } | undefined>((resolve) => {
      const req = tx.objectStore(STORE_META).get('settings');
      req.onsuccess = () => resolve(req.result as { key: string; value: UserSettings } | undefined);
      req.onerror = () => resolve(undefined);
    });

    db.close();
    return {
      attempts: attempts.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
      tags: tags.sort((a, b) => a.name.localeCompare(b.name)),
      settings: settingsRecord?.value ?? getDefaultSettings(),
    };
  } catch {
    return {
      attempts: [],
      tags: [],
      settings: getDefaultSettings(),
    };
  }
}

export async function saveLocalAttempts(attempts: McqAttempt[]): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_ATTEMPTS, 'readwrite');
    const store = tx.objectStore(STORE_ATTEMPTS);
    store.clear();
    for (const item of attempts) {
      store.put(item);
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback silently if storage restricted
  }
}

export async function saveLocalTags(tags: CustomTagItem[]): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_TAGS, 'readwrite');
    const store = tx.objectStore(STORE_TAGS);
    store.clear();
    for (const item of tags) {
      store.put(item);
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback silently
  }
}

export async function saveLocalSettings(settings: UserSettings): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({ key: 'settings', value: settings });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback silently
  }
}

export interface LinkedSheetMeta {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  lastSyncedAt: string | null;
}

export async function loadLinkedSheetMeta(): Promise<LinkedSheetMeta | null> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_META, 'readonly');
    const record = await new Promise<{ key: string; value: LinkedSheetMeta } | undefined>((resolve) => {
      const req = tx.objectStore(STORE_META).get('linkedSheet');
      req.onsuccess = () => resolve(req.result as { key: string; value: LinkedSheetMeta } | undefined);
      req.onerror = () => resolve(undefined);
    });
    db.close();
    return record?.value ?? null;
  } catch {
    return null;
  }
}

export async function saveLinkedSheetMeta(meta: LinkedSheetMeta | null): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_META, 'readwrite');
    if (meta) {
      tx.objectStore(STORE_META).put({ key: 'linkedSheet', value: meta });
    } else {
      tx.objectStore(STORE_META).delete('linkedSheet');
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback silently
  }
}

