import React, { useMemo, useState } from 'react';
import { Award, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { useStudyData } from '../context/StudyDataContext';
import { GoogleAuthAlert } from './GoogleAuthAlert';
import { GoogleSignInButton } from './GoogleSignInButton';

type SortMetric = 'readinessScore' | 'weeklyMcqs' | 'bestGtScore' | 'avgAccuracy';

export const LeaderboardView: React.FC = () => {
  const { user, syncError, leaderboard, analytics, settings, updateSettings, signInWithGoogle } =
    useStudyData();
  const [sortBy, setSortBy] = useState<SortMetric>('readinessScore');

  const sortedEntries = useMemo(() => {
    return [...leaderboard].sort((a, b) => b[sortBy] - a[sortBy]);
  }, [leaderboard, sortBy]);

  const myRank = useMemo(() => {
    if (!user) return null;
    const idx = sortedEntries.findIndex((e) => e.userId === user.uid);
    return idx >= 0 ? idx + 1 : null;
  }, [sortedEntries, user]);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Personal Benchmark Card */}
      <div className="apple-card rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              FMGE Peer Readiness Leaderboard
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Compare readiness rate, weekly MCQ pace, and GT scores. Only display name and aggregate metrics are shared when opted in.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4 shrink-0">
          <div className="text-left lg:text-right font-mono tabular-nums">
            <div className="text-xs text-slate-500 dark:text-slate-400">Your Readiness</div>
            <div className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {analytics.readiness.score}%
              {myRank !== null ? ` · #${myRank}` : ''}
            </div>
          </div>

          {user ? (
            <label className="min-h-[44px] inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.leaderboardOptIn}
                onChange={(e) => updateSettings({ leaderboardOptIn: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              Publish my rank
            </label>
          ) : (
            <GoogleSignInButton onClick={signInWithGoogle} label="Sign in to Join" />
          )}
        </div>
      </div>

      <GoogleAuthAlert error={syncError} />

      {/* Leaderboard */}
      <div className="apple-card rounded-3xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Award className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span>Ranked by selected metric</span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
            {(
              [
                { id: 'readinessScore', label: 'Readiness' },
                { id: 'weeklyMcqs', label: 'Weekly' },
                { id: 'bestGtScore', label: 'Best GT' },
                { id: 'avgAccuracy', label: 'Net %' },
              ] as const
            ).map((tab) => {
              const active = sortBy === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSortBy(tab.id)}
                  className={`relative flex-1 sm:flex-none min-h-[38px] px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="leaderboard-sort-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {!user ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Sign in with Google to view live peer standings and optionally share your readiness score.
            </p>
            <div className="flex justify-center">
              <GoogleSignInButton onClick={signInWithGoogle} />
            </div>
          </div>
        ) : sortedEntries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Log your first MCQ attempt with &ldquo;Publish my rank&rdquo; enabled to appear here.
          </div>
        ) : (
          <>
            {/* Mobile List */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {sortedEntries.map((entry, idx) => {
                const isMe = entry.userId === user.uid;
                return (
                  <div
                    key={entry.userId}
                    className={`px-5 py-3.5 flex items-center justify-between gap-3 ${
                      isMe ? 'bg-teal-50/60 dark:bg-teal-950/30' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-sm font-semibold text-slate-500 dark:text-slate-400 w-7 shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {entry.displayName} {isMe ? '(You)' : ''}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                          {entry.weeklyMcqs} wk · GT {entry.bestGtScore > 0 ? entry.bestGtScore : '—'} · {entry.streakDays}d
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                        {entry.readinessScore.toFixed(0)}%
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {entry.avgAccuracy.toFixed(0)}% net
                      </div>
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
                    <th className="py-2.5 px-6">Rank</th>
                    <th className="py-2.5 px-4">Aspirant · Target Session</th>
                    <th className="py-2.5 px-4 text-right">Readiness</th>
                    <th className="py-2.5 px-4 text-right">Net %</th>
                    <th className="py-2.5 px-4 text-right">Best GT</th>
                    <th className="py-2.5 px-4 text-right">Weekly MCQs</th>
                    <th className="py-2.5 px-6 text-right">Streak</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {sortedEntries.map((entry, idx) => {
                    const isMe = entry.userId === user.uid;
                    return (
                      <tr
                        key={entry.userId}
                        className={
                          isMe
                            ? 'bg-teal-50/60 dark:bg-teal-950/30 font-medium'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }
                      >
                        <td className="py-3 px-6 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          #{idx + 1}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {entry.displayName} {isMe ? '(You)' : ''}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {entry.examSession} · {entry.totalMcqs.toLocaleString()} total Qs
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                          {entry.readinessScore.toFixed(0)}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {entry.avgAccuracy.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {entry.bestGtScore > 0 ? `${entry.bestGtScore}/300` : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {entry.weeklyMcqs.toLocaleString()}
                        </td>
                        <td className="py-3 px-6 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {entry.streakDays}d
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
