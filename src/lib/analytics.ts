import {
  FMGE_PASSING_SCORE,
  FMGE_SUBJECTS,
  FMGE_TOTAL_MARKS,
} from '../data/fmgeSubjects';
import {
  AnalyticsSummary,
  DailySeriesPoint,
  ErrorFocusType,
  McqAttempt,
  ReadinessBreakdown,
  ReadinessTier,
  RecommendationItem,
  SubjectStats,
  TagStats,
  UserSettings,
  WeeklyDayPoint,
} from '../types/fmge';

export function formatLocalDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayStr(): string {
  return formatLocalDate(new Date());
}

export function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00`);
  const b = new Date(`${dateB}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function calculateStreak(attempts: McqAttempt[]): number {
  if (attempts.length === 0) return 0;
  const activeDates = new Set(attempts.map((a) => a.date));
  const today = getTodayStr();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = formatLocalDate(yesterdayDate);

  let cursorStr = activeDates.has(today) ? today : activeDates.has(yesterday) ? yesterday : '';
  if (!cursorStr) return 0;

  let streak = 0;
  const cursor = new Date(`${cursorStr}T00:00:00`);
  while (activeDates.has(formatLocalDate(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function calculateGoalStreakMetrics(
  attempts: McqAttempt[],
  dailyMcqGoal: number
): { currentGoalStreak: number; longestGoalStreak: number } {
  if (attempts.length === 0) {
    return { currentGoalStreak: 0, longestGoalStreak: 0 };
  }
  const goal = Math.max(1, dailyMcqGoal);
  const dailyTotals = new Map<string, number>();
  for (const a of attempts) {
    const q = a.correct + a.wrong + a.skipped;
    dailyTotals.set(a.date, (dailyTotals.get(a.date) ?? 0) + q);
  }

  const goalDates = new Set<string>();
  for (const [date, total] of dailyTotals.entries()) {
    if (total >= goal) {
      goalDates.add(date);
    }
  }

  if (goalDates.size === 0) {
    return { currentGoalStreak: 0, longestGoalStreak: 0 };
  }

  const today = getTodayStr();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = formatLocalDate(yesterdayDate);

  let currentGoalStreak = 0;
  const startStr = goalDates.has(today) ? today : goalDates.has(yesterday) ? yesterday : '';
  if (startStr) {
    const cursor = new Date(`${startStr}T00:00:00`);
    while (goalDates.has(formatLocalDate(cursor))) {
      currentGoalStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  const sortedGoalDates = Array.from(goalDates).sort((a, b) => a.localeCompare(b));
  let longestGoalStreak = 0;
  let running = 0;
  let prevDate = '';
  for (const d of sortedGoalDates) {
    if (prevDate && daysBetween(prevDate, d) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestGoalStreak) longestGoalStreak = running;
    prevDate = d;
  }

  return { currentGoalStreak, longestGoalStreak };
}

export function computeAnalytics(
  attempts: McqAttempt[],
  settings: UserSettings,
  trendWindowDays = 30
): AnalyticsSummary {
  const today = getTodayStr();
  const weekCutoffDate = new Date();
  weekCutoffDate.setDate(weekCutoffDate.getDate() - 6);
  const weekCutoff = formatLocalDate(weekCutoffDate);

  const twoWeekCutoffDate = new Date();
  twoWeekCutoffDate.setDate(twoWeekCutoffDate.getDate() - 13);
  const twoWeekCutoff = formatLocalDate(twoWeekCutoffDate);

  let totalCorrect = 0;
  let totalWrong = 0;
  let totalSkipped = 0;
  let weeklyMcqs = 0;
  let weeklyCorrect = 0;
  let weeklyMinutes = 0;
  let prevWeekMcqs = 0;
  let todayMcqs = 0;
  let twoWeekMcqs = 0;

  const gtAttempts: McqAttempt[] = [];
  const errorMap = new Map<ErrorFocusType, { count: number; totalMcqs: number }>();

  for (const a of attempts) {
    const qTotal = a.correct + a.wrong + a.skipped;
    totalCorrect += a.correct;
    totalWrong += a.wrong;
    totalSkipped += a.skipped;

    if (a.date >= weekCutoff) {
      weeklyMcqs += qTotal;
      weeklyCorrect += a.correct;
      weeklyMinutes += a.durationMinutes || 0;
    } else if (a.date >= twoWeekCutoff) {
      prevWeekMcqs += qTotal;
    }
    if (a.date === today) todayMcqs += qTotal;
    if (a.date >= twoWeekCutoff) twoWeekMcqs += qTotal;

    if (a.mode === 'gt') {
      gtAttempts.push(a);
    }

    if (a.errorFocus && a.errorFocus !== 'None') {
      const prev = errorMap.get(a.errorFocus) ?? { count: 0, totalMcqs: 0 };
      errorMap.set(a.errorFocus, {
        count: prev.count + 1,
        totalMcqs: prev.totalMcqs + qTotal,
      });
    }
  }

  const totalMcqs = totalCorrect + totalWrong + totalSkipped;
  const totalAttempted = totalCorrect + totalWrong;
  const overallRawAccuracy = totalAttempted > 0 ? (totalCorrect / totalAttempted) * 100 : 0;
  const overallNetPercent = totalMcqs > 0 ? (totalCorrect / totalMcqs) * 100 : 0;
  const overallSkipRate = totalMcqs > 0 ? (totalSkipped / totalMcqs) * 100 : 0;
  const weeklyNetPercent = weeklyMcqs > 0 ? (weeklyCorrect / weeklyMcqs) * 100 : 0;
  const streakDays = calculateStreak(attempts);
  const { currentGoalStreak: goalStreakDays, longestGoalStreak: longestGoalStreakDays } =
    calculateGoalStreakMetrics(attempts, settings.dailyMcqGoal);

  // GT metrics (normalize to /300 scale if custom GT count logged, otherwise exact score)
  const sortedGt = [...gtAttempts].sort((a, b) => a.date.localeCompare(b.date));
  const gtScores = sortedGt.map((g) => {
    const total = g.correct + g.wrong + g.skipped;
    return total > 0 ? Math.round((g.correct / total) * FMGE_TOTAL_MARKS) : 0;
  });
  const bestGtScore = gtScores.length > 0 ? Math.max(...gtScores) : 0;
  const latestGtScore = gtScores.length > 0 ? gtScores[gtScores.length - 1] : null;
  const avgGtScore =
    gtScores.length > 0
      ? Math.round(gtScores.reduce((acc, s) => acc + s, 0) / gtScores.length)
      : null;

  // Subject-wise stats across all 19 FMGE subjects
  const subjectStats: SubjectStats[] = FMGE_SUBJECTS.map((subject) => {
    const rows = attempts.filter((a) => a.mode === 'subject' && a.subjectId === subject.id);
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    let mins = 0;
    let timedTotal = 0;

    for (const r of rows) {
      correct += r.correct;
      wrong += r.wrong;
      skipped += r.skipped;
      if (r.durationMinutes > 0) {
        mins += r.durationMinutes;
        timedTotal += r.correct + r.wrong + r.skipped;
      }
    }

    const total = correct + wrong + skipped;
    const attempted = correct + wrong;
    const rawAccuracy = attempted > 0 ? (correct / attempted) * 100 : 0;
    const netPercent = total > 0 ? (correct / total) * 100 : 0;
    const skipRate = total > 0 ? (skipped / total) * 100 : 0;
    const avgSpeedPerHour = mins > 0 ? Math.round((timedTotal / mins) * 60) : null;

    let status: SubjectStats['status'] = 'Untested';
    if (total > 0) {
      if (netPercent >= 65) status = 'Strong';
      else if (netPercent >= 50) status = 'Stable';
      else status = 'Weak';
    }

    // Impact score: marks potentially recoverable in FMGE
    const targetPct = 65;
    const gap = total > 0 ? Math.max(0, targetPct - netPercent) : 35;
    const impactScore = Math.round((subject.examWeightage * gap) / 10);

    return {
      subject,
      attemptsCount: rows.length,
      correct,
      wrong,
      skipped,
      total,
      attempted,
      rawAccuracy,
      netPercent,
      skipRate,
      avgSpeedPerHour,
      status,
      impactScore,
    };
  });

  // Custom Tag stats
  const tagAccumulator = new Map<
    string,
    {
      attemptsCount: number;
      correct: number;
      wrong: number;
      skipped: number;
      subjectsUsed: Set<string>;
    }
  >();

  for (const a of attempts) {
    for (const rawTag of a.customTags) {
      const tag = rawTag.trim();
      if (!tag) continue;
      const cur = tagAccumulator.get(tag) ?? {
        attemptsCount: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        subjectsUsed: new Set<string>(),
      };
      cur.attemptsCount += 1;
      cur.correct += a.correct;
      cur.wrong += a.wrong;
      cur.skipped += a.skipped;
      cur.subjectsUsed.add(a.subjectName);
      tagAccumulator.set(tag, cur);
    }
  }

  const tagStats: TagStats[] = Array.from(tagAccumulator.entries())
    .map(([tagName, data]) => {
      const total = data.correct + data.wrong + data.skipped;
      const attempted = data.correct + data.wrong;
      const rawAccuracy = attempted > 0 ? (data.correct / attempted) * 100 : 0;
      const netPercent = total > 0 ? (data.correct / total) * 100 : 0;
      const skipRate = total > 0 ? (data.skipped / total) * 100 : 0;
      const status: TagStats['status'] =
        netPercent >= 65 ? 'Strong' : netPercent >= 50 ? 'Stable' : 'Weak';
      return {
        tagName,
        attemptsCount: data.attemptsCount,
        correct: data.correct,
        wrong: data.wrong,
        skipped: data.skipped,
        total,
        rawAccuracy,
        netPercent,
        skipRate,
        subjectsUsed: Array.from(data.subjectsUsed),
        status,
      };
    })
    .sort((a, b) => a.netPercent - b.netPercent || b.total - a.total);

  // Daily series for the requested window
  const dailyMap = new Map<string, McqAttempt[]>();
  for (const a of attempts) {
    const arr = dailyMap.get(a.date) ?? [];
    arr.push(a);
    dailyMap.set(a.date, arr);
  }

  const dailySeries: DailySeriesPoint[] = [];
  for (let i = trendWindowDays - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = formatLocalDate(d);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const rows = dailyMap.get(iso) ?? [];

    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    let gtCorrect = 0;
    let gtTotal = 0;

    for (const r of rows) {
      correct += r.correct;
      wrong += r.wrong;
      skipped += r.skipped;
      if (r.mode === 'gt') {
        gtCorrect += r.correct;
        gtTotal += r.correct + r.wrong + r.skipped;
      }
    }

    const total = correct + wrong + skipped;
    const attempted = correct + wrong;
    const rawAccuracy = attempted > 0 ? (correct / attempted) * 100 : 0;
    const netPercent = total > 0 ? (correct / total) * 100 : 0;
    const gtNetPercent = gtTotal > 0 ? (gtCorrect / gtTotal) * 100 : null;
    const gtScore = gtTotal > 0 ? Math.round((gtCorrect / gtTotal) * FMGE_TOTAL_MARKS) : null;

    dailySeries.push({
      date: iso,
      label,
      correct,
      wrong,
      skipped,
      total,
      rawAccuracy,
      netPercent,
      gtNetPercent,
      gtScore,
    });
  }

  // Rolling 7-day Weekly Breakdown against Daily Goal
  const goalTarget = Math.max(1, settings.dailyMcqGoal);
  const weeklyDays: WeeklyDayPoint[] = [];
  let weeklyGoalDaysHit = 0;
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = formatLocalDate(d);
    const weekday = i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' });
    const shortDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const rows = dailyMap.get(iso) ?? [];

    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    let durationMinutes = 0;
    for (const r of rows) {
      correct += r.correct;
      wrong += r.wrong;
      skipped += r.skipped;
      durationMinutes += r.durationMinutes || 0;
    }

    const total = correct + wrong + skipped;
    const netPercent = total > 0 ? (correct / total) * 100 : 0;
    const goalMet = total >= goalTarget;
    if (goalMet) weeklyGoalDaysHit += 1;

    weeklyDays.push({
      date: iso,
      weekday,
      shortDate,
      correct,
      wrong,
      skipped,
      total,
      netPercent,
      durationMinutes,
      goalMet,
      goalPercent: Math.min(100, Math.round((total / goalTarget) * 100)),
    });
  }

  // Readiness Rate Calculation (Transparent 3-pillar formula)
  const testedSubjects = subjectStats.filter((s) => s.total > 0);
  const hasSubjectData = testedSubjects.length > 0;
  const testedWeightage = testedSubjects.reduce((acc, s) => acc + s.subject.examWeightage, 0);
  const coveragePercent = (testedWeightage / FMGE_TOTAL_MARKS) * 100;

  let weightedSubjectSum = 0;
  for (const s of testedSubjects) {
    // Bayesian confidence damping for small sample sizes (< 25 MCQs)
    const confidence = clamp(s.total / 25, 0.35, 1);
    const adjustedScore = s.netPercent * confidence + 45 * (1 - confidence);
    weightedSubjectSum += adjustedScore * s.subject.examWeightage;
  }
  const rawSubjectComponent = testedWeightage > 0 ? weightedSubjectSum / testedWeightage : 0;
  // Scale weighted subject accuracy by syllabus coverage without awarding phantom base points at 0% accuracy
  const subjectComponent = hasSubjectData
    ? clamp(rawSubjectComponent * (0.72 + 0.28 * (coveragePercent / 100)), 0, 100)
    : 0;

  // GT Component (recent 3 GTs weighted toward latest, mapped against 150 pass mark & 210 mastery mark)
  const hasGtData = gtScores.length > 0;
  let gtComponent = 0;
  let recentGtWeighted = 0;
  if (hasGtData) {
    const recent3 = gtScores.slice(-3);
    const weights = recent3.map((_, i) => 1 + i * 0.25);
    const weightSum = weights.reduce((a, b) => a + b, 0);
    recentGtWeighted =
      recent3.reduce((acc, score, i) => acc + score * weights[i], 0) / weightSum;

    // Map 0..150 -> 0..55, 150..210 -> 55..92, 210..300 -> 92..100
    if (recentGtWeighted <= FMGE_PASSING_SCORE) {
      gtComponent = (recentGtWeighted / FMGE_PASSING_SCORE) * 55;
    } else if (recentGtWeighted <= 210) {
      gtComponent = 55 + ((recentGtWeighted - FMGE_PASSING_SCORE) / 60) * 37;
    } else {
      gtComponent = 92 + ((recentGtWeighted - 210) / 90) * 8;
    }
    gtComponent = clamp(gtComponent, 0, 100);
  }

  // Consistency & Volume Component (paced over active study window 5..14 days + streak bonus)
  let earliestDate = today;
  for (const a of attempts) {
    if (a.date && a.date < earliestDate) earliestDate = a.date;
  }
  const activeSpanDays = clamp(daysBetween(earliestDate, today) + 1, 5, 14);
  const spanTarget = Math.max(settings.dailyMcqGoal * activeSpanDays, 50 * activeSpanDays);
  const volumeScore = clamp((twoWeekMcqs / spanTarget) * 75, 0, 75);
  const streakBonus = clamp(Math.max(streakDays, goalStreakDays) * 2.5, 0, 25);
  const consistencyComponent = totalMcqs > 0 ? clamp(volumeScore + streakBonus, 0, 100) : 0;

  // Dynamic pillar weighting depending on whether GT, Subject drills, or both are logged
  let rawReadiness = 0;
  if (totalMcqs > 0) {
    if (hasGtData && hasSubjectData) {
      rawReadiness = gtComponent * 0.42 + subjectComponent * 0.38 + consistencyComponent * 0.2;
    } else if (hasGtData) {
      // Full-syllabus GT already covers all 19 subjects; don't penalize 38% for missing subject drills
      rawReadiness = gtComponent * 0.78 + consistencyComponent * 0.22;
    } else if (hasSubjectData) {
      rawReadiness = subjectComponent * 0.65 + consistencyComponent * 0.35;
    } else {
      rawReadiness = consistencyComponent;
    }
  }

  const readinessScore = Math.round(clamp(rawReadiness, 0, 100));

  let tier: ReadinessTier = 'Needs Focus';
  if (readinessScore >= 75) tier = 'Exam Ready';
  else if (readinessScore >= 60) tier = 'On Track';
  else if (readinessScore >= 40) tier = 'Building Base';

  let projectedGtScore = 0;
  if (totalMcqs > 0) {
    if (hasGtData && hasSubjectData) {
      const subjectBlendWeight = clamp((coveragePercent / 100) * 0.35, 0.08, 0.35);
      const subjectProjected = (rawSubjectComponent / 100) * FMGE_TOTAL_MARKS;
      projectedGtScore = Math.round(
        clamp(
          recentGtWeighted * (1 - subjectBlendWeight) + subjectProjected * subjectBlendWeight,
          0,
          FMGE_TOTAL_MARKS
        )
      );
    } else if (hasGtData) {
      projectedGtScore = Math.round(clamp(recentGtWeighted, 0, FMGE_TOTAL_MARKS));
    } else if (hasSubjectData) {
      const blendedPct = rawSubjectComponent * 0.65 + overallNetPercent * 0.35;
      projectedGtScore = Math.round(clamp((blendedPct / 100) * FMGE_TOTAL_MARKS, 0, FMGE_TOTAL_MARKS));
    } else {
      projectedGtScore = Math.round(clamp((overallNetPercent / 100) * FMGE_TOTAL_MARKS, 0, FMGE_TOTAL_MARKS));
    }
  }

  const readiness: ReadinessBreakdown = {
    score: readinessScore,
    tier,
    gtComponent: Math.round(gtComponent),
    subjectComponent: Math.round(subjectComponent),
    consistencyComponent: Math.round(consistencyComponent),
    coveragePercent: Math.round(coveragePercent),
    hasGtData,
    hasSubjectData,
    projectedGtScore,
  };

  // Personalized Improvement Recommendations Engine
  const recommendations = buildRecommendations({
    attempts,
    subjectStats,
    tagStats,
    readiness,
    overallSkipRate,
    overallRawAccuracy,
    settings,
    today,
    gtScores,
  });

  const errorBreakdown = Array.from(errorMap.entries())
    .map(([label, stats]) => ({ label, ...stats }))
    .sort((a, b) => b.totalMcqs - a.totalMcqs);

  return {
    totalMcqs,
    totalCorrect,
    totalWrong,
    totalSkipped,
    overallRawAccuracy,
    overallNetPercent,
    overallSkipRate,
    weeklyMcqs,
    prevWeekMcqs,
    weeklyMinutes,
    weeklyNetPercent,
    weeklyGoalDaysHit,
    todayMcqs,
    streakDays,
    goalStreakDays,
    longestGoalStreakDays,
    weeklyDays,
    gtCount: gtAttempts.length,
    bestGtScore,
    latestGtScore,
    avgGtScore,
    readiness,
    subjectStats,
    tagStats,
    dailySeries,
    recommendations,
    errorBreakdown,
  };
}

function buildRecommendations(ctx: {
  attempts: McqAttempt[];
  subjectStats: SubjectStats[];
  tagStats: TagStats[];
  readiness: ReadinessBreakdown;
  overallSkipRate: number;
  overallRawAccuracy: number;
  settings: UserSettings;
  today: string;
  gtScores: number[];
}): RecommendationItem[] {
  const recs: RecommendationItem[] = [];

  if (ctx.attempts.length === 0) {
    return [
      {
        id: 'empty-start',
        priority: 'Actionable',
        category: 'Schedule',
        title: 'Log your first Subject-Wise drill or Grand Test',
        rationale:
          'Once you record Correct, Wrong, and Skipped counts with custom topic tags, PulsePrep calculates your FMGE Readiness Rate and pinpoints mark-recovery opportunities.',
        action: 'Start with a 50-MCQ drill in a high-weightage Paper II subject like PSM, Medicine, Surgery, or OBG.',
        metricLabel: '0 / 300 Coverage',
      },
    ];
  }

  // 1. Weak high-weightage subjects (< 55% net)
  const weakSubjects = ctx.subjectStats
    .filter((s) => s.total >= 10 && s.netPercent < 55)
    .sort((a, b) => b.impactScore - a.impactScore);

  for (const ws of weakSubjects.slice(0, 2)) {
    const isHighSkip = ws.skipRate >= 18;
    recs.push({
      id: `weak-subj-${ws.subject.id}`,
      priority: 'High Impact',
      category: 'Subject',
      title: `Prioritize ${ws.subject.name} (${ws.subject.examWeightage} FMGE marks)`,
      rationale: `${ws.subject.name} sits at ${ws.netPercent.toFixed(1)}% net score across ${ws.total} MCQs (${ws.wrong} wrong, ${ws.skipped} skipped). Improving this to 65% yields high mark leverage.`,
      action: isHighSkip
        ? `Your ${ws.skipRate.toFixed(0)}% skip rate shows topic coverage gaps. Review core high-yield notes before running a 40-MCQ timed block.`
        : `Focus on active recall and reviewing your ${ws.wrong} incorrect answers; add custom topic tags to isolate recurring traps.`,
      metricLabel: `${ws.netPercent.toFixed(1)}% Net · ${ws.subject.examWeightage}m Weight`,
    });
  }

  // 2. Weak custom topic tags
  const weakTags = ctx.tagStats.filter((t) => t.total >= 10 && t.netPercent < 55);
  if (weakTags.length > 0) {
    const worst = weakTags[0];
    recs.push({
      id: `weak-tag-${worst.tagName}`,
      priority: 'Actionable',
      category: 'Custom Tag',
      title: `Targeted drill needed for tag "${worst.tagName}"`,
      rationale: `Across ${worst.attemptsCount} tagged sessions (${worst.subjectsUsed.slice(0, 2).join(', ')}), accuracy on "${worst.tagName}" is ${worst.netPercent.toFixed(1)}% (${worst.correct}/${worst.total}).`,
      action: `Schedule a focused 30-MCQ revision set exclusively on "${worst.tagName}" and log an error focus reason after reviewing explanations.`,
      metricLabel: `${worst.netPercent.toFixed(1)}% Net · ${worst.total} MCQs`,
    });
  }

  // 3. Untested high-weightage blind spots
  const untestedMajor = ctx.subjectStats
    .filter((s) => s.total === 0 && s.subject.examWeightage >= 13)
    .sort((a, b) => b.subject.examWeightage - a.subject.examWeightage);

  if (untestedMajor.length > 0) {
    const names = untestedMajor.slice(0, 3).map((u) => `${u.subject.shortName} (${u.subject.examWeightage}m)`).join(', ');
    const sumMarks = untestedMajor.slice(0, 3).reduce((a, u) => a + u.subject.examWeightage, 0);
    recs.push({
      id: 'blind-spots',
      priority: 'Blind Spot',
      category: 'Subject',
      title: `Cover untested high-yield subjects (${sumMarks} marks unmapped)`,
      rationale: `${names} have zero logged practice sets yet, limiting your syllabus coverage (${ctx.readiness.coveragePercent}% mapped).`,
      action: `Add at least one 30–50 MCQ diagnostic block in ${untestedMajor[0].subject.name} this week to establish a baseline.`,
      metricLabel: `${ctx.readiness.coveragePercent}% Syllabus Mapped`,
    });
  }

  // 4. GT Cadence / No-Negative-Marking Strategy
  if (ctx.gtScores.length === 0) {
    recs.push({
      id: 'gt-baseline',
      priority: 'Momentum',
      category: 'Strategy',
      title: 'Take a 300-MCQ Grand Test to calibrate readiness',
      rationale: 'You have logged subject drills, but full-length Paper I + II stamina and mixed-subject recall strongly determine FMGE pass probability (150/300).',
      action: 'Log a full 300-question GT this weekend to unlock GT trajectory and projected exam score.',
      metricLabel: '0 GTs Logged',
    });
  } else if (ctx.overallSkipRate > 12) {
    recs.push({
      id: 'no-neg-marking',
      priority: 'Actionable',
      category: 'Strategy',
      title: 'Eliminate avoidable skips (FMGE has no negative marking)',
      rationale: `Your overall skip rate is ${ctx.overallSkipRate.toFixed(1)}%. Because FMGE awards +1 with 0 penalty for wrong answers, leaving questions blank forfeits free expected marks.`,
      action: 'Train educated elimination on 50/50 questions during timed sets to push your skip rate under 3%.',
      metricLabel: `${ctx.overallSkipRate.toFixed(1)}% Skip Rate`,
    });
  }

  // 5. Exam countdown pace
  const daysLeft = daysBetween(ctx.today, ctx.settings.targetExamDate);
  if (daysLeft > 0 && daysLeft <= 365) {
    recs.push({
      id: 'exam-countdown',
      priority: 'Momentum',
      category: 'Schedule',
      title: `${daysLeft} days to ${ctx.settings.examSession} — sustain ${ctx.settings.dailyMcqGoal} MCQs/day`,
      rationale: `At ${ctx.settings.dailyMcqGoal} MCQs/day, you will complete ~${(daysLeft * ctx.settings.dailyMcqGoal).toLocaleString()} cumulative practice questions before exam day.`,
      action:
        ctx.readiness.score >= 60
          ? 'Maintain your daily volume and reserve 2 days per week for Grand Test review and weak-tag revision.'
          : 'Pair daily subject blocks with a 20-minute flash review of previous wrong answers before bed.',
      metricLabel: `${daysLeft} Days Left`,
    });
  }

  return recs.slice(0, 5);
}
