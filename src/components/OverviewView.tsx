import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpFromLine,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileSpreadsheet,
  Flame,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useStudyData } from '../context/StudyDataContext';
import { getSubjectById } from '../data/fmgeSubjects';
import { AttemptMode, McqAttempt } from '../types/fmge';
import { DailyPerformanceChart, ReadinessPanel, WeeklyGoalChart } from './Charts';
import { GoogleSignInButton } from './GoogleSignInButton';

interface OverviewViewProps {
  onOpenLogger: (mode?: AttemptMode, subjectId?: string) => void;
  onEditAttempt: (attempt: McqAttempt) => void;
  onNavigateTab: (tab: 'overview' | 'subjects' | 'logs' | 'leaderboard' | 'settings') => void;
}

const QUICK_LAUNCH_SUBJECTS = ['psm', 'medicine', 'surgery', 'obg', 'pathology'];
const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const OverviewView: React.FC<OverviewViewProps> = ({
  onOpenLogger,
  onEditAttempt,
  onNavigateTab,
}) => {
  const {
    user,
    needsSheetAuth,
    linkedSheet,
    hasUnsyncedChanges,
    isSyncing,
    syncError,
    attempts,
    customTags,
    analytics,
    settings,
    trendWindowDays,
    setTrendWindowDays,
    signInWithGoogle,
    createNewGoogleSheet,
    pushToGoogleSheet,
    loadSampleData,
  } = useStudyData();

  const [confirmOverviewSync, setConfirmOverviewSync] = useState(false);

  const recentAttempts = attempts.slice(0, 6);
  const dailyGoal = Math.max(1, settings.dailyMcqGoal);
  const goalProgress = Math.min(100, Math.round((analytics.todayMcqs / dailyGoal) * 100));
  const goalReached = analytics.todayMcqs >= dailyGoal;
  const extraMcqs = Math.max(0, analytics.todayMcqs - dailyGoal);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Quick-Use Smartphone Action & Daily Goal Progress Card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                Quick Log Today
              </h2>
              {goalReached && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Daily Goal Hit{extraMcqs > 0 ? ` (+${extraMcqs} bonus)` : ''}
                </motion.span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {analytics.todayMcqs} / {dailyGoal} MCQs logged today · {goalProgress}%
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenLogger('subject')}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs sm:text-sm font-medium hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Subject Drill
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenLogger('gt')}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Grand Test
            </motion.button>
          </div>
        </div>

        {/* Subtle Animated Daily MCQ Goal Progress Track */}
        <div
          role="progressbar"
          aria-label="Daily MCQ Goal Progress"
          aria-valuenow={goalProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="relative h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
        >
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: goalProgress / 100 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            style={{ transformOrigin: '0% 50%' }}
            className={`relative h-full w-full rounded-full transition-colors duration-300 ${
              goalReached
                ? 'bg-emerald-600 dark:bg-emerald-500'
                : 'bg-teal-600 dark:bg-teal-500'
            }`}
          >
            {goalReached && (
              <motion.div
                initial={{ x: '-100%', opacity: 0 }}
                animate={{ x: '220%', opacity: [0, 0.55, 0] }}
                transition={{ duration: 1.1, ease: 'easeOut', delay: 0.15 }}
                className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent"
              />
            )}
          </motion.div>
        </div>

        {/* Horizontal swipeable one-tap subject shortcuts */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 -mx-1 px-1">
          {QUICK_LAUNCH_SUBJECTS.map((id) => {
            const s = getSubjectById(id);
            return (
              <motion.button
                key={id}
                whileTap={{ scale: 0.96 }}
                onClick={() => onOpenLogger('subject', id)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-600 hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
              >
                + {s.shortName}
              </motion.button>
            );
          })}
          {attempts.length === 0 && (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={loadSampleData}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs font-medium text-teal-800 dark:text-teal-300 whitespace-nowrap shrink-0"
            >
              Preview Sample Week
            </motion.button>
          )}
        </div>
      </motion.div>

      {/* Google Account & Google Sheets Sync Strip */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: 0.02, ease: EASE_OUT }}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-900 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {needsSheetAuth
                ? 'Google Account & Sheets Sync'
                : linkedSheet
                  ? linkedSheet.title
                  : `Signed in as ${user?.displayName || user?.email || 'Google User'}`}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
              {syncError
                ? syncError
                : needsSheetAuth
                  ? 'Sign in with Google to store and sync your MCQs directly in your Google Sheet'
                  : linkedSheet
                    ? hasUnsyncedChanges
                      ? 'New local logs ready to sync to your Google Sheet'
                      : linkedSheet.lastSyncedAt
                        ? `Synced ${new Date(linkedSheet.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                        : 'Google Sheet connected'
                    : 'Create your free Google Spreadsheet database in Drive with one tap'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {needsSheetAuth ? (
            <GoogleSignInButton onClick={signInWithGoogle} label="Sign in with Google" />
          ) : !linkedSheet ? (
            <>
              <button
                type="button"
                onClick={() => createNewGoogleSheet('PulsePrep FMGE Tracker')}
                disabled={isSyncing}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {isSyncing ? 'Creating...' : 'Create Google Sheet'}
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('logs')}
                className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Link Existing
              </button>
            </>
          ) : (
            <>
              <a
                href={linkedSheet.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Open Sheet
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setConfirmOverviewSync(true)}
                disabled={isSyncing}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                {isSyncing ? 'Syncing...' : hasUnsyncedChanges ? 'Sync Changes' : 'Sync Sheet'}
              </button>
            </>
          )}
        </div>
      </motion.div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.03, ease: EASE_OUT }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Readiness</span>
            <Target className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {analytics.readiness.score}%
            </span>
            <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400 truncate">
              {attempts.length === 0 ? 'Ready' : analytics.readiness.tier}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            Proj. {analytics.readiness.projectedGtScore}/300
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.06, ease: EASE_OUT }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Net Score</span>
            <TrendingUp className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {analytics.overallNetPercent.toFixed(1)}%
            </span>
            <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 tabular-nums">
              Acc {analytics.overallRawAccuracy.toFixed(0)}%
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            {analytics.totalCorrect}C · {analytics.totalWrong}W · {analytics.totalSkipped}S
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.09, ease: EASE_OUT }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Today Goal</span>
            {goalReached ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <BookOpen className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            )}
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {analytics.todayMcqs}
            </span>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              / {dailyGoal}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: goalProgress / 100 }}
              transition={{ duration: 0.5, ease: EASE_OUT }}
              style={{ transformOrigin: '0% 50%' }}
              className={`h-full w-full rounded-full ${
                goalReached
                  ? 'bg-emerald-600 dark:bg-emerald-500'
                  : 'bg-teal-600 dark:bg-teal-500'
              }`}
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.12, ease: EASE_OUT }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Daily Streak</span>
            <Flame
              className={`w-4 h-4 ${
                analytics.goalStreakDays > 0
                  ? 'text-amber-500'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {analytics.goalStreakDays}d
            </span>
            <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 tabular-nums">
              Best {analytics.longestGoalStreakDays}d
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            {analytics.bestGtScore > 0
              ? `Best GT: ${analytics.bestGtScore}/300`
              : `${analytics.totalMcqs.toLocaleString()} Total Qs`}
          </p>
        </motion.div>
      </div>

      {/* Daily Streak Display + Weekly MCQ Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.04, ease: EASE_OUT }}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Daily Streak
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Consecutive days meeting your {dailyGoal}-MCQ goal
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-100 dark:border-amber-900 flex items-center justify-center shrink-0">
              <Flame
                className={`w-4.5 h-4.5 ${
                  analytics.goalStreakDays > 0
                    ? 'text-amber-500'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
                {analytics.goalStreakDays}
              </span>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {analytics.goalStreakDays === 1 ? 'consecutive day' : 'consecutive days'}
              </span>
            </div>

            <p
              className={`text-xs font-medium ${
                goalReached
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {goalReached
                ? `Today's ${dailyGoal}-MCQ goal is complete${analytics.goalStreakDays > 0 ? ' — streak secured!' : '!'}`
                : `${Math.max(0, dailyGoal - analytics.todayMcqs)} more MCQs today to ${analytics.goalStreakDays > 0 ? `reach ${analytics.goalStreakDays + 1}d streak` : 'start a 1d goal streak'}`}
            </p>
          </div>

          {/* 7-Day Goal Check-In Calendar Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Last 7 Days Goal Check-In</span>
              <span className="font-mono tabular-nums">
                {analytics.weeklyGoalDaysHit}/7 hit
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {analytics.weeklyDays.map((day) => (
                <div
                  key={day.date}
                  title={`${day.shortDate}: ${day.total} / ${dailyGoal} MCQs`}
                  className={`rounded-xl border px-1 py-2 flex flex-col items-center gap-1.5 transition-colors ${
                    day.goalMet
                      ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30'
                      : day.total > 0
                        ? 'border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20'
                        : 'border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30'
                  }`}
                >
                  <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 truncate max-w-full">
                    {day.weekday === 'Today' ? 'Today' : day.weekday.slice(0, 2)}
                  </span>
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                      day.goalMet
                        ? 'bg-emerald-600 text-white'
                        : day.total > 0
                          ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
                          : 'bg-slate-200/70 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {day.goalMet ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    ) : (
                      <span className="font-mono text-[9px] font-semibold tabular-nums">
                        {day.total > 0 ? `${day.goalPercent}%` : '—'}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300 tabular-nums">
                    {day.total > 0 ? day.total : '0'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Best Streak</div>
              <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {analytics.longestGoalStreakDays}d
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Any Study</div>
              <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {analytics.streakDays}d
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Weekly Avg</div>
              <div className="font-mono font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                {Math.round(analytics.weeklyMcqs / 7)}/d
              </div>
            </div>
          </div>
        </motion.div>

        <div className="lg:col-span-7 flex flex-col">
          <WeeklyGoalChart
            weeklyDays={analytics.weeklyDays}
            dailyMcqGoal={dailyGoal}
            weeklyMcqs={analytics.weeklyMcqs}
            prevWeekMcqs={analytics.prevWeekMcqs}
            weeklyMinutes={analytics.weeklyMinutes}
            weeklyNetPercent={analytics.weeklyNetPercent}
            weeklyGoalDaysHit={analytics.weeklyGoalDaysHit}
          />
        </div>
      </div>

      {/* Primary Visual Analytics Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        <div className="lg:col-span-5 flex flex-col">
          <ReadinessPanel
            readiness={analytics.readiness}
            totalMcqs={analytics.totalMcqs}
          />
        </div>
        <div className="lg:col-span-7 flex flex-col">
          <DailyPerformanceChart
            series={analytics.dailySeries}
            windowDays={trendWindowDays}
            onChangeWindow={setTrendWindowDays}
          />
        </div>
      </div>

      {/* Personalized Weak-Area Recommendations + Error Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Personalized Improvement Recommendations
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Based on subject accuracy, FMGE weightage, skips, and custom tags
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {analytics.recommendations.map((rec) => {
              const priorityColor =
                rec.priority === 'High Impact'
                  ? 'text-rose-700 dark:text-rose-400'
                  : rec.priority === 'Blind Spot'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-teal-700 dark:text-teal-400';

              return (
                <div key={rec.id} className="py-3.5 first:pt-1 last:pb-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${priorityColor}`}>{rec.priority}</span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{rec.category}</span>
                    </div>
                    <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                      {rec.metricLabel}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {rec.title}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {rec.rationale}
                  </p>
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    Next step: {rec.action}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Error Pattern Diagnostics
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Why marks are lost across sessions
              </p>
            </div>
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>

          {analytics.errorBreakdown.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add an error focus (Conceptual Gap, Fact Recall, Silly Mistake) when logging to spot patterns.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {analytics.errorBreakdown.map((eb) => (
                <div key={eb.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {eb.label}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {eb.count} {eb.count === 1 ? 'session' : 'sessions'} · {eb.totalMcqs} Qs
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{
                        width: `${Math.min(
                          100,
                          (eb.totalMcqs / Math.max(1, analytics.totalMcqs)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Weak tags: {analytics.tagStats.filter((t) => t.status === 'Weak').length}
            </span>
            <button
              onClick={() => onNavigateTab('subjects')}
              className="min-h-[40px] inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-400 hover:underline"
            >
              Inspect Subjects
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Attempts */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Logged Attempts
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tap any entry to update counts or tags
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('logs')}
            className="min-h-[40px] px-2 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
          >
            View All ({attempts.length})
          </button>
        </div>

        {recentAttempts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No MCQ attempts logged yet. Tap Subject Drill or Grand Test above to start.
          </div>
        ) : (
          <>
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {recentAttempts.map((a) => {
                const total = a.correct + a.wrong + a.skipped;
                const net = total > 0 ? (a.correct / total) * 100 : 0;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onEditAttempt(a)}
                    className="w-full min-h-[64px] px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 active:bg-slate-100 dark:active:bg-slate-800 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {a.subjectName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        <span className="font-mono">{a.date}</span>
                        {' · '}
                        <span>{a.correct}C / {a.wrong}W / {a.skipped}S</span>
                        {a.customTags.length > 0 ? ` · ${a.customTags[0]}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {net.toFixed(0)}%
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                    <th className="py-2.5 px-6">Date</th>
                    <th className="py-2.5 px-4">Subject / Mode</th>
                    <th className="py-2.5 px-4">Topics</th>
                    <th className="py-2.5 px-4 text-right">C / W / S</th>
                    <th className="py-2.5 px-6 text-right">Net %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {recentAttempts.map((a) => {
                    const total = a.correct + a.wrong + a.skipped;
                    const net = total > 0 ? (a.correct / total) * 100 : 0;
                    return (
                      <tr
                        key={a.id}
                        onClick={() => onEditAttempt(a)}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-6 font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {a.date}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {a.subjectName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {a.mode === 'gt' ? 'Grand Test' : 'Subject-Wise'}
                            {a.durationMinutes > 0 ? ` · ${a.durationMinutes}m` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                          {a.customTags.length > 0 ? a.customTags.join(' · ') : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap text-slate-700 dark:text-slate-300">
                          <span className="text-emerald-700 dark:text-emerald-400">{a.correct}</span>
                          {' / '}
                          <span className="text-rose-600 dark:text-rose-400">{a.wrong}</span>
                          {' / '}
                          <span className="text-amber-600 dark:text-amber-400">{a.skipped}</span>
                        </td>
                        <td className="py-3 px-6 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-slate-900 dark:text-slate-100">
                          {net.toFixed(1)}%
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

      {confirmOverviewSync && linkedSheet && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Sync to Google Sheet?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Update <strong>&ldquo;{linkedSheet.title}&rdquo;</strong> with{' '}
              <span className="font-mono font-semibold">{attempts.length}</span> attempt(s) and{' '}
              <span className="font-mono font-semibold">{customTags.length}</span> custom tag(s).
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOverviewSync(false)}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmOverviewSync(false);
                  await pushToGoogleSheet().catch(() => {});
                }}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-xl bg-teal-700 text-white hover:bg-teal-800"
              >
                Confirm & Sync
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
