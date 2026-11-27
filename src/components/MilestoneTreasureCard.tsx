import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Gem,
  Lock,
  Play,
  Shield,
  Trophy,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AnalyticsSummary, AttemptMode } from '../types/fmge';

interface MilestoneTreasureCardProps {
  analytics: AnalyticsSummary;
  onPracticeNow: (mode?: AttemptMode, subjectId?: string) => void;
}

interface TreasureMilestone {
  id: string;
  title: string;
  tierLabel: string;
  requirement: string;
  rewardPoints: number;
  current: number;
  target: number;
  unit: string;
  unlocked: boolean;
  icon: React.ComponentType<{ className?: string }>;
  toneBg: string;
  toneText: string;
  toneRing: string;
  practiceMode: AttemptMode;
  practiceSubjectId?: string;
}

const CLAIMED_STORAGE_KEY = 'pulseprep-claimed-treasures';
const EASE_OUT = [0.16, 1, 0.3, 1] as const;

function readClaimedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CLAIMED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const MilestoneTreasureCard: React.FC<MilestoneTreasureCardProps> = ({
  analytics,
  onPracticeNow,
}) => {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [claimedIds, setClaimedIds] = useState<string[]>(readClaimedIds);
  const [selectedId, setSelectedId] = useState<string>('first-pulse');
  const [justOpenedId, setJustOpenedId] = useState<string | null>(null);

  const testedSubjectsCount = useMemo(
    () => analytics.subjectStats.filter((s) => s.total > 0).length,
    [analytics.subjectStats]
  );

  const bestStreak = Math.max(analytics.goalStreakDays, analytics.longestGoalStreakDays);
  const passBenchmark = Math.max(
    analytics.bestGtScore,
    analytics.totalMcqs >= 150 ? analytics.readiness.projectedGtScore : 0
  );

  const treasures: TreasureMilestone[] = useMemo(
    () => [
      {
        id: 'first-pulse',
        title: 'First Pulse Compass',
        tierLabel: 'Bronze Tier',
        requirement: 'Log 100 cumulative MCQs',
        rewardPoints: 100,
        current: Math.min(100, analytics.totalMcqs),
        target: 100,
        unit: 'MCQs',
        unlocked: analytics.totalMcqs >= 100,
        icon: Compass,
        toneBg: 'bg-amber-50 dark:bg-amber-950/50',
        toneText: 'text-amber-700 dark:text-amber-400',
        toneRing: 'ring-amber-200 dark:ring-amber-800/70',
        practiceMode: 'subject',
      },
      {
        id: 'three-day-torch',
        title: '3-Day Spark Torch',
        tierLabel: 'Amber Tier',
        requirement: 'Hit your daily MCQ goal 3 days in a row',
        rewardPoints: 150,
        current: Math.min(3, bestStreak),
        target: 3,
        unit: 'days',
        unlocked: bestStreak >= 3,
        icon: Flame,
        toneBg: 'bg-orange-50 dark:bg-orange-950/50',
        toneText: 'text-orange-600 dark:text-orange-400',
        toneRing: 'ring-orange-200 dark:ring-orange-800/70',
        practiceMode: 'subject',
      },
      {
        id: 'subject-astrolabe',
        title: '5-Subject Explorer',
        tierLabel: 'Teal Tier',
        requirement: 'Practice at least 5 of the 19 FMGE subjects',
        rewardPoints: 200,
        current: Math.min(5, testedSubjectsCount),
        target: 5,
        unit: 'subjects',
        unlocked: testedSubjectsCount >= 5,
        icon: Zap,
        toneBg: 'bg-teal-50 dark:bg-teal-950/50',
        toneText: 'text-teal-700 dark:text-teal-400',
        toneRing: 'ring-teal-200 dark:ring-teal-800/70',
        practiceMode: 'subject',
      },
      {
        id: 'half-k-shield',
        title: '500 MCQ Shield',
        tierLabel: 'Silver Tier',
        requirement: 'Complete 500 total practice MCQs',
        rewardPoints: 300,
        current: Math.min(500, analytics.totalMcqs),
        target: 500,
        unit: 'MCQs',
        unlocked: analytics.totalMcqs >= 500,
        icon: Shield,
        toneBg: 'bg-sky-50 dark:bg-sky-950/50',
        toneText: 'text-sky-700 dark:text-sky-400',
        toneRing: 'ring-sky-200 dark:ring-sky-800/70',
        practiceMode: 'subject',
      },
      {
        id: 'pass-crown',
        title: '150+ Pass Crown',
        tierLabel: 'Emerald Tier',
        requirement: 'Reach 150/300 GT score or projected readiness',
        rewardPoints: 400,
        current: Math.min(150, passBenchmark),
        target: 150,
        unit: 'marks',
        unlocked: passBenchmark >= 150,
        icon: Crown,
        toneBg: 'bg-emerald-50 dark:bg-emerald-950/50',
        toneText: 'text-emerald-700 dark:text-emerald-400',
        toneRing: 'ring-emerald-200 dark:ring-emerald-800/70',
        practiceMode: 'gt',
      },
      {
        id: 'iron-week',
        title: '7-Day Iron Flame',
        tierLabel: 'Gold Tier',
        requirement: 'Sustain a 7-day consecutive goal streak',
        rewardPoints: 450,
        current: Math.min(7, bestStreak),
        target: 7,
        unit: 'days',
        unlocked: bestStreak >= 7,
        icon: Award,
        toneBg: 'bg-yellow-50 dark:bg-yellow-950/50',
        toneText: 'text-yellow-700 dark:text-yellow-400',
        toneRing: 'ring-yellow-200 dark:ring-yellow-800/70',
        practiceMode: 'subject',
      },
      {
        id: 'clinical-sapphire',
        title: '12-Subject Sapphire',
        tierLabel: 'Sapphire Tier',
        requirement: 'Log 1,500+ MCQs across 12+ subjects',
        rewardPoints: 600,
        current: Math.min(1500, analytics.totalMcqs),
        target: 1500,
        unit: 'MCQs',
        unlocked: analytics.totalMcqs >= 1500 && testedSubjectsCount >= 12,
        icon: Gem,
        toneBg: 'bg-indigo-50 dark:bg-indigo-950/50',
        toneText: 'text-indigo-700 dark:text-indigo-400',
        toneRing: 'ring-indigo-200 dark:ring-indigo-800/70',
        practiceMode: 'subject',
      },
      {
        id: 'laureate-reliquary',
        title: 'FMGE Laureate Chest',
        tierLabel: 'Diamond Tier',
        requirement: 'Log 2,500+ MCQs & 180+/300 GT mark',
        rewardPoints: 800,
        current: Math.min(2500, analytics.totalMcqs),
        target: 2500,
        unit: 'MCQs',
        unlocked: analytics.totalMcqs >= 2500 && passBenchmark >= 180,
        icon: Trophy,
        toneBg: 'bg-cyan-50 dark:bg-cyan-950/50',
        toneText: 'text-cyan-700 dark:text-cyan-400',
        toneRing: 'ring-cyan-200 dark:ring-cyan-800/70',
        practiceMode: 'gt',
      },
    ],
    [analytics.totalMcqs, bestStreak, passBenchmark, testedSubjectsCount]
  );

  const unlockedCount = treasures.filter((t) => t.unlocked).length;
  const readyToOpenCount = treasures.filter(
    (t) => t.unlocked && !claimedIds.includes(t.id)
  ).length;
  const totalPointsEarned = treasures
    .filter((t) => t.unlocked && claimedIds.includes(t.id))
    .reduce((sum, t) => sum + t.rewardPoints, 0);

  const rankTitle =
    unlockedCount >= 7
      ? 'FMGE Laureate'
      : unlockedCount >= 5
        ? 'Senior Resident'
        : unlockedCount >= 2
          ? 'Ward Tactician'
          : 'Intern Initiate';

  const visibleTreasures = useMemo(() => {
    if (filter === 'unlocked') return treasures.filter((t) => t.unlocked);
    if (filter === 'locked') return treasures.filter((t) => !t.unlocked);
    return treasures;
  }, [filter, treasures]);

  const activeTreasure =
    treasures.find((t) => t.id === selectedId) ?? visibleTreasures[0] ?? treasures[0];

  const handleSelectOrClaim = (item: TreasureMilestone) => {
    setSelectedId(item.id);
    if (item.unlocked && !claimedIds.includes(item.id)) {
      const next = Array.from(new Set([...claimedIds, item.id]));
      setClaimedIds(next);
      setJustOpenedId(item.id);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(CLAIMED_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      }
      window.setTimeout(() => {
        setJustOpenedId((cur) => (cur === item.id ? null : cur));
      }, 1400);
    }
  };

  const activePct = Math.min(
    100,
    Math.round((activeTreasure.current / Math.max(1, activeTreasure.target)) * 100)
  );
  const activeClaimed = activeTreasure.unlocked && claimedIds.includes(activeTreasure.id);

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
      className="apple-card rounded-3xl p-5 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 ring-1 ring-amber-200/80 dark:ring-amber-800/70 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Milestone Treasure Vault
              </h3>
              {readyToOpenCount > 0 && (
                <motion.span
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-xs font-semibold text-amber-700 dark:text-amber-300"
                >
                  · {readyToOpenCount} ready to open
                </motion.span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
              {rankTitle} · {unlockedCount}/{treasures.length} unlocked · {totalPointsEarned} XP collected
            </p>
          </div>
        </div>

        {/* Interactive Segmented Filter */}
        <div className="relative flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800/90 rounded-xl self-start sm:self-auto">
          {(
            [
              { id: 'all', label: `All (${treasures.length})` },
              { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
              { id: 'locked', label: `Next Up (${treasures.length - unlockedCount})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="treasure-filter-pill"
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

      {/* Vault Overall Progress Strip */}
      <div className="space-y-1.5">
        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: unlockedCount / treasures.length }}
            transition={{ type: 'spring', stiffness: 180, damping: 24 }}
            style={{ transformOrigin: '0% 50%' }}
            className="h-full w-full rounded-full bg-gradient-to-r from-teal-600 via-emerald-500 to-amber-500"
          />
        </div>
      </div>

      {/* Interactive Treasure Grid */}
      {visibleTreasures.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          {filter === 'unlocked'
            ? 'No treasures unlocked yet — log 100 MCQs or hit a 3-day streak to open your first chest.'
            : 'Every FMGE treasure has been unlocked! Outstanding consistency.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          {visibleTreasures.map((item, idx) => {
            const Icon = item.icon;
            const isSelected = activeTreasure.id === item.id;
            const isClaimed = item.unlocked && claimedIds.includes(item.id);
            const isReadyToOpen = item.unlocked && !isClaimed;
            const pct = Math.min(
              100,
              Math.round((item.current / Math.max(1, item.target)) * 100)
            );

            return (
              <motion.button
                key={item.id}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.025, ease: EASE_OUT }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => handleSelectOrClaim(item)}
                className={`relative text-left p-3.5 rounded-2xl border transition-colors flex flex-col justify-between gap-2.5 min-h-[116px] ${
                  isSelected
                    ? 'bg-slate-50 dark:bg-slate-800/80 border-teal-600 ring-1 ring-teal-600/80'
                    : item.unlocked
                      ? 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-600'
                      : 'bg-slate-50/70 dark:bg-slate-800/30 border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-9 h-9 rounded-xl ring-1 flex items-center justify-center shrink-0 ${
                      item.unlocked
                        ? `${item.toneBg} ${item.toneText} ${item.toneRing}`
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 ring-slate-200 dark:ring-slate-700'
                    }`}
                  >
                    {item.unlocked ? (
                      <Icon className="w-4.5 h-4.5" />
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                  </div>

                  <span className="font-mono text-[10px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    +{item.rewardPoints} XP
                  </span>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-1">
                    {item.title}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums mt-0.5 text-slate-500 dark:text-slate-400">
                    {isReadyToOpen ? (
                      <span className="text-amber-600 dark:text-amber-400 font-semibold">
                        Tap to open chest
                      </span>
                    ) : isClaimed ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Collected
                      </span>
                    ) : (
                      `${item.current}/${item.target} ${item.unit}`
                    )}
                  </div>
                </div>

                <div className="h-1 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.unlocked
                        ? 'bg-emerald-500'
                        : 'bg-teal-600/70 dark:bg-teal-500/70'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Selected Treasure Inspector Drawer */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTreasure.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <motion.div
              animate={
                justOpenedId === activeTreasure.id
                  ? { rotate: [0, -10, 10, -6, 0], scale: [1, 1.18, 1] }
                  : { rotate: 0, scale: 1 }
              }
              transition={{ duration: 0.5, ease: EASE_OUT }}
              className={`w-11 h-11 rounded-2xl ring-1 flex items-center justify-center shrink-0 ${
                activeTreasure.unlocked
                  ? `${activeTreasure.toneBg} ${activeTreasure.toneText} ${activeTreasure.toneRing}`
                  : 'bg-white dark:bg-slate-900 text-slate-400 ring-slate-200 dark:ring-slate-700'
              }`}
            >
              <activeTreasure.icon className="w-5 h-5" />
            </motion.div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeTreasure.title}
                </span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  {activeTreasure.tierLabel}
                </span>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-teal-700 dark:text-teal-400 font-medium">
                  {activePct}% ({activeTreasure.current}/{activeTreasure.target} {activeTreasure.unit})
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {activeTreasure.requirement} · Reward: {activeTreasure.rewardPoints} XP
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            {activeTreasure.unlocked && !activeClaimed ? (
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => handleSelectOrClaim(activeTreasure)}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 transition-colors whitespace-nowrap shadow-xs"
              >
                <Trophy className="w-3.5 h-3.5" />
                Open Treasure (+{activeTreasure.rewardPoints} XP)
              </motion.button>
            ) : activeClaimed ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                <CheckCircle2 className="w-4 h-4" />
                {justOpenedId === activeTreasure.id
                  ? `Treasure Opened! +${activeTreasure.rewardPoints} XP`
                  : 'Treasure Collected'}
              </span>
            ) : (
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() =>
                  onPracticeNow(activeTreasure.practiceMode, activeTreasure.practiceSubjectId)
                }
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                Practice Toward Goal
              </motion.button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </motion.section>
  );
};
