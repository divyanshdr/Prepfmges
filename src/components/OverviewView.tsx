import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpFromLine,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Flame,
  History,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStudyData } from '../context/StudyDataContext';
import { getSubjectById } from '../data/fmgeSubjects';
import { getTodayStr } from '../lib/analytics';
import { getQuickSubjectIds, getRecentSubjectIds, recordRecentSubject } from '../lib/recentSubjects';
import { SubjectIconTile } from '../lib/subjectIcons';
import { AttemptMode, McqAttempt } from '../types/fmge';
import { DailyPerformanceChart, ReadinessPanel, WeeklyGoalChart } from './Charts';
import { GoogleAuthAlert } from './GoogleAuthAlert';
import { MilestoneTreasureCard } from './MilestoneTreasureCard';

interface OverviewViewProps {
  onOpenLogger: (mode?: AttemptMode, subjectId?: string, date?: string) => void;
  onEditAttempt: (attempt: McqAttempt) => void;
  onNavigateTab: (tab: 'overview' | 'subjects' | 'logs' | 'leaderboard' | 'settings') => void;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;
const CONFETTI_DATE_KEY = 'pulseprep-goal-confetti-date';

export const OverviewView: React.FC<OverviewViewProps> = ({
  onOpenLogger,
  onEditAttempt,
  onNavigateTab,
}) => {
  const {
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
    pushToGoogleSheet,
  } = useStudyData();

  const [confirmOverviewSync, setConfirmOverviewSync] = useState(false);
  const [selectedCheckInIdx, setSelectedCheckInIdx] = useState<number>(
    Math.max(0, analytics.weeklyDays.length - 1)
  );
  const confettiFiredRef = useRef(false);

  const recentAttempts = attempts.slice(0, 6);
  const dailyGoal = Math.max(1, settings.dailyMcqGoal);
  const goalProgress = Math.min(100, Math.round((analytics.todayMcqs / dailyGoal) * 100));
  const goalReached = analytics.todayMcqs >= dailyGoal;
  const extraMcqs = Math.max(0, analytics.todayMcqs - dailyGoal);

  const triggerGoalConfetti = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const colors = ['#0f766e', '#10b981', '#f59e0b', '#0284c7'];
    confetti({
      particleCount: 55,
      spread: 68,
      origin: { y: 0.32 },
      colors,
      disableForReducedMotion: true,
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 35,
        angle: 60,
        spread: 52,
        origin: { x: 0.15, y: 0.45 },
        colors,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 35,
        angle: 120,
        spread: 52,
        origin: { x: 0.85, y: 0.45 },
        colors,
        disableForReducedMotion: true,
      });
    }, 180);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const today = getTodayStr();
    if (!goalReached) {
      confettiFiredRef.current = false;
      if (localStorage.getItem(CONFETTI_DATE_KEY) === today) {
        localStorage.removeItem(CONFETTI_DATE_KEY);
      }
      return;
    }

    const alreadyCelebratedToday = localStorage.getItem(CONFETTI_DATE_KEY) === today;
    if (!alreadyCelebratedToday && !confettiFiredRef.current) {
      confettiFiredRef.current = true;
      localStorage.setItem(CONFETTI_DATE_KEY, today);
      triggerGoalConfetti();
    }
  }, [goalReached, triggerGoalConfetti]);

  const recentIds = useMemo(() => getRecentSubjectIds(attempts, 3), [attempts]);
  const quickLaunchSubjects = useMemo(
    () => getQuickSubjectIds(attempts, undefined, 6),
    [attempts]
  );

  const selectedCheckInDay =
    analytics.weeklyDays[selectedCheckInIdx] ??
    analytics.weeklyDays[analytics.weeklyDays.length - 1];

  const handleQuickSubjectLaunch = (id: string) => {
    recordRecentSubject(id);
    onOpenLogger('subject', id);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {syncError && <GoogleAuthAlert error={syncError} />}

      {/* Quick Log Today & Daily Goal Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        className="apple-card rounded-3xl p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                Today&apos;s Goal
              </h2>
              {goalReached && (
                <motion.button
                  type="button"
                  onClick={triggerGoalConfetti}
                  title="Celebrate daily goal"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Goal Hit{extraMcqs > 0 ? ` (+${extraMcqs})` : ''}
                </motion.button>
              )}
              {linkedSheet && hasUnsyncedChanges && (
                <button
                  type="button"
                  onClick={() => setConfirmOverviewSync(true)}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                >
                  <ArrowUpFromLine className="w-3 h-3" />
                  {isSyncing ? 'Syncing...' : 'Sync Sheet'}
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {analytics.todayMcqs} / {dailyGoal} MCQs · {goalProgress}%
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenLogger('subject', recentIds[0])}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-2xl bg-teal-700 text-white text-xs sm:text-sm font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap shadow-xs"
            >
              <Plus className="w-4 h-4" />
              Subject Drill
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenLogger('gt')}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Grand Test
            </motion.button>
          </div>
        </div>

        {/* Animated Daily MCQ Goal Progress Track */}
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
            transition={{ duration: 0.6, ease: EASE_OUT }}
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

        {/* One-tap Subject Shortcuts (Recent Recall first) */}
        <div className="space-y-1.5">
          {recentIds.length > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <History className="w-3 h-3 text-teal-700 dark:text-teal-400" />
              <span>Recent &amp; Quick Recall</span>
            </div>
          )}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
            {quickLaunchSubjects.map((id) => {
              const s = getSubjectById(id);
              const isRecent = recentIds.includes(id);
              return (
                <motion.button
                  key={id}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleQuickSubjectLaunch(id)}
                  className={`min-h-[42px] pl-1.5 pr-3 py-1.5 rounded-2xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                    isRecent
                      ? 'bg-teal-50/70 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800/80 text-teal-900 dark:text-teal-200 hover:border-teal-600'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-teal-600 hover:text-teal-700 dark:hover:text-teal-300'
                  }`}
                >
                  <SubjectIconTile subjectId={id} size="xs" />
                  <span>{s.shortName}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2, delay: 0.03, ease: EASE_OUT }}
          className="apple-card rounded-3xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Readiness</span>
            <span className="w-7 h-7 rounded-xl bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center">
              <Target className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {analytics.readiness.score}%
            </span>
            <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400 truncate">
              {attempts.length === 0 ? 'Awaiting' : analytics.readiness.tier}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            Proj. {analytics.readiness.projectedGtScore}/300
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2, delay: 0.06, ease: EASE_OUT }}
          className="apple-card rounded-3xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Net Score</span>
            <span className="w-7 h-7 rounded-xl bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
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
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2, delay: 0.09, ease: EASE_OUT }}
          className="apple-card rounded-3xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Solved</span>
            <span className="w-7 h-7 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {analytics.totalMcqs.toLocaleString()}
            </span>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {analytics.gtCount} GT
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            {analytics.bestGtScore > 0 ? `Best GT: ${analytics.bestGtScore}/300` : `${analytics.weeklyMcqs} this week`}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -2 }}
          transition={{ duration: 0.2, delay: 0.12, ease: EASE_OUT }}
          className="apple-card rounded-3xl p-4 sm:p-5"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Daily Streak</span>
            <span className="w-7 h-7 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center">
              <Flame
                className={`w-4 h-4 ${
                  analytics.goalStreakDays > 0
                    ? 'text-amber-500'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {analytics.goalStreakDays}d
            </span>
            <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 tabular-nums">
              Best {analytics.longestGoalStreakDays}d
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            {analytics.weeklyGoalDaysHit}/7 days hit this week
          </p>
        </motion.div>
      </div>

      {/* Daily Streak Display + Weekly MCQ Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.04, ease: EASE_OUT }}
          className="lg:col-span-5 apple-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Daily Streak
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                Goal: {dailyGoal} MCQs/day
              </p>
            </div>
            <motion.div
              animate={
                analytics.goalStreakDays > 0
                  ? { scale: [1, 1.08, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/50 ring-1 ring-amber-200/70 dark:ring-amber-900 flex items-center justify-center shrink-0"
            >
              <Flame
                className={`w-5 h-5 ${
                  analytics.goalStreakDays > 0
                    ? 'text-amber-500'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
            </motion.div>
          </div>

          <div className="space-y-1.5">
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
                ? `Goal secured today`
                : `${Math.max(0, dailyGoal - analytics.todayMcqs)} MCQs left for today`}
            </p>
          </div>

          {/* Interactive 7-Day Goal Check-In Calendar Strip */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Last 7 Days</span>
              <span className="font-mono tabular-nums">
                {analytics.weeklyGoalDaysHit}/7 hit
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {analytics.weeklyDays.map((day, idx) => {
                const isSelected = idx === selectedCheckInIdx;
                return (
                  <motion.button
                    key={day.date}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setSelectedCheckInIdx(idx)}
                    title={`${day.shortDate}: ${day.total} / ${dailyGoal} MCQs`}
                    className={`rounded-2xl border px-1 py-2 flex flex-col items-center gap-1.5 transition-all ${
                      isSelected ? 'ring-2 ring-teal-600 border-teal-600' : ''
                    } ${
                      day.goalMet
                        ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/80 dark:bg-emerald-950/35'
                        : day.total > 0
                          ? 'border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/20'
                          : 'border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35'
                    }`}
                  >
                    <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400 truncate max-w-full">
                      {day.weekday === 'Today' ? 'Today' : day.weekday.slice(0, 2)}
                    </span>
                    <div
                      className={`w-6 h-6 rounded-xl flex items-center justify-center ${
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
                  </motion.button>
                );
              })}
            </div>

            {selectedCheckInDay && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedCheckInDay.date}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 font-mono tabular-nums text-slate-600 dark:text-slate-300 truncate">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {selectedCheckInDay.weekday} ({selectedCheckInDay.shortDate})
                    </span>
                    {' · '}
                    {selectedCheckInDay.total > 0
                      ? `${selectedCheckInDay.correct}C/${selectedCheckInDay.wrong}W · ${selectedCheckInDay.netPercent.toFixed(0)}%`
                      : '0 logged'}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenLogger('subject', recentIds[0], selectedCheckInDay.date)
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    Log day
                  </button>
                </motion.div>
              </AnimatePresence>
            )}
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

      {/* Interactive Milestone Treasure Vault */}
      <MilestoneTreasureCard analytics={analytics} onPracticeNow={onOpenLogger} />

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

      {/* Recommendations + Error Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        <div className="lg:col-span-8 apple-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Study Focus Recommendations
            </h3>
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
                    Next: {rec.action}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 apple-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Error Patterns
            </h3>
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>

          {analytics.errorBreakdown.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No error tags recorded yet.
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
                      {eb.count}x · {eb.totalMcqs} Qs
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
              Subjects
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Attempts */}
      <div className="apple-card rounded-3xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Recent Attempts
          </h3>
          <button
            onClick={() => onNavigateTab('logs')}
            className="min-h-[40px] px-2 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
          >
            View All ({attempts.length})
          </button>
        </div>

        {recentAttempts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No attempts logged yet. Tap Subject Drill or Grand Test above to begin.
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
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <SubjectIconTile subjectId={a.subjectId} size="sm" />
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
                          <div className="flex items-center gap-2.5">
                            <SubjectIconTile subjectId={a.subjectId} size="xs" />
                            <div>
                              <div className="font-medium text-slate-900 dark:text-slate-100">
                                {a.subjectName}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {a.mode === 'gt' ? 'Grand Test' : 'Subject-Wise'}
                                {a.durationMinutes > 0 ? ` · ${a.durationMinutes}m` : ''}
                              </div>
                            </div>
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
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-sm p-0 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl"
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
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmOverviewSync(false);
                  await pushToGoogleSheet().catch(() => {});
                }}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-2xl bg-teal-700 text-white hover:bg-teal-800"
              >
                Confirm &amp; Sync
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
