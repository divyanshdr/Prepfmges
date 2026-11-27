import { FMGE_SUBJECTS, GT_SUBJECT } from '../data/fmgeSubjects';
import { McqAttempt } from '../types/fmge';

const RECENT_SUBJECTS_KEY = 'pulseprep-recent-subjects';
const VALID_SUBJECT_IDS = new Set(FMGE_SUBJECTS.map((s) => s.id));
const DEFAULT_HIGH_YIELD_IDS = ['medicine', 'psm', 'surgery', 'obg', 'pathology', 'pharmacology'];

function readStoredIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_SUBJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (id): id is string => typeof id === 'string' && VALID_SUBJECT_IDS.has(id)
    );
  } catch {
    return [];
  }
}

export function recordRecentSubject(subjectId: string): string[] {
  if (subjectId === GT_SUBJECT.id || !VALID_SUBJECT_IDS.has(subjectId)) {
    return readStoredIds();
  }
  const existing = readStoredIds();
  const next = [subjectId, ...existing.filter((id) => id !== subjectId)].slice(0, 8);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(RECENT_SUBJECTS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function getRecentSubjectIds(attempts: McqAttempt[], limit = 6): string[] {
  const stored = readStoredIds();
  const fromAttempts = attempts
    .filter((a) => a.mode === 'subject' && VALID_SUBJECT_IDS.has(a.subjectId))
    .map((a) => a.subjectId);

  return Array.from(new Set([...stored, ...fromAttempts])).slice(0, limit);
}

export function getQuickSubjectIds(
  attempts: McqAttempt[],
  selectedId?: string,
  limit = 8
): string[] {
  const recent = getRecentSubjectIds(attempts, 6);
  return Array.from(
    new Set([
      ...(selectedId && VALID_SUBJECT_IDS.has(selectedId) ? [selectedId] : []),
      ...recent,
      ...DEFAULT_HIGH_YIELD_IDS,
    ])
  ).slice(0, limit);
}
