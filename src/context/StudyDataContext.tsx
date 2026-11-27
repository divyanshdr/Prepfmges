import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { GT_SUBJECT, getSubjectById } from '../data/fmgeSubjects';
import { computeAnalytics, formatLocalDate } from '../lib/analytics';
import {
  db,
  getAccessToken,
  googleWorkspaceSignIn,
  handleFirestoreError,
  initWorkspaceAuth,
  OperationType,
  workspaceLogout,
} from '../lib/firebase';
import {
  createPulsePrepSpreadsheet,
  DriveSpreadsheetFile,
  findPulsePrepSpreadsheets,
  getSpreadsheetMetadata,
  readFromGoogleSheet,
  writeToGoogleSheet,
} from '../lib/googleSheets';
import {
  getDefaultSettings,
  LinkedSheetMeta,
  loadLinkedSheetMeta,
  loadLocalState,
  saveLinkedSheetMeta,
  saveLocalAttempts,
  saveLocalSettings,
  saveLocalTags,
} from '../lib/offlineStore';
import { parseSpreadsheetCsv } from '../lib/spreadsheet';
import {
  AnalyticsSummary,
  AttemptMode,
  CustomTagItem,
  ErrorFocusType,
  LeaderboardEntry,
  McqAttempt,
  UserSettings,
} from '../types/fmge';

export interface AttemptInput {
  mode: AttemptMode;
  subjectId: string;
  date: string;
  correct: number;
  wrong: number;
  skipped: number;
  durationMinutes: number;
  customTags: string[];
  errorFocus: ErrorFocusType;
  notes: string;
}

interface StudyDataContextValue {
  user: User | null;
  authReady: boolean;
  needsSheetAuth: boolean;
  isHydrated: boolean;
  isSyncing: boolean;
  hasUnsyncedChanges: boolean;
  syncError: string | null;
  linkedSheet: LinkedSheetMeta | null;
  driveSheets: DriveSpreadsheetFile[];
  attempts: McqAttempt[];
  customTags: CustomTagItem[];
  settings: UserSettings;
  leaderboard: LeaderboardEntry[];
  analytics: AnalyticsSummary;
  trendWindowDays: number;
  setTrendWindowDays: (days: number) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshDriveSheets: () => Promise<void>;
  createNewGoogleSheet: (title?: string) => Promise<LinkedSheetMeta | null>;
  connectExistingGoogleSheet: (spreadsheetId: string) => Promise<LinkedSheetMeta | null>;
  pullFromGoogleSheet: () => Promise<{ attemptsCount: number; tagsCount: number }>;
  pushToGoogleSheet: () => Promise<void>;
  unlinkGoogleSheet: () => Promise<void>;
  addAttempt: (input: AttemptInput) => Promise<void>;
  updateAttempt: (id: string, input: AttemptInput) => Promise<void>;
  deleteAttempt: (id: string) => Promise<void>;
  addCustomTag: (name: string, subjectId?: string) => Promise<CustomTagItem | null>;
  deleteCustomTag: (id: string) => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  importCsvAttempts: (csvText: string) => Promise<{ importedCount: number; skippedRows: number }>;
  loadSampleData: () => Promise<void>;
  clearAllLocalData: () => Promise<void>;
}

const StudyDataContext = createContext<StudyDataContextValue | null>(null);

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

function clampInt(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(Number.isFinite(n) ? n : 0)));
}

export const StudyDataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasUnsyncedChanges, setHasUnsyncedChanges] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [linkedSheet, setLinkedSheet] = useState<LinkedSheetMeta | null>(null);
  const [driveSheets, setDriveSheets] = useState<DriveSpreadsheetFile[]>([]);

  const [attempts, setAttempts] = useState<McqAttempt[]>([]);
  const [customTags, setCustomTags] = useState<CustomTagItem[]>([]);
  const [settings, setSettings] = useState<UserSettings>(getDefaultSettings);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [trendWindowDays, setTrendWindowDays] = useState(30);

  // 1. Hydrate immediately from local IndexedDB (works 100% free & offline)
  useEffect(() => {
    let active = true;
    Promise.all([loadLocalState(), loadLinkedSheetMeta()]).then(([state, sheetMeta]) => {
      if (!active) return;
      setAttempts(state.attempts);
      setCustomTags(state.tags);
      setSettings(state.settings);
      setLinkedSheet(sheetMeta);
      setIsHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // 2. Listen for Firebase Auth + In-Memory Google Sheets Access Token
  useEffect(() => {
    const unsub = initWorkspaceAuth((firebaseUser, token) => {
      setUser(firebaseUser);
      setAccessToken(token);
      setAuthReady(true);
      if (!firebaseUser) {
        setDriveSheets([]);
        setLeaderboard([]);
      }
    });
    return () => unsub();
  }, []);

  const needsSheetAuth = !user || !accessToken;

  const refreshDriveSheets = useCallback(async () => {
    const token = getAccessToken();
    if (!token) return;
    setSyncError(null);
    try {
      const files = await findPulsePrepSpreadsheets(token);
      setDriveSheets(files);

      // If no spreadsheet is linked locally yet, automatically reconnect an existing PulsePrep tracker in Drive
      if (!linkedSheet && files.length > 0) {
        const existingTracker =
          files.find((f) => f.name.toLowerCase().includes('pulseprep')) ?? null;
        if (existingTracker) {
          const meta = await getSpreadsheetMetadata(token, existingTracker.id);
          const autoLinked: LinkedSheetMeta = {
            spreadsheetId: meta.spreadsheetId,
            title: meta.title,
            spreadsheetUrl: meta.spreadsheetUrl,
            lastSyncedAt: null,
          };
          setLinkedSheet(autoLinked);
          await saveLinkedSheetMeta(autoLinked);

          // Non-destructive initial restore on a fresh browser/device
          if (attempts.length === 0) {
            const res = await readFromGoogleSheet(token, meta.spreadsheetId);
            if (res.attempts.length > 0 || res.tags.length > 0) {
              setAttempts(res.attempts);
              setCustomTags(res.tags);
              const mergedSettings = { ...settings, ...res.settings };
              setSettings(mergedSettings);
              await Promise.all([
                saveLocalAttempts(res.attempts),
                saveLocalTags(res.tags),
                saveLocalSettings(mergedSettings),
              ]);
              const syncedMeta: LinkedSheetMeta = {
                ...autoLinked,
                lastSyncedAt: new Date().toISOString(),
              };
              setLinkedSheet(syncedMeta);
              await saveLinkedSheetMeta(syncedMeta);
            }
          }
        }
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Unable to list Google Spreadsheets');
    }
  }, [linkedSheet, attempts.length, settings]);

  useEffect(() => {
    if (accessToken) {
      refreshDriveSheets();
    }
  }, [accessToken, refreshDriveSheets]);

  // 3. Optional public opt-in leaderboard listener (zero PII)
  useEffect(() => {
    if (!authReady || !user) return;
    const lbQuery = query(
      collection(db, 'leaderboard'),
      orderBy('readinessScore', 'desc'),
      limit(50)
    );
    const unsub = onSnapshot(
      lbQuery,
      (snap) => {
        const entries: LeaderboardEntry[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            userId: String(d.userId || docSnap.id),
            displayName: String(d.displayName || 'FMGE Aspirant'),
            examSession: String(d.examSession || 'FMGE Dec 2026'),
            readinessScore: Number(d.readinessScore || 0),
            avgAccuracy: Number(d.avgAccuracy || 0),
            bestGtScore: Number(d.bestGtScore || 0),
            totalMcqs: Number(d.totalMcqs || 0),
            weeklyMcqs: Number(d.weeklyMcqs || 0),
            streakDays: Number(d.streakDays || 0),
            updatedAt: d.updatedAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
          };
        });
        setLeaderboard(entries);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'leaderboard');
      }
    );
    return () => unsub();
  }, [authReady, user]);

  const analytics = useMemo(
    () => computeAnalytics(attempts, settings, trendWindowDays),
    [attempts, settings, trendWindowDays]
  );

  // Sync optional zero-PII leaderboard summary when user opts in
  useEffect(() => {
    if (!user || !isHydrated) return;
    const lbRef = doc(db, 'leaderboard', user.uid);

    if (!settings.leaderboardOptIn) {
      deleteDoc(lbRef).catch(() => {});
      return;
    }

    if (attempts.length === 0) return;

    const payload = {
      userId: user.uid,
      displayName: (settings.displayName || user.displayName || 'FMGE Aspirant').slice(0, 60),
      examSession: settings.examSession.slice(0, 40),
      readinessScore: Math.max(0, Math.min(100, Number(analytics.readiness.score.toFixed(1)))),
      avgAccuracy: Math.max(0, Math.min(100, Number(analytics.overallNetPercent.toFixed(1)))),
      bestGtScore: clampInt(analytics.bestGtScore, 0, 300),
      totalMcqs: clampInt(analytics.totalMcqs, 0, 1000000),
      weeklyMcqs: clampInt(analytics.weeklyMcqs, 0, 50000),
      streakDays: clampInt(analytics.streakDays, 0, 3650),
      updatedAt: serverTimestamp(),
    };

    setDoc(lbRef, payload).catch((err) => {
      handleFirestoreError(err, OperationType.WRITE, `leaderboard/${user.uid}`);
    });
  }, [
    user,
    isHydrated,
    settings.leaderboardOptIn,
    settings.displayName,
    settings.examSession,
    analytics.readiness.score,
    analytics.overallNetPercent,
    analytics.bestGtScore,
    analytics.totalMcqs,
    analytics.weeklyMcqs,
    analytics.streakDays,
    attempts.length,
  ]);

  const signInWithGoogle = useCallback(async () => {
    setSyncError(null);
    try {
      const res = await googleWorkspaceSignIn();
      setUser(res.user);
      setAccessToken(res.accessToken);
      if (settings.displayName === 'FMGE Aspirant' && res.user.displayName) {
        const next = { ...settings, displayName: res.user.displayName.slice(0, 60) };
        setSettings(next);
        await saveLocalSettings(next);
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Google Sign-In failed');
    }
  }, [settings]);

  const signOutUser = useCallback(async () => {
    await workspaceLogout();
    setAccessToken(null);
  }, []);

  const createNewGoogleSheet = useCallback(
    async (title = 'PulsePrep FMGE Tracker'): Promise<LinkedSheetMeta | null> => {
      const token = getAccessToken();
      if (!token) {
        setSyncError('Please sign in with Google first to create your spreadsheet.');
        return null;
      }
      setIsSyncing(true);
      setSyncError(null);
      try {
        const meta = await createPulsePrepSpreadsheet(token, title);
        // If the user already logged attempts locally before linking, write them right into the newly created sheet
        if (attempts.length > 0 || customTags.length > 0) {
          await writeToGoogleSheet(token, meta.spreadsheetId, attempts, customTags, settings);
        }
        const linked: LinkedSheetMeta = {
          spreadsheetId: meta.spreadsheetId,
          title: meta.title,
          spreadsheetUrl: meta.spreadsheetUrl,
          lastSyncedAt: new Date().toISOString(),
        };
        setLinkedSheet(linked);
        await saveLinkedSheetMeta(linked);
        setHasUnsyncedChanges(false);
        await refreshDriveSheets();
        return linked;
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Failed to create Google Sheet');
        return null;
      } finally {
        setIsSyncing(false);
      }
    },
    [attempts, customTags, settings, refreshDriveSheets]
  );

  const connectExistingGoogleSheet = useCallback(
    async (rawIdOrUrl: string): Promise<LinkedSheetMeta | null> => {
      const token = getAccessToken();
      if (!token) {
        setSyncError('Please sign in with Google first.');
        return null;
      }
      // Support pasting either spreadsheet ID or full Google Sheets URL
      const urlMatch = rawIdOrUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      const spreadsheetId = (urlMatch ? urlMatch[1] : rawIdOrUrl).trim();
      if (!spreadsheetId) {
        setSyncError('Please enter a valid Google Spreadsheet ID or URL.');
        return null;
      }

      setIsSyncing(true);
      setSyncError(null);
      try {
        const meta = await getSpreadsheetMetadata(token, spreadsheetId);
        const linked: LinkedSheetMeta = {
          spreadsheetId: meta.spreadsheetId,
          title: meta.title,
          spreadsheetUrl: meta.spreadsheetUrl,
          lastSyncedAt: null,
        };
        setLinkedSheet(linked);
        await saveLinkedSheetMeta(linked);
        return linked;
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Unable to open that Google Spreadsheet.');
        return null;
      } finally {
        setIsSyncing(false);
      }
    },
    []
  );

  const pullFromGoogleSheet = useCallback(async () => {
    const token = getAccessToken();
    if (!token || !linkedSheet) {
      throw new Error('Connect a Google Spreadsheet and sign in with Google first.');
    }
    setIsSyncing(true);
    setSyncError(null);
    try {
      const res = await readFromGoogleSheet(token, linkedSheet.spreadsheetId);

      // Merge imported rows by ID without wiping unsaved local entries
      const byId = new Map<string, McqAttempt>();
      for (const localItem of attempts) byId.set(localItem.id, localItem);
      for (const sheetItem of res.attempts) byId.set(sheetItem.id, sheetItem);
      const mergedAttempts = Array.from(byId.values()).sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      );

      const tagByName = new Map<string, CustomTagItem>();
      for (const lt of customTags) tagByName.set(lt.name.toLowerCase(), lt);
      for (const st of res.tags) tagByName.set(st.name.toLowerCase(), st);
      const mergedTags = Array.from(tagByName.values()).sort((a, b) =>
        a.name.localeCompare(b.name)
      );

      const mergedSettings = { ...settings, ...res.settings };

      setAttempts(mergedAttempts);
      setCustomTags(mergedTags);
      setSettings(mergedSettings);
      await Promise.all([
        saveLocalAttempts(mergedAttempts),
        saveLocalTags(mergedTags),
        saveLocalSettings(mergedSettings),
      ]);

      const nextMeta: LinkedSheetMeta = {
        ...linkedSheet,
        title: res.metadata.title,
        spreadsheetUrl: res.metadata.spreadsheetUrl,
        lastSyncedAt: new Date().toISOString(),
      };
      setLinkedSheet(nextMeta);
      await saveLinkedSheetMeta(nextMeta);
      setHasUnsyncedChanges(false);

      return { attemptsCount: res.attempts.length, tagsCount: res.tags.length };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to read Google Sheet';
      setSyncError(msg);
      throw err;
    } finally {
      setIsSyncing(false);
    }
  }, [linkedSheet, attempts, customTags, settings]);

  const pushToGoogleSheet = useCallback(async () => {
    const token = getAccessToken();
    if (!token || !linkedSheet) {
      throw new Error('Connect a Google Spreadsheet and sign in with Google first.');
    }
    setIsSyncing(true);
    setSyncError(null);
    try {
      const meta = await writeToGoogleSheet(
        token,
        linkedSheet.spreadsheetId,
        attempts,
        customTags,
        settings
      );
      const nextMeta: LinkedSheetMeta = {
        ...linkedSheet,
        title: meta.title,
        spreadsheetUrl: meta.spreadsheetUrl,
        lastSyncedAt: new Date().toISOString(),
      };
      setLinkedSheet(nextMeta);
      await saveLinkedSheetMeta(nextMeta);
      setHasUnsyncedChanges(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to sync to Google Sheet';
      setSyncError(msg);
      throw err;
    } finally {
      setIsSyncing(false);
    }
  }, [linkedSheet, attempts, customTags, settings]);

  const unlinkGoogleSheet = useCallback(async () => {
    setLinkedSheet(null);
    setHasUnsyncedChanges(false);
    await saveLinkedSheetMeta(null);
  }, []);

  const addCustomTag = useCallback(
    async (name: string, subjectId = ''): Promise<CustomTagItem | null> => {
      const trimmed = name.trim().slice(0, 40);
      if (!trimmed) return null;

      const existing = customTags.find((t) => t.name.toLowerCase() === trimmed.toLowerCase());
      if (existing) return existing;

      const id = sanitizeId(`tag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const newTag: CustomTagItem = {
        id,
        name: trimmed,
        subjectId: subjectId.slice(0, 48),
        createdAt: new Date().toISOString(),
      };

      const nextTags = [...customTags, newTag].sort((a, b) => a.name.localeCompare(b.name));
      setCustomTags(nextTags);
      await saveLocalTags(nextTags);
      if (linkedSheet) setHasUnsyncedChanges(true);
      return newTag;
    },
    [customTags, linkedSheet]
  );

  const deleteCustomTag = useCallback(
    async (id: string) => {
      const nextTags = customTags.filter((t) => t.id !== id);
      setCustomTags(nextTags);
      await saveLocalTags(nextTags);
      if (linkedSheet) setHasUnsyncedChanges(true);
    },
    [customTags, linkedSheet]
  );

  const addAttempt = useCallback(
    async (input: AttemptInput) => {
      const subject = input.mode === 'gt' ? GT_SUBJECT : getSubjectById(input.subjectId);
      const id = sanitizeId(`att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      const nowIso = new Date().toISOString();
      const cleanedTags = Array.from(
        new Set(input.customTags.map((t) => t.trim().slice(0, 40)).filter(Boolean))
      ).slice(0, 10);

      const newAttempt: McqAttempt = {
        id,
        mode: input.mode,
        subjectId: subject.id,
        subjectName: subject.name,
        date: input.date,
        correct: clampInt(input.correct, 0, 500),
        wrong: clampInt(input.wrong, 0, 500),
        skipped: clampInt(input.skipped, 0, 500),
        durationMinutes: clampInt(input.durationMinutes, 0, 600),
        customTags: cleanedTags,
        errorFocus: input.errorFocus,
        notes: input.notes.trim().slice(0, 500),
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      for (const tagName of cleanedTags) {
        if (!customTags.some((t) => t.name.toLowerCase() === tagName.toLowerCase())) {
          await addCustomTag(tagName, subject.id);
        }
      }

      const nextAttempts = [newAttempt, ...attempts].sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      );
      setAttempts(nextAttempts);
      await saveLocalAttempts(nextAttempts);
      if (linkedSheet) setHasUnsyncedChanges(true);
    },
    [attempts, customTags, linkedSheet, addCustomTag]
  );

  const updateAttempt = useCallback(
    async (id: string, input: AttemptInput) => {
      const subject = input.mode === 'gt' ? GT_SUBJECT : getSubjectById(input.subjectId);
      const nowIso = new Date().toISOString();
      const cleanedTags = Array.from(
        new Set(input.customTags.map((t) => t.trim().slice(0, 40)).filter(Boolean))
      ).slice(0, 10);

      const updatedFields = {
        mode: input.mode,
        subjectId: subject.id,
        subjectName: subject.name,
        date: input.date,
        correct: clampInt(input.correct, 0, 500),
        wrong: clampInt(input.wrong, 0, 500),
        skipped: clampInt(input.skipped, 0, 500),
        durationMinutes: clampInt(input.durationMinutes, 0, 600),
        customTags: cleanedTags,
        errorFocus: input.errorFocus,
        notes: input.notes.trim().slice(0, 500),
        updatedAt: nowIso,
      };

      const nextAttempts = attempts
        .map((a) => (a.id === id ? { ...a, ...updatedFields } : a))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

      setAttempts(nextAttempts);
      await saveLocalAttempts(nextAttempts);
      if (linkedSheet) setHasUnsyncedChanges(true);
    },
    [attempts, linkedSheet]
  );

  const deleteAttempt = useCallback(
    async (id: string) => {
      const nextAttempts = attempts.filter((a) => a.id !== id);
      setAttempts(nextAttempts);
      await saveLocalAttempts(nextAttempts);
      if (linkedSheet) setHasUnsyncedChanges(true);
    },
    [attempts, linkedSheet]
  );

  const updateSettings = useCallback(
    async (partial: Partial<UserSettings>) => {
      const next: UserSettings = {
        ...settings,
        ...partial,
        displayName: (partial.displayName ?? settings.displayName).slice(0, 60) || 'FMGE Aspirant',
        dailyMcqGoal: clampInt(partial.dailyMcqGoal ?? settings.dailyMcqGoal, 10, 1000),
      };
      setSettings(next);
      await saveLocalSettings(next);
      if (linkedSheet) setHasUnsyncedChanges(true);
    },
    [settings, linkedSheet]
  );

  const importCsvAttempts = useCallback(
    async (csvText: string) => {
      const { imported, skippedRows } = parseSpreadsheetCsv(csvText);
      if (imported.length === 0) {
        return { importedCount: 0, skippedRows };
      }

      const nextAttempts = [...imported, ...attempts].sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      );
      setAttempts(nextAttempts);
      await saveLocalAttempts(nextAttempts);

      const tagSet = new Set(customTags.map((t) => t.name.toLowerCase()));
      for (const item of imported) {
        for (const tName of item.customTags) {
          if (!tagSet.has(tName.toLowerCase())) {
            tagSet.add(tName.toLowerCase());
            await addCustomTag(tName, item.subjectId);
          }
        }
      }
      if (linkedSheet) setHasUnsyncedChanges(true);

      return { importedCount: imported.length, skippedRows };
    },
    [attempts, customTags, linkedSheet, addCustomTag]
  );

  const loadSampleData = useCallback(async () => {
    const dayAgo = (n: number) => {
      const d = new Date();
      d.setDate(d.getDate() - n);
      return formatLocalDate(d);
    };

    const samples: AttemptInput[] = [
      { mode: 'gt', subjectId: 'full-gt', date: dayAgo(12), correct: 142, wrong: 132, skipped: 26, durationMinutes: 175, customTags: ['Paper II (Clinical)', 'Time Management'], errorFocus: 'Time Pressure', notes: 'GT #1 baseline — ran short in Paper II last 30 Qs' },
      { mode: 'subject', subjectId: 'psm', date: dayAgo(10), correct: 28, wrong: 18, skipped: 4, durationMinutes: 45, customTags: ['Epidemiology & Study Design', 'Biostatistics'], errorFocus: 'Conceptual Gap', notes: 'Cohort vs case-control odds ratio confusion' },
      { mode: 'subject', subjectId: 'pharmacology', date: dayAgo(9), correct: 24, wrong: 19, skipped: 7, durationMinutes: 42, customTags: ['Antimicrobials', 'Autonomic Drugs'], errorFocus: 'Fact Recall', notes: 'Beta-lactam spectrum & side effects' },
      { mode: 'subject', subjectId: 'medicine', date: dayAgo(7), correct: 42, wrong: 15, skipped: 3, durationMinutes: 55, customTags: ['Cardiology & ECG', 'Nephrology'], errorFocus: 'Image / Clinical Vignette', notes: 'Strong on ACS management' },
      { mode: 'gt', subjectId: 'full-gt', date: dayAgo(5), correct: 164, wrong: 120, skipped: 16, durationMinutes: 170, customTags: ['Paper I (Pre/Para)', 'Image-Based Questions'], errorFocus: 'Silly Mistake', notes: 'GT #2 crossed 150 pass mark' },
      { mode: 'subject', subjectId: 'obg', date: dayAgo(4), correct: 36, wrong: 12, skipped: 2, durationMinutes: 40, customTags: ['Labor & Partogram', 'High-Risk Pregnancy'], errorFocus: 'None', notes: 'Partogram & eclampsia MgSO4 dose solid' },
      { mode: 'subject', subjectId: 'surgery', date: dayAgo(3), correct: 34, wrong: 14, skipped: 2, durationMinutes: 44, customTags: ['Trauma & ATLS', 'GI & Hepatobiliary'], errorFocus: 'Fact Recall', notes: 'Revise Parkland formula & splenic trauma grades' },
      { mode: 'subject', subjectId: 'anatomy', date: dayAgo(2), correct: 21, wrong: 19, skipped: 10, durationMinutes: 48, customTags: ['Cranial Nerves', 'Brachial Plexus'], errorFocus: 'Fact Recall', notes: 'Cavernous sinus relations & nerve lesions' },
      { mode: 'subject', subjectId: 'pathology', date: dayAgo(1), correct: 39, wrong: 9, skipped: 2, durationMinutes: 36, customTags: ['Hematology', 'Renal Pathology'], errorFocus: 'None', notes: 'Nephritic vs nephrotic EM findings clear' },
      { mode: 'gt', subjectId: 'full-gt', date: dayAgo(0), correct: 178, wrong: 112, skipped: 10, durationMinutes: 168, customTags: ['Paper II (Clinical)', 'Image-Based Questions'], errorFocus: 'Silly Mistake', notes: 'GT #3 — reduced skipped count to 10' },
    ];

    for (const s of samples) {
      await addAttempt(s);
    }
  }, [addAttempt]);

  const clearAllLocalData = useCallback(async () => {
    setAttempts([]);
    setCustomTags([]);
    await saveLocalAttempts([]);
    await saveLocalTags([]);
    if (linkedSheet) setHasUnsyncedChanges(true);
  }, [linkedSheet]);

  return (
    <StudyDataContext.Provider
      value={{
        user,
        authReady,
        needsSheetAuth,
        isHydrated,
        isSyncing,
        hasUnsyncedChanges,
        syncError,
        linkedSheet,
        driveSheets,
        attempts,
        customTags,
        settings,
        leaderboard,
        analytics,
        trendWindowDays,
        setTrendWindowDays,
        signInWithGoogle,
        signOutUser,
        refreshDriveSheets,
        createNewGoogleSheet,
        connectExistingGoogleSheet,
        pullFromGoogleSheet,
        pushToGoogleSheet,
        unlinkGoogleSheet,
        addAttempt,
        updateAttempt,
        deleteAttempt,
        addCustomTag,
        deleteCustomTag,
        updateSettings,
        importCsvAttempts,
        loadSampleData,
        clearAllLocalData,
      }}
    >
      {children}
    </StudyDataContext.Provider>
  );
};

export function useStudyData() {
  const ctx = useContext(StudyDataContext);
  if (!ctx) {
    throw new Error('useStudyData must be used within StudyDataProvider');
  }
  return ctx;
}
