export type SubjectPhase = 'Pre-Clinical' | 'Para-Clinical' | 'Clinical' | 'Full Syllabus';

export type AttemptMode = 'subject' | 'gt';

export type ErrorFocusType =
  | 'None'
  | 'Conceptual Gap'
  | 'Fact Recall'
  | 'Silly Mistake'
  | 'Time Pressure'
  | 'Image / Clinical Vignette';

export interface FmgeSubject {
  id: string;
  name: string;
  shortName: string;
  phase: SubjectPhase;
  examWeightage: number; // Marks out of 300 in FMGE
  paper: 'Paper I' | 'Paper II' | 'Full Exam';
  starterTags: string[];
}

export interface McqAttempt {
  id: string;
  mode: AttemptMode;
  subjectId: string;
  subjectName: string;
  date: string; // YYYY-MM-DD
  correct: number;
  wrong: number;
  skipped: number;
  durationMinutes: number;
  customTags: string[];
  errorFocus: ErrorFocusType;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomTagItem {
  id: string;
  name: string;
  subjectId: string; // '' for general cross-subject tag
  createdAt: string;
}

export interface UserSettings {
  displayName: string;
  examSession: string;
  targetExamDate: string; // YYYY-MM-DD
  dailyMcqGoal: number;
  reminderEnabled: boolean;
  reminderTime: string; // HH:MM
  leaderboardOptIn: boolean;
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  examSession: string;
  readinessScore: number;
  avgAccuracy: number;
  bestGtScore: number;
  totalMcqs: number;
  weeklyMcqs: number;
  streakDays: number;
  updatedAt: string;
}

export type ReadinessTier = 'Exam Ready' | 'On Track' | 'Building Base' | 'Needs Focus';

export interface ReadinessBreakdown {
  score: number; // 0-100
  tier: ReadinessTier;
  gtComponent: number; // 0-100
  subjectComponent: number; // 0-100
  consistencyComponent: number; // 0-100
  coveragePercent: number; // 0-100
  hasGtData: boolean;
  hasSubjectData: boolean;
  projectedGtScore: number; // out of 300
}

export interface SubjectStats {
  subject: FmgeSubject;
  attemptsCount: number;
  correct: number;
  wrong: number;
  skipped: number;
  total: number;
  attempted: number;
  rawAccuracy: number; // Correct / (Correct + Wrong) * 100
  netPercent: number; // Correct / Total * 100
  skipRate: number; // Skipped / Total * 100
  avgSpeedPerHour: number | null;
  status: 'Strong' | 'Stable' | 'Weak' | 'Untested';
  impactScore: number; // Higher means fixing this subject gives more FMGE marks
}

export interface TagStats {
  tagName: string;
  attemptsCount: number;
  correct: number;
  wrong: number;
  skipped: number;
  total: number;
  rawAccuracy: number;
  netPercent: number;
  skipRate: number;
  subjectsUsed: string[];
  status: 'Strong' | 'Stable' | 'Weak';
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  correct: number;
  wrong: number;
  skipped: number;
  total: number;
  rawAccuracy: number;
  netPercent: number;
  gtNetPercent: number | null;
  gtScore: number | null;
}

export interface RecommendationItem {
  id: string;
  priority: 'High Impact' | 'Actionable' | 'Blind Spot' | 'Momentum';
  category: 'Subject' | 'Custom Tag' | 'Strategy' | 'Schedule';
  title: string;
  rationale: string;
  action: string;
  metricLabel: string;
}

export interface WeeklyDayPoint {
  date: string;
  weekday: string;
  shortDate: string;
  correct: number;
  wrong: number;
  skipped: number;
  total: number;
  netPercent: number;
  durationMinutes: number;
  goalMet: boolean;
  goalPercent: number;
}

export interface AnalyticsSummary {
  totalMcqs: number;
  totalCorrect: number;
  totalWrong: number;
  totalSkipped: number;
  overallRawAccuracy: number;
  overallNetPercent: number;
  overallSkipRate: number;
  weeklyMcqs: number;
  prevWeekMcqs: number;
  weeklyMinutes: number;
  weeklyNetPercent: number;
  weeklyGoalDaysHit: number;
  todayMcqs: number;
  streakDays: number;
  goalStreakDays: number;
  longestGoalStreakDays: number;
  weeklyDays: WeeklyDayPoint[];
  gtCount: number;
  bestGtScore: number;
  latestGtScore: number | null;
  avgGtScore: number | null;
  readiness: ReadinessBreakdown;
  subjectStats: SubjectStats[];
  tagStats: TagStats[];
  dailySeries: DailySeriesPoint[];
  recommendations: RecommendationItem[];
  errorBreakdown: { label: ErrorFocusType; count: number; totalMcqs: number }[];
}

