import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { FMGE_SUBJECTS } from '../data/fmgeSubjects';
import { useStudyData } from '../context/StudyDataContext';
import { SubjectIconTile } from '../lib/subjectIcons';
import { SubjectMasteryBars } from './Charts';

export const SubjectsAndTagsView: React.FC = () => {
  const { analytics, customTags, addCustomTag, deleteCustomTag } = useStudyData();
  const [phaseFilter, setPhaseFilter] = useState<'All' | 'Pre-Clinical' | 'Para-Clinical' | 'Clinical'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [newTagSubject, setNewTagSubject] = useState('');

  const filteredSubjects = useMemo(() => {
    return analytics.subjectStats.filter((s) => {
      if (phaseFilter !== 'All' && s.subject.phase !== phaseFilter) return false;
      if (
        searchTerm.trim() &&
        !s.subject.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !s.subject.shortName.toLowerCase().includes(searchTerm.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [analytics.subjectStats, phaseFilter, searchTerm]);

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    await addCustomTag(newTagName, newTagSubject);
    setNewTagName('');
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <SubjectMasteryBars subjectStats={analytics.subjectStats} />

      {/* 19-Subject FMGE Mastery */}
      <div className="apple-card rounded-3xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              19-Subject FMGE Blueprint
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              300-mark distribution across Pre-Clinical, Para-Clinical, and Clinical
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
              {(['All', 'Pre-Clinical', 'Para-Clinical', 'Clinical'] as const).map((phase) => {
                const active = phaseFilter === phase;
                return (
                  <button
                    key={phase}
                    onClick={() => setPhaseFilter(phase)}
                    className={`relative min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="subject-phase-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{phase}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter subjects..."
                className="w-full sm:w-48 min-h-[42px] pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>
        </div>

        {/* Mobile Tap Cards */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {filteredSubjects.map((item) => {
            const statusClass =
              item.status === 'Strong'
                ? 'text-emerald-700 dark:text-emerald-400'
                : item.status === 'Stable'
                  ? 'text-teal-700 dark:text-teal-400'
                  : item.status === 'Weak'
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-slate-400 dark:text-slate-500';
            return (
              <div key={item.subject.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <SubjectIconTile subjectId={item.subject.id} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.subject.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      {item.subject.phase} · {item.subject.examWeightage}m ·{' '}
                      {item.total > 0 ? `${item.correct}C/${item.wrong}W/${item.skipped}S` : '0 Qs'}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {item.total > 0 ? `${item.netPercent.toFixed(1)}%` : '—'}
                  </div>
                  <div className={`text-[11px] font-semibold ${statusClass}`}>{item.status}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                <th className="py-2.5 px-6">Subject</th>
                <th className="py-2.5 px-4">Phase · Weight</th>
                <th className="py-2.5 px-4 text-right">Total MCQs</th>
                <th className="py-2.5 px-4 text-right">C / W / S</th>
                <th className="py-2.5 px-4 text-right">Attempt Acc</th>
                <th className="py-2.5 px-4 text-right">Net Score</th>
                <th className="py-2.5 px-4 text-right">Skip Rate</th>
                <th className="py-2.5 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredSubjects.map((item) => {
                const statusClass =
                  item.status === 'Strong'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : item.status === 'Stable'
                      ? 'text-teal-700 dark:text-teal-400'
                      : item.status === 'Weak'
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-slate-400 dark:text-slate-500';

                return (
                  <tr
                    key={item.subject.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-6 font-medium text-slate-900 dark:text-slate-100">
                      <div className="flex items-center gap-2.5">
                        <SubjectIconTile subjectId={item.subject.id} size="xs" />
                        <span>{item.subject.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {item.subject.phase} · <span className="font-mono">{item.subject.examWeightage}m</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {item.total}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap text-slate-600 dark:text-slate-400">
                      {item.total > 0 ? `${item.correct} / ${item.wrong} / ${item.skipped}` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {item.total > 0 ? `${item.rawAccuracy.toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {item.total > 0 ? `${item.netPercent.toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {item.total > 0 ? `${item.skipRate.toFixed(1)}%` : '—'}
                    </td>
                    <td className={`py-3 px-6 text-right font-semibold whitespace-nowrap ${statusClass}`}>
                      {item.status}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Topic Tags Manager & Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-5 apple-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Custom Topic Tags Library
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Create custom topic tags to isolate sub-topic weaknesses
            </p>
          </div>

          <form onSubmit={handleCreateTag} className="space-y-3">
            <input
              type="text"
              maxLength={40}
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="New tag name (e.g. Renal Tubular Acidosis)"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <div className="flex gap-2">
              <select
                value={newTagSubject}
                onChange={(e) => setNewTagSubject(e.target.value)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">All / Cross-Subject Tag</option>
                {FMGE_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Tag
              </button>
            </div>
          </form>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            {customTags.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                No custom tags saved yet. Add one above or select starter tags when logging an attempt.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                {customTags.map((t) => {
                  const subjName =
                    FMGE_SUBJECTS.find((s) => s.id === t.subjectId)?.shortName || 'Cross-Subject';
                  return (
                    <div key={t.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-medium text-slate-900 dark:text-slate-100 truncate block">
                          {t.name}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {subjName}
                        </span>
                      </div>
                      <button
                        onClick={() => deleteCustomTag(t.id)}
                        aria-label={`Delete tag ${t.name}`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 apple-card rounded-3xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Topic Tag Performance Analysis
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Sorted from weakest to strongest micro-topics
            </p>
          </div>

          {analytics.tagStats.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Tag your daily MCQ sessions to see granular topic accuracy and skip diagnostics here.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {analytics.tagStats.map((t) => {
                const statusTone =
                  t.status === 'Strong'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : t.status === 'Stable'
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-rose-700 dark:text-rose-400';
                return (
                  <div
                    key={t.tagName}
                    className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {t.tagName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {t.attemptsCount} sessions · {t.total} MCQs · {t.subjectsUsed.join(' · ')}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {t.netPercent.toFixed(1)}%
                      </div>
                      <div className={`text-[11px] font-semibold ${statusTone}`}>{t.status}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
