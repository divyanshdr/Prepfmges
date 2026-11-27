import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  DailySeriesPoint,
  McqAttempt,
  ReadinessBreakdown,
  SubjectStats,
  WeeklyDayPoint,
} from '../types/fmge';
import { FMGE_PASSING_SCORE, FMGE_TOTAL_MARKS } from '../data/fmgeSubjects';

const CHART_EASE = [0.16, 1, 0.3, 1] as const;

export const ReadinessPanel: React.FC<{
  readiness: ReadinessBreakdown;
  totalMcqs: number;
}> = ({ readiness, totalMcqs }) => {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (readiness.score / 100) * circumference;

  const tierTone =
    totalMcqs === 0
      ? 'text-slate-500 dark:text-slate-400'
      : readiness.tier === 'Exam Ready'
        ? 'text-emerald-700 dark:text-emerald-400'
        : readiness.tier === 'On Track'
          ? 'text-teal-700 dark:text-teal-400'
          : readiness.tier === 'Building Base'
            ? 'text-amber-700 dark:text-amber-400'
            : 'text-rose-700 dark:text-rose-400';

  const ringStroke =
    readiness.tier === 'Exam Ready'
      ? 'stroke-emerald-600 dark:stroke-emerald-400'
      : readiness.tier === 'On Track'
        ? 'stroke-teal-600 dark:stroke-teal-400'
        : readiness.tier === 'Building Base'
          ? 'stroke-amber-600 dark:stroke-amber-400'
          : 'stroke-rose-600 dark:stroke-rose-400';

  const gtWeight = readiness.hasGtData ? (readiness.hasSubjectData ? 42 : 78) : 0;
  const subjWeight = readiness.hasSubjectData ? (readiness.hasGtData ? 38 : 65) : 0;
  const paceWeight =
    totalMcqs === 0 ? 0 : readiness.hasGtData ? (readiness.hasSubjectData ? 20 : 22) : 35;

  const passDelta = readiness.projectedGtScore - FMGE_PASSING_SCORE;
  const passDeltaText =
    totalMcqs === 0
      ? 'Target 150/300'
      : passDelta >= 0
        ? `+${passDelta} above pass`
        : `${Math.abs(passDelta)} marks to pass`;

  const pillars = [
    {
      label: 'Grand Test Trajectory',
      value: readiness.hasGtData ? readiness.gtComponent : 0,
      display: readiness.hasGtData ? `${readiness.gtComponent}%` : '—',
      detail: readiness.hasGtData
        ? `${gtWeight}% weight · Recent GTs vs 150 pass mark`
        : 'Log a 300-MCQ GT to calibrate',
    },
    {
      label: 'Weighted Subject Mastery',
      value: readiness.hasSubjectData ? readiness.subjectComponent : 0,
      display: readiness.hasSubjectData ? `${readiness.subjectComponent}%` : '—',
      detail: readiness.hasSubjectData
        ? `${subjWeight}% weight · ${readiness.coveragePercent}% of 300m syllabus`
        : 'Log subject drills to map topic gaps',
    },
    {
      label: 'Pace & Study Streak',
      value: readiness.consistencyComponent,
      display: totalMcqs > 0 ? `${readiness.consistencyComponent}%` : '—',
      detail:
        totalMcqs > 0
          ? `${paceWeight}% weight · Active volume & streak`
          : 'Active pace builds as you log',
    },
  ];

  return (
    <div className="apple-card rounded-3xl p-6 flex flex-col justify-between gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            FMGE Readiness Rate
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            {passDeltaText} · 150/{FMGE_TOTAL_MARKS} benchmark
          </p>
        </div>
        <span className={`text-xs font-semibold tabular-nums ${tierTone}`}>
          {totalMcqs === 0 ? 'Awaiting Logs' : readiness.tier}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140" aria-hidden="true">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              strokeWidth="10"
              className="stroke-slate-100 dark:stroke-slate-800"
            />
            {readiness.score > 0 && (
              <motion.circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: 0.7, ease: CHART_EASE }}
                className={ringStroke}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-3xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {readiness.score}%
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
              Est. {readiness.projectedGtScore}/{FMGE_TOTAL_MARKS}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-3.5">
          {pillars.map((p, idx) => (
            <div key={p.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-200">{p.label}</span>
                <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                  {p.display}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: p.value / 100 }}
                  transition={{ duration: 0.55, delay: idx * 0.06, ease: CHART_EASE }}
                  style={{ transformOrigin: '0% 50%' }}
                  className="h-full w-full rounded-full bg-teal-600 dark:bg-teal-500"
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{p.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const DailyPerformanceChart: React.FC<{
  series: DailySeriesPoint[];
  windowDays: number;
  onChangeWindow: (days: number) => void;
}> = ({ series, windowDays, onChangeWindow }) => {
  const [chartMode, setChartMode] = useState<'volume' | 'accuracy'>('volume');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 680;
  const height = 240;
  const padLeft = 40;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxDailyTotal = Math.max(50, ...series.map((d) => d.total));
  const barSlot = innerW / Math.max(1, series.length);
  const barW = Math.max(4, Math.min(20, barSlot * 0.65));

  const accuracyPoints = series
    .map((d, idx) => {
      if (d.total === 0) return null;
      const x = padLeft + idx * barSlot + barSlot / 2;
      const y = padTop + innerH - (d.netPercent / 100) * innerH;
      return { x, y, point: d, idx };
    })
    .filter((p): p is { x: number; y: number; point: DailySeriesPoint; idx: number } => p !== null);

  const linePath =
    accuracyPoints.length > 1
      ? accuracyPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : '';

  const hovered = hoveredIdx !== null ? series[hoveredIdx] : null;
  const labelEvery = series.length <= 14 ? 2 : series.length <= 30 ? 5 : 14;

  return (
    <div className="apple-card rounded-3xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Daily Practice & Score Trajectory
          </h3>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            <span>{chartMode === 'volume' ? 'Correct / Wrong / Skipped volume' : 'Net score % vs 50% FMGE pass line'}</span>
            {hovered && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                  {hovered.label}: {hovered.correct}C / {hovered.wrong}W / {hovered.skipped}S ({hovered.netPercent.toFixed(1)}%)
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              onClick={() => setChartMode('volume')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                chartMode === 'volume'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Volume
            </button>
            <button
              onClick={() => setChartMode('accuracy')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                chartMode === 'accuracy'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Score %
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {[14, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => onChangeWindow(d)}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  windowDays === d
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-60 select-none"
          role="img"
          aria-label="Daily MCQ performance chart"
        >
          {/* Horizontal grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padTop + innerH - t * innerH;
            const labelVal =
              chartMode === 'volume'
                ? Math.round(t * maxDailyTotal)
                : `${Math.round(t * 100)}%`;
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {labelVal}
                </text>
              </g>
            );
          })}

          {chartMode === 'accuracy' && (
            <g>
              <line
                x1={padLeft}
                y1={padTop + innerH * 0.5}
                x2={width - padRight}
                y2={padTop + innerH * 0.5}
                strokeDasharray="4 4"
                className="stroke-amber-500/80"
                strokeWidth="1.5"
              />
              <text
                x={width - padRight - 2}
                y={padTop + innerH * 0.5 - 5}
                textAnchor="end"
                className="fill-amber-600 dark:fill-amber-400 text-[10px] font-medium"
              >
                50% FMGE Pass Target
              </text>
            </g>
          )}

          {chartMode === 'volume' &&
            series.map((d, idx) => {
              const xCenter = padLeft + idx * barSlot + barSlot / 2;
              const x = xCenter - barW / 2;
              const hTotal = (d.total / maxDailyTotal) * innerH;
              const hCorrect = (d.correct / maxDailyTotal) * innerH;
              const hWrong = (d.wrong / maxDailyTotal) * innerH;
              const hSkipped = (d.skipped / maxDailyTotal) * innerH;

              const ySkipped = padTop + innerH - hTotal;
              const yWrong = ySkipped + hSkipped;
              const yCorrect = yWrong + hWrong;

              return (
                <g
                  key={d.date}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={padLeft + idx * barSlot}
                    y={padTop}
                    width={barSlot}
                    height={innerH}
                    fill="transparent"
                  />
                  {d.total === 0 ? (
                    <rect
                      x={x}
                      y={padTop + innerH - 2}
                      width={barW}
                      height={2}
                      rx={1}
                      className="fill-slate-200 dark:fill-slate-800"
                    />
                  ) : (
                    <>
                      {hSkipped > 0 && (
                        <rect
                          x={x}
                          y={ySkipped}
                          width={barW}
                          height={hSkipped}
                          className="fill-amber-400 dark:fill-amber-500"
                        />
                      )}
                      {hWrong > 0 && (
                        <rect
                          x={x}
                          y={yWrong}
                          width={barW}
                          height={hWrong}
                          className="fill-rose-500 dark:fill-rose-500"
                        />
                      )}
                      {hCorrect > 0 && (
                        <rect
                          x={x}
                          y={yCorrect}
                          width={barW}
                          height={hCorrect}
                          className="fill-teal-600 dark:fill-teal-500"
                        />
                      )}
                    </>
                  )}
                </g>
              );
            })}

          {chartMode === 'accuracy' && (
            <>
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  className="stroke-teal-600 dark:stroke-teal-400"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {accuracyPoints.map((p) => (
                <g
                  key={p.point.date}
                  onMouseEnter={() => setHoveredIdx(p.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={p.point.gtNetPercent !== null ? 5.5 : 4}
                    className={
                      p.point.gtNetPercent !== null
                        ? 'fill-amber-500 stroke-white dark:stroke-slate-900'
                        : 'fill-teal-600 dark:fill-teal-400 stroke-white dark:stroke-slate-900'
                    }
                    strokeWidth="1.5"
                  />
                </g>
              ))}
            </>
          )}

          {/* X-axis date labels */}
          {series.map((d, idx) => {
            if (idx % labelEvery !== 0 && idx !== series.length - 1) return null;
            const x = padLeft + idx * barSlot + barSlot / 2;
            return (
              <text
                key={`lbl-${d.date}`}
                x={x}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
              >
                {d.label}
              </text>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
        {chartMode === 'volume' ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 dark:bg-teal-500" />
              Correct
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              Wrong
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 dark:bg-amber-500" />
              Skipped
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-600 dark:bg-teal-400" />
              Daily Net Score %
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Includes Grand Test (GT)
            </span>
          </>
        )}
      </div>
    </div>
  );
};

export const GtTrajectoryChart: React.FC<{ gtAttempts: McqAttempt[] }> = ({
  gtAttempts,
}) => {
  const sorted = [...gtAttempts].sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length === 0) {
    return (
      <div className="apple-card rounded-3xl p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Grand Test (GT) Progression
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          No Grand Tests logged yet. Record a 300-MCQ GT attempt to visualize your trajectory against the 150/300 FMGE pass mark.
        </p>
      </div>
    );
  }

  const width = 680;
  const height = 210;
  const padLeft = 42;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const points = sorted.map((g, idx) => {
    const total = g.correct + g.wrong + g.skipped;
    const scaled = total > 0 ? Math.round((g.correct / total) * FMGE_TOTAL_MARKS) : 0;
    const x =
      sorted.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (sorted.length - 1)) * innerW;
    const y = padTop + innerH - (scaled / FMGE_TOTAL_MARKS) * innerH;
    return { x, y, scaled, date: g.date, correct: g.correct, total };
  });

  const lineD =
    points.length > 1
      ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : '';
  const passY = padTop + innerH - (FMGE_PASSING_SCORE / FMGE_TOTAL_MARKS) * innerH;

  return (
    <div className="apple-card rounded-3xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Grand Test Progression (Normalized / 300 Marks)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {sorted.length} GT {sorted.length === 1 ? 'attempt' : 'attempts'} · Passing benchmark: 150/300
          </p>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[440px] h-52">
          {[0, 75, 150, 225, 300].map((mark) => {
            const y = padTop + innerH - (mark / FMGE_TOTAL_MARKS) * innerH;
            return (
              <g key={mark}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {mark}
                </text>
              </g>
            );
          })}

          <line
            x1={padLeft}
            y1={passY}
            x2={width - padRight}
            y2={passY}
            strokeDasharray="4 4"
            strokeWidth="1.5"
            className="stroke-amber-500"
          />
          <text
            x={width - padRight}
            y={passY - 5}
            textAnchor="end"
            className="fill-amber-600 dark:fill-amber-400 text-[10px] font-medium"
          >
            150 Passing Mark
          </text>

          {lineD && (
            <path
              d={lineD}
              fill="none"
              strokeWidth="2.5"
              className="stroke-teal-600 dark:stroke-teal-400"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((p, idx) => (
            <g key={`${p.date}-${idx}`}>
              <circle
                cx={p.x}
                cy={p.y}
                r="5"
                className={`${
                  p.scaled >= FMGE_PASSING_SCORE
                    ? 'fill-emerald-600 dark:fill-emerald-400'
                    : 'fill-rose-600 dark:fill-rose-400'
                } stroke-white dark:stroke-slate-900`}
                strokeWidth="2"
              />
              <text
                x={p.x}
                y={p.y - 10}
                textAnchor="middle"
                className="fill-slate-800 dark:fill-slate-200 text-[11px] font-mono font-semibold"
              >
                {p.scaled}
              </text>
              <text
                x={p.x}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-400 text-[10px] font-mono"
              >
                {p.date.slice(5)}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
};

export const SubjectMasteryBars: React.FC<{
  subjectStats: SubjectStats[];
}> = ({ subjectStats }) => {
  const active = subjectStats
    .filter((s) => s.total > 0)
    .sort((a, b) => a.netPercent - b.netPercent);

  if (active.length === 0) {
    return (
      <div className="apple-card rounded-3xl p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Subject-Wise Net Accuracy Ranking
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          Subject bars appear here as soon as you log Subject-Wise MCQ sessions.
        </p>
      </div>
    );
  }

  return (
    <div className="apple-card rounded-3xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Subject-Wise Net Accuracy (Weakest to Strongest)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ranked to surface low-scoring FMGE subjects first · Target ≥ 65%
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {active.map((item, idx) => {
          const barColor =
            item.status === 'Strong'
              ? 'bg-emerald-600 dark:bg-emerald-500'
              : item.status === 'Stable'
                ? 'bg-teal-600 dark:bg-teal-500'
                : 'bg-rose-600 dark:bg-rose-500';
          return (
            <div key={item.subject.id} className="space-y-1">
              <div className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                    {item.subject.name}
                  </span>
                  <span className="text-slate-400 dark:text-slate-500 shrink-0 font-mono">
                    {item.subject.examWeightage}m · {item.total} Qs
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400">
                    {item.correct}C/{item.wrong}W/{item.skipped}S
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 w-12 text-right">
                    {item.netPercent.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="relative h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: Math.min(1, item.netPercent / 100) }}
                  transition={{ duration: 0.45, delay: Math.min(0.4, idx * 0.03), ease: CHART_EASE }}
                  style={{ transformOrigin: '0% 50%' }}
                  className={`h-full w-full rounded-full ${barColor}`}
                />
                <div
                  className="absolute top-0 bottom-0 w-px bg-slate-400/70 dark:bg-slate-500/70"
                  style={{ left: '50%' }}
                  title="50% FMGE Passing Threshold"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const WeeklyGoalChart: React.FC<{
  weeklyDays: WeeklyDayPoint[];
  dailyMcqGoal: number;
  weeklyMcqs: number;
  prevWeekMcqs: number;
  weeklyMinutes: number;
  weeklyNetPercent: number;
  weeklyGoalDaysHit: number;
}> = ({
  weeklyDays,
  dailyMcqGoal,
  weeklyMcqs,
  prevWeekMcqs,
  weeklyMinutes,
  weeklyNetPercent,
  weeklyGoalDaysHit,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(Math.max(0, weeklyDays.length - 1));
  const selectedDay = weeklyDays[selectedIdx] ?? weeklyDays[weeklyDays.length - 1];

  const width = 560;
  const height = 210;
  const padLeft = 40;
  const padRight = 16;
  const padTop = 22;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxY = Math.max(dailyMcqGoal * 1.15, 60, ...weeklyDays.map((d) => d.total));
  const slotW = innerW / Math.max(1, weeklyDays.length);
  const barW = Math.min(34, slotW * 0.56);
  const goalLineY = padTop + innerH - (dailyMcqGoal / maxY) * innerH;

  const weekDiff = weeklyMcqs - prevWeekMcqs;
  const weekDiffLabel =
    prevWeekMcqs === 0
      ? weeklyMcqs > 0
        ? `+${weeklyMcqs} this week`
        : 'Baseline week'
      : `${weekDiff >= 0 ? '+' : ''}${weekDiff} vs prev 7d`;

  const hours = Math.floor(weeklyMinutes / 60);
  const mins = weeklyMinutes % 60;
  const timeLabel = weeklyMinutes === 0 ? '—' : hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  return (
    <div className="apple-card rounded-3xl p-5 sm:p-6 space-y-4 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Weekly MCQ Chart (Last 7 Days)
          </h3>
          {selectedDay && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
              {selectedDay.weekday} ({selectedDay.shortDate}):{' '}
              <span className="text-slate-800 dark:text-slate-200 font-semibold">
                {selectedDay.total} Qs
              </span>{' '}
              ({selectedDay.correct}C / {selectedDay.wrong}W / {selectedDay.skipped}S) ·{' '}
              {selectedDay.total > 0 ? `${selectedDay.netPercent.toFixed(1)}%` : '—'}
              {selectedDay.goalMet ? ' · Goal Hit' : ''}
            </p>
          )}
        </div>

        <span className="text-xs font-mono font-medium text-teal-700 dark:text-teal-400 tabular-nums">
          Goal: {dailyMcqGoal}/day
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[360px] h-52 select-none"
          role="img"
          aria-label="Weekly 7-day MCQ volume chart"
        >
          {[0, 0.5, 1].map((t) => {
            const y = padTop + innerH - t * innerH;
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {Math.round(t * maxY)}
                </text>
              </g>
            );
          })}

          {/* Daily Goal Target Benchmark Line */}
          <line
            x1={padLeft}
            y1={goalLineY}
            x2={width - padRight}
            y2={goalLineY}
            strokeDasharray="4 4"
            strokeWidth="1.5"
            className="stroke-emerald-600/80 dark:stroke-emerald-400/80"
          />
          <text
            x={width - padRight}
            y={Math.max(12, goalLineY - 5)}
            textAnchor="end"
            className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-medium"
          >
            {dailyMcqGoal} Daily Goal
          </text>

          {weeklyDays.map((d, idx) => {
            const xCenter = padLeft + idx * slotW + slotW / 2;
            const x = xCenter - barW / 2;
            const hTotal = (d.total / maxY) * innerH;
            const hCorrect = (d.correct / maxY) * innerH;
            const hWrong = (d.wrong / maxY) * innerH;
            const hSkipped = (d.skipped / maxY) * innerH;

            const ySkipped = padTop + innerH - hTotal;
            const yWrong = ySkipped + hSkipped;
            const yCorrect = yWrong + hWrong;
            const isSelected = idx === selectedIdx;

            return (
              <g
                key={d.date}
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => setSelectedIdx(idx)}
                className="cursor-pointer"
              >
                <rect
                  x={padLeft + idx * slotW}
                  y={padTop}
                  width={slotW}
                  height={innerH + padBottom}
                  fill="transparent"
                />
                {isSelected && (
                  <rect
                    x={x - 4}
                    y={padTop}
                    width={barW + 8}
                    height={innerH}
                    rx={6}
                    className="fill-slate-100/70 dark:fill-slate-800/50"
                  />
                )}

                {d.total === 0 ? (
                  <rect
                    x={x}
                    y={padTop + innerH - 3}
                    width={barW}
                    height={3}
                    rx={1.5}
                    className="fill-slate-200 dark:fill-slate-700"
                  />
                ) : (
                  <>
                    {hSkipped > 0 && (
                      <rect
                        x={x}
                        y={ySkipped}
                        width={barW}
                        height={hSkipped}
                        rx={2}
                        className="fill-amber-400 dark:fill-amber-500"
                      />
                    )}
                    {hWrong > 0 && (
                      <rect
                        x={x}
                        y={yWrong}
                        width={barW}
                        height={hWrong}
                        className="fill-rose-500"
                      />
                    )}
                    {hCorrect > 0 && (
                      <rect
                        x={x}
                        y={yCorrect}
                        width={barW}
                        height={hCorrect}
                        rx={2}
                        className="fill-teal-600 dark:fill-teal-500"
                      />
                    )}
                    {d.goalMet && (
                      <circle
                        cx={xCenter}
                        cy={Math.max(10, ySkipped - 7)}
                        r={3.5}
                        className="fill-emerald-600 dark:fill-emerald-400"
                      />
                    )}
                  </>
                )}

                <text
                  x={xCenter}
                  y={height - 8}
                  textAnchor="middle"
                  className={`text-[10px] font-mono ${
                    isSelected
                      ? 'fill-slate-900 dark:fill-slate-100 font-semibold'
                      : 'fill-slate-400 dark:fill-slate-500'
                  }`}
                >
                  {d.weekday}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Weekly Snapshot Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        <div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">7-Day Total</div>
          <div className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {weeklyMcqs.toLocaleString()} Qs
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
            {weekDiffLabel}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Weekly Net %</div>
          <div className="font-mono text-sm font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
            {weeklyMcqs > 0 ? `${weeklyNetPercent.toFixed(1)}%` : '—'}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            7-day average
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Goal Days Hit</div>
          <div className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {weeklyGoalDaysHit} / 7
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            ≥ {dailyMcqGoal} MCQs/day
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Study Time</div>
          <div className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {timeLabel}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            Logged this week
          </div>
        </div>
      </div>
    </div>
  );
};

