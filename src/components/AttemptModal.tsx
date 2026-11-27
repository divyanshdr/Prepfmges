import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  History,
  Minus,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ERROR_FOCUS_OPTIONS,
  FMGE_SUBJECTS,
  GT_SUBJECT,
  getSubjectById,
} from '../data/fmgeSubjects';
import { getTodayStr } from '../lib/analytics';
import {
  getQuickSubjectIds,
  getRecentSubjectIds,
  recordRecentSubject,
} from '../lib/recentSubjects';
import { SubjectIconTile } from '../lib/subjectIcons';
import { AttemptInput, useStudyData } from '../context/StudyDataContext';
import { AttemptMode, ErrorFocusType, McqAttempt } from '../types/fmge';

interface AttemptModalProps {
  isOpen: boolean;
  editingAttempt: McqAttempt | null;
  defaultMode?: AttemptMode;
  defaultSubjectId?: string;
  defaultDate?: string;
  onClose: () => void;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const AttemptModal: React.FC<AttemptModalProps> = ({
  isOpen,
  editingAttempt,
  defaultMode = 'subject',
  defaultSubjectId,
  defaultDate,
  onClose,
}) => {
  const { customTags, attempts, analytics, addAttempt, updateAttempt, addCustomTag } =
    useStudyData();

  const [mode, setMode] = useState<AttemptMode>(defaultMode);
  const [subjectId, setSubjectId] = useState<string>(defaultSubjectId || FMGE_SUBJECTS[7].id);
  const [recentSubjectIds, setRecentSubjectIds] = useState<string[]>(() =>
    getRecentSubjectIds(attempts)
  );
  const [subjectBrowserOpen, setSubjectBrowserOpen] = useState(false);
  const [subjectPhase, setSubjectPhase] = useState<
    'All' | 'Pre-Clinical' | 'Para-Clinical' | 'Clinical'
  >('All');
  const [subjectSearch, setSubjectSearch] = useState('');

  const [date, setDate] = useState<string>(defaultDate || getTodayStr());
  const [correct, setCorrect] = useState<string>('35');
  const [wrong, setWrong] = useState<string>('12');
  const [skipped, setSkipped] = useState<string>('3');
  const [durationMinutes, setDurationMinutes] = useState<string>('45');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [newTagText, setNewTagText] = useState('');
  const [errorFocus, setErrorFocus] = useState<ErrorFocusType>('None');
  const [notes, setNotes] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [recalledNotice, setRecalledNotice] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setRecalledNotice('');
    setSubjectSearch('');
    setSubjectBrowserOpen(false);
    const recentIds = getRecentSubjectIds(attempts);
    setRecentSubjectIds(recentIds);

    if (editingAttempt) {
      setMode(editingAttempt.mode);
      setSubjectId(editingAttempt.subjectId);
      setDate(editingAttempt.date);
      setCorrect(String(editingAttempt.correct));
      setWrong(String(editingAttempt.wrong));
      setSkipped(String(editingAttempt.skipped));
      setDurationMinutes(String(editingAttempt.durationMinutes));
      setSelectedTags(editingAttempt.customTags);
      setErrorFocus(editingAttempt.errorFocus);
      setNotes(editingAttempt.notes);
      setShowAdvanced(
        editingAttempt.errorFocus !== 'None' ||
          Boolean(editingAttempt.notes) ||
          editingAttempt.durationMinutes > 0
      );
    } else {
      const recalledId = recentIds[0];
      setMode(defaultMode);
      setSubjectId(
        defaultMode === 'gt'
          ? GT_SUBJECT.id
          : defaultSubjectId || recalledId || FMGE_SUBJECTS[7].id
      );
      setDate(defaultDate || getTodayStr());
      setCorrect(defaultMode === 'gt' ? '165' : '35');
      setWrong(defaultMode === 'gt' ? '120' : '12');
      setSkipped(defaultMode === 'gt' ? '15' : '3');
      setDurationMinutes(defaultMode === 'gt' ? '170' : '45');
      setSelectedTags([]);
      setErrorFocus('None');
      setNotes('');
      setShowAdvanced(false);
    }
  }, [isOpen, editingAttempt, defaultMode, defaultSubjectId, defaultDate, attempts]);

  const activeSubject = mode === 'gt' ? GT_SUBJECT : getSubjectById(subjectId);

  const subjectAccuracyMap = useMemo(() => {
    const map = new Map<string, { netPercent: number; total: number }>();
    for (const s of analytics.subjectStats) {
      map.set(s.subject.id, { netPercent: s.netPercent, total: s.total });
    }
    return map;
  }, [analytics.subjectStats]);

  // Most recent attempt matching current subject (or overall subject drill) for one-tap recall
  const lastAttemptForSubject = useMemo(
    () =>
      attempts.find((a) =>
        mode === 'gt' ? a.mode === 'gt' : a.mode === 'subject' && a.subjectId === subjectId
      ) ?? attempts.find((a) => a.mode === mode),
    [attempts, mode, subjectId]
  );

  // Quick bar merges current + persistent recently selected + high-yield clinical subjects
  const quickSubjectIds = useMemo(
    () => getQuickSubjectIds(attempts, subjectId, 8),
    [attempts, subjectId]
  );

  const filteredBrowserSubjects = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    return FMGE_SUBJECTS.filter((s) => {
      if (subjectPhase !== 'All' && s.phase !== subjectPhase) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.shortName.toLowerCase().includes(q) ||
        s.phase.toLowerCase().includes(q)
      );
    });
  }, [subjectPhase, subjectSearch]);

  const cNum = Math.max(0, parseInt(correct, 10) || 0);
  const wNum = Math.max(0, parseInt(wrong, 10) || 0);
  const sNum = Math.max(0, parseInt(skipped, 10) || 0);
  const totalQ = cNum + wNum + sNum;
  const attemptedQ = cNum + wNum;
  const rawAcc = attemptedQ > 0 ? ((cNum / attemptedQ) * 100).toFixed(1) : '0.0';
  const netPct = totalQ > 0 ? ((cNum / totalQ) * 100).toFixed(1) : '0.0';

  const suggestedTags = Array.from(
    new Set([
      ...activeSubject.starterTags,
      ...customTags
        .filter((t) => !t.subjectId || t.subjectId === activeSubject.id)
        .map((t) => t.name),
    ])
  );

  const selectSubject = (id: string) => {
    setSubjectId(id);
    const updated = recordRecentSubject(id);
    if (updated.length > 0) {
      setRecentSubjectIds(updated);
    }
  };

  const handleRecallLastBlock = () => {
    if (!lastAttemptForSubject) return;
    if (lastAttemptForSubject.mode === 'subject') {
      selectSubject(lastAttemptForSubject.subjectId);
    }
    setCorrect(String(lastAttemptForSubject.correct));
    setWrong(String(lastAttemptForSubject.wrong));
    setSkipped(String(lastAttemptForSubject.skipped));
    setDurationMinutes(String(lastAttemptForSubject.durationMinutes || 45));
    setSelectedTags(lastAttemptForSubject.customTags.slice(0, 10));
    setErrorFocus(lastAttemptForSubject.errorFocus);
    const total =
      lastAttemptForSubject.correct +
      lastAttemptForSubject.wrong +
      lastAttemptForSubject.skipped;
    setRecalledNotice(`Recalled ${lastAttemptForSubject.subjectName} (${total} Qs)`);
    window.setTimeout(() => setRecalledNotice(''), 2400);
  };

  const adjustCount = (
    setter: React.Dispatch<React.SetStateAction<string>>,
    current: number,
    delta: number
  ) => {
    const next = Math.max(0, Math.min(500, current + delta));
    setter(String(next));
  };

  const applyPreset = (totalTarget: number) => {
    if (totalTarget === 300) {
      setMode('gt');
      setCorrect('165');
      setWrong('120');
      setSkipped('15');
      setDurationMinutes('170');
      return;
    }
    const c = Math.round(totalTarget * 0.7);
    const w = Math.round(totalTarget * 0.24);
    const s = Math.max(0, totalTarget - c - w);
    setCorrect(String(c));
    setWrong(String(w));
    setSkipped(String(s));
    setDurationMinutes(String(Math.round(totalTarget * 0.9)));
  };

  const toggleTag = (name: string) => {
    setSelectedTags((prev) => {
      if (prev.includes(name)) return prev.filter((t) => t !== name);
      if (prev.length >= 10) return prev;
      return [...prev, name];
    });
  };

  const handleAddCustomTag = async () => {
    const trimmed = newTagText.trim().slice(0, 40);
    if (!trimmed) return;
    if (!selectedTags.includes(trimmed) && selectedTags.length < 10) {
      setSelectedTags((prev) => [...prev, trimmed]);
    }
    await addCustomTag(trimmed, activeSubject.id);
    setNewTagText('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalQ < 1 || totalQ > 500) {
      setErrorMsg('Total questions (Correct + Wrong + Skipped) must be between 1 and 500.');
      return;
    }

    setSaving(true);
    try {
      const targetSubjectId = mode === 'gt' ? GT_SUBJECT.id : subjectId;
      if (mode === 'subject') {
        recordRecentSubject(targetSubjectId);
      }
      const payload: AttemptInput = {
        mode,
        subjectId: targetSubjectId,
        date,
        correct: cNum,
        wrong: wNum,
        skipped: sNum,
        durationMinutes: Math.max(0, Math.min(600, parseInt(durationMinutes, 10) || 0)),
        customTags: selectedTags,
        errorFocus,
        notes,
      };
      if (editingAttempt) {
        await updateAttempt(editingAttempt.id, payload);
      } else {
        await addAttempt(payload);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save attempt.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-sm p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="attempt-modal-title"
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 36, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="w-full sm:max-w-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t sm:border border-slate-200/80 dark:border-white/[0.1] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[88vh]"
          >
            {/* Mobile Grab Handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200/80 dark:border-white/[0.08] shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <SubjectIconTile subjectId={activeSubject.id} size="md" />
                <div className="min-w-0">
                  <h2
                    id="attempt-modal-title"
                    className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 truncate"
                  >
                    {editingAttempt ? 'Edit MCQ Attempt' : 'Quick Log MCQs'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {activeSubject.name} · {activeSubject.paper}
                  </p>
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
                {/* Apple-Style Spring Segmented Selector + One-Tap Recall */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="relative flex-1 grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
                    {(
                      [
                        { id: 'subject', label: 'Subject-Wise' },
                        { id: 'gt', label: 'Grand Test (300 Qs)' },
                      ] as const
                    ).map((seg) => {
                      const active = mode === seg.id;
                      return (
                        <button
                          key={seg.id}
                          type="button"
                          onClick={() => {
                            setMode(seg.id);
                            if (seg.id === 'subject' && subjectId === GT_SUBJECT.id) {
                              setSubjectId(recentSubjectIds[0] || FMGE_SUBJECTS[7].id);
                            }
                            if (seg.id === 'gt' && !editingAttempt) {
                              setCorrect('165');
                              setWrong('120');
                              setSkipped('15');
                              setDurationMinutes('170');
                            }
                          }}
                          className={`relative min-h-[42px] py-2 text-xs sm:text-sm font-medium rounded-xl transition-colors ${
                            active
                              ? 'text-slate-900 dark:text-slate-100'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="attempt-mode-pill"
                              transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                              className="absolute inset-0 rounded-xl bg-white dark:bg-slate-900 shadow-xs"
                            />
                          )}
                          <span className="relative z-10">{seg.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {!editingAttempt && lastAttemptForSubject && (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={handleRecallLastBlock}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-2xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/70 dark:bg-teal-950/40 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100/70 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Recall Last ({lastAttemptForSubject.correct + lastAttemptForSubject.wrong + lastAttemptForSubject.skipped} Qs)
                    </motion.button>
                  )}
                </div>

                {recalledNotice && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-xs font-medium text-teal-700 dark:text-teal-300 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800/70"
                  >
                    {recalledNotice}
                  </motion.div>
                )}

                {/* Subject Selector with Recent Recall Strip & Icon Tiles */}
                {mode === 'subject' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                          Selected Subject
                        </span>
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 mt-0.5">
                          <span>{activeSubject.name}</span>
                          <span className="text-xs font-mono font-normal text-slate-500 dark:text-slate-400">
                            {activeSubject.paper} · {activeSubject.examWeightage}m
                          </span>
                        </div>
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={() => setSubjectBrowserOpen((v) => !v)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-teal-700 dark:text-teal-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>{subjectBrowserOpen ? 'Hide 19 Subjects' : 'All 19 Subjects'}</span>
                        {subjectBrowserOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </motion.button>
                    </div>

                    {/* Recent Recall Strip (recently selected / logged subjects) */}
                    {recentSubjectIds.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <History className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                          <span>Recently Selected Recall</span>
                        </div>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                          {recentSubjectIds.slice(0, 5).map((id) => {
                            const subj = getSubjectById(id);
                            const active = subjectId === id;
                            const stats = subjectAccuracyMap.get(id);
                            return (
                              <motion.button
                                key={`recent-${id}`}
                                whileTap={{ scale: 0.96 }}
                                type="button"
                                onClick={() => selectSubject(id)}
                                className={`min-h-[44px] pl-1.5 pr-3 py-1.5 rounded-2xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors flex items-center gap-2 ${
                                  active
                                    ? 'bg-teal-700 border-teal-700 text-white shadow-xs'
                                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-teal-600'
                                }`}
                              >
                                <SubjectIconTile subjectId={id} size="xs" active={active} />
                                <span>{subj.shortName}</span>
                                {stats && stats.total > 0 && (
                                  <span
                                    className={`font-mono text-[10px] tabular-nums ${
                                      active ? 'text-teal-100' : 'text-slate-400 dark:text-slate-500'
                                    }`}
                                  >
                                    {stats.netPercent.toFixed(0)}%
                                  </span>
                                )}
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Quick Subject Picks Ribbon */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                      {quickSubjectIds.map((id) => {
                        const subj = getSubjectById(id);
                        const active = subjectId === id;
                        const stats = subjectAccuracyMap.get(id);
                        return (
                          <motion.button
                            key={id}
                            whileTap={{ scale: 0.96 }}
                            type="button"
                            onClick={() => selectSubject(id)}
                            className={`min-h-[42px] pl-1.5 pr-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors flex items-center gap-1.5 ${
                              active
                                ? 'bg-teal-700 border-teal-700 text-white shadow-xs'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600'
                            }`}
                          >
                            <SubjectIconTile subjectId={id} size="xs" active={active} />
                            <span>{subj.shortName}</span>
                            {stats && stats.total > 0 && (
                              <span
                                className={`font-mono text-[10px] tabular-nums ${
                                  active ? 'text-teal-100' : 'text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                {stats.netPercent.toFixed(0)}%
                              </span>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Expandable Visual 19-Subject Picker Grid */}
                    <AnimatePresence initial={false}>
                      {subjectBrowserOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18, ease: EASE_OUT }}
                          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-3.5 space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative flex-1">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={subjectSearch}
                                onChange={(e) => setSubjectSearch(e.target.value)}
                                placeholder="Search Anatomy, PSM, OBG..."
                                className="w-full min-h-[40px] pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                              />
                            </div>
                            <div className="flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl overflow-x-auto">
                              {(['All', 'Pre-Clinical', 'Para-Clinical', 'Clinical'] as const).map(
                                (phase) => (
                                  <button
                                    key={phase}
                                    type="button"
                                    onClick={() => setSubjectPhase(phase)}
                                    className={`min-h-[32px] px-2.5 py-1 text-[11px] font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                                      subjectPhase === phase
                                        ? 'bg-teal-700 text-white'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                                    }`}
                                  >
                                    {phase === 'Pre-Clinical'
                                      ? 'Pre'
                                      : phase === 'Para-Clinical'
                                        ? 'Para'
                                        : phase}
                                  </button>
                                )
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-0.5">
                            {filteredBrowserSubjects.map((s) => {
                              const selected = subjectId === s.id;
                              const stats = subjectAccuracyMap.get(s.id);
                              return (
                                <motion.button
                                  key={s.id}
                                  whileTap={{ scale: 0.97 }}
                                  type="button"
                                  onClick={() => {
                                    selectSubject(s.id);
                                    setSubjectBrowserOpen(false);
                                  }}
                                  className={`p-2.5 rounded-2xl border text-left transition-colors flex items-start gap-2.5 ${
                                    selected
                                      ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 ring-1 ring-teal-600'
                                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-teal-500'
                                  }`}
                                >
                                  <SubjectIconTile subjectId={s.id} size="sm" />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                        {s.shortName}
                                      </span>
                                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                                        {s.examWeightage}m
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                      {s.name}
                                    </div>
                                    {stats && stats.total > 0 && (
                                      <div className="text-[10px] font-mono text-teal-700 dark:text-teal-400 mt-1 tabular-nums">
                                        {stats.netPercent.toFixed(0)}% ({stats.total} Qs)
                                      </div>
                                    )}
                                  </div>
                                </motion.button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* Quick Block Presets + Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Quick Block Size
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[25, 50, 100, 300].map((size) => (
                        <motion.button
                          key={size}
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={() => applyPreset(size)}
                          className={`min-h-[42px] rounded-xl border text-xs font-mono font-medium transition-colors ${
                            totalQ === size
                              ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-teal-600'
                          }`}
                        >
                          {size === 300 ? 'GT 300' : `${size} Qs`}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Attempt Date
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </div>

                {/* Touch-Friendly Steppers for Correct / Wrong / Skipped */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      label: 'Correct',
                      val: correct,
                      num: cNum,
                      setter: setCorrect,
                      tone: 'text-emerald-700 dark:text-emerald-400',
                    },
                    {
                      label: 'Wrong',
                      val: wrong,
                      num: wNum,
                      setter: setWrong,
                      tone: 'text-rose-700 dark:text-rose-400',
                    },
                    {
                      label: 'Skipped',
                      val: skipped,
                      num: sNum,
                      setter: setSkipped,
                      tone: 'text-amber-700 dark:text-amber-400',
                    },
                  ].map((field) => (
                    <div
                      key={field.label}
                      className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-semibold ${field.tone}`}>{field.label}</span>
                        <motion.button
                          whileTap={{ scale: 0.92 }}
                          type="button"
                          onClick={() => adjustCount(field.setter, field.num, 5)}
                          className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                        >
                          +5
                        </motion.button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <motion.button
                          whileTap={{ scale: 0.92 }}
                          type="button"
                          onClick={() => adjustCount(field.setter, field.num, -1)}
                          aria-label={`Decrease ${field.label}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                        >
                          <Minus className="w-4 h-4" />
                        </motion.button>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={500}
                          required
                          value={field.val}
                          onChange={(e) => field.setter(e.target.value)}
                          className="w-full min-h-[44px] text-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-base font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                        />
                        <motion.button
                          whileTap={{ scale: 0.92 }}
                          type="button"
                          onClick={() => adjustCount(field.setter, field.num, 1)}
                          aria-label={`Increase ${field.label}`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                        >
                          <Plus className="w-4 h-4" />
                        </motion.button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Live Calculated Summary Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs">
                  <span className="text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                    Total: <strong>{totalQ}</strong> · Attempted: <strong>{attemptedQ}</strong>
                  </span>
                  <span className="text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                    Acc: <strong>{rawAcc}%</strong> · Net: <strong>{netPct}%</strong>
                  </span>
                </div>

                {/* Custom Topic Tags */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Topic Tags ({selectedTags.length}/10)
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAdvanced((v) => !v)}
                      className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                    >
                      {showAdvanced ? 'Hide duration & notes' : '+ Duration, error focus & notes'}
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTagText}
                      maxLength={40}
                      onChange={(e) => setNewTagText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomTag();
                        }
                      }}
                      placeholder="Add custom tag (e.g. ECG)..."
                      className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomTag}
                      className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {suggestedTags.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <motion.button
                          key={tag}
                          whileTap={{ scale: 0.95 }}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-medium transition-colors border ${
                            active
                              ? 'bg-teal-700 border-teal-700 text-white'
                              : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          {tag}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {showAdvanced && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Duration (Min)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={600}
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Error Pattern
                      </label>
                      <select
                        value={errorFocus}
                        onChange={(e) => setErrorFocus(e.target.value as ErrorFocusType)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      >
                        {ERROR_FOCUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Revision Note
                      </label>
                      <input
                        type="text"
                        maxLength={500}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Key takeaway..."
                        className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errorMsg}</p>
                )}
              </div>

              {/* Sticky Bottom CTA Bar inside Sheet */}
              <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200/80 dark:border-white/[0.08] bg-white/95 dark:bg-slate-900/95 flex items-center gap-3 shrink-0 rounded-b-none sm:rounded-b-3xl">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-4 py-2.5 text-sm font-medium rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={saving}
                  className="flex-1 min-h-[48px] px-5 py-2.5 text-sm font-semibold rounded-2xl bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-60 transition-colors shadow-sm"
                >
                  {saving ? 'Saving...' : editingAttempt ? 'Update Attempt' : `Save ${totalQ} MCQs`}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
