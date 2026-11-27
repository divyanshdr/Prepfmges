import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  GitBranch,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useStudyData } from '../context/StudyDataContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { BrandLogo } from './BrandLogo';
import { GoogleAuthAlert } from './GoogleAuthAlert';
import { GoogleSignInButton } from './GoogleSignInButton';

interface StartPageProps {
  onEnterDashboard: (skipFutureStartPage?: boolean) => void;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const StartPage: React.FC<StartPageProps> = ({ onEnterDashboard }) => {
  const {
    user,
    needsSheetAuth,
    syncError,
    linkedSheet,
    attempts,
    analytics,
    signInWithGoogle,
  } = useStudyData();

  const {
    isInstallable,
    isInstalled,
    isIOS,
    isChrome,
    isChromeMobile,
    isInIframe,
    install,
  } = usePWAInstall();

  const [skipNextTime, setSkipNextTime] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('pulseprep-skip-start') === 'true';
  });

  const [ghUser, setGhUser] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const saved = localStorage.getItem('pulseprep-gh-user');
    if (saved) return saved;
    if (window.location.hostname.endsWith('.github.io')) {
      return window.location.hostname.replace(/\.github\.io$/, '');
    }
    return '';
  });
  const [ghRepo, setGhRepo] = useState<string>(() => {
    if (typeof window === 'undefined') return 'pulseprep-fmge';
    const saved = localStorage.getItem('pulseprep-gh-repo');
    if (saved) return saved;
    if (window.location.hostname.endsWith('.github.io')) {
      const seg = window.location.pathname.split('/').filter(Boolean)[0];
      if (seg) return seg;
    }
    return 'pulseprep-fmge';
  });
  const [copiedTarget, setCopiedTarget] = useState<'pages' | 'current' | null>(null);
  const [showGitLinkBuilder, setShowGitLinkBuilder] = useState(false);

  const cleanUser = ghUser.trim().replace(/^@/, '').replace(/[^a-zA-Z0-9-]/g, '');
  const cleanRepo = ghRepo.trim().replace(/[^a-zA-Z0-9._-]/g, '') || 'pulseprep-fmge';

  const githubPagesUrl = useMemo(() => {
    if (!cleanUser) return '';
    if (cleanRepo.toLowerCase() === `${cleanUser.toLowerCase()}.github.io`) {
      return `https://${cleanUser}.github.io/`;
    }
    return `https://${cleanUser}.github.io/${cleanRepo}/`;
  }, [cleanUser, cleanRepo]);

  const githubRepoUrl = cleanUser ? `https://github.com/${cleanUser}/${cleanRepo}` : '';

  const currentUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';

  const handleSaveGhUser = (val: string) => {
    setGhUser(val);
    localStorage.setItem('pulseprep-gh-user', val);
  };

  const handleSaveGhRepo = (val: string) => {
    setGhRepo(val);
    localStorage.setItem('pulseprep-gh-repo', val);
  };

  const handleCopy = async (text: string, target: 'pages' | 'current') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-center px-4 py-8 sm:py-12">
      <div className="max-w-xl w-full mx-auto space-y-5">
        {/* Hero App Logo & Identity Card */}
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
          className="apple-card rounded-[28px] p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col items-center text-center space-y-4">
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 6 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              whileHover={{ scale: 1.04, rotate: -1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            >
              <BrandLogo size="lg" />
            </motion.div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                PulsePrep <span className="text-teal-700 dark:text-teal-400">FMGE</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                Track daily 19-subject &amp; 300-mark Grand Test MCQs, monitor your readiness rate, and sync 100% free with Google Sheets.
              </p>
            </div>

            {attempts.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5 w-full pt-1">
                <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 py-2.5 px-3">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Readiness</div>
                  <div className="font-mono text-base font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                    {analytics.readiness.score}%
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 py-2.5 px-3">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Today</div>
                  <div className="font-mono text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {analytics.todayMcqs} Qs
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 py-2.5 px-3">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Goal Streak</div>
                  <div className="font-mono text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    {analytics.goalStreakDays}d
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Primary Google & Dashboard Actions */}
          <div className="space-y-3">
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => onEnterDashboard(skipNextTime)}
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors shadow-xs"
            >
              <span>{attempts.length > 0 ? 'Continue to Study Dashboard' : 'Start Tracking MCQs'}</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              {needsSheetAuth ? (
                <div className="flex-1 flex justify-center sm:justify-start">
                  <GoogleSignInButton onClick={signInWithGoogle} label="Sign in with Google Sheets" />
                </div>
              ) : (
                <div className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-900 text-xs text-teal-800 dark:text-teal-300 min-w-0">
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span className="truncate font-medium">
                    {linkedSheet
                      ? `Linked: ${linkedSheet.title}`
                      : `Google connected (${user?.displayName || user?.email})`}
                  </span>
                </div>
              )}

              <label className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs text-slate-500 dark:text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={skipNextTime}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setSkipNextTime(next);
                    localStorage.setItem('pulseprep-skip-start', next ? 'true' : 'false');
                  }}
                  className="rounded border-slate-300 dark:border-slate-700 text-teal-700 focus:ring-teal-600"
                />
                Skip start page next time
              </label>
            </div>

            <GoogleAuthAlert error={syncError} />
          </div>
        </motion.div>

        {/* Compact PWA & GitHub Link Strip */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.05, ease: EASE_OUT }}
          className="apple-card rounded-3xl px-5 py-3.5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {isInstalled ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <Smartphone className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              )}
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                {isInstalled
                  ? 'Installed as Web App'
                  : isInstallable
                    ? 'Ready for Chrome Install'
                    : isChromeMobile
                      ? 'Chrome Mobile Ready'
                      : isIOS
                        ? 'Safari Add to Home Screen'
                        : isChrome
                          ? 'Chrome Web App Ready'
                          : 'Offline PWA Ready'}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={install}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Install
                </button>
              )}
              {!isInstalled && !isInstallable && isInIframe && currentUrl && (
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Open Tab
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setShowGitLinkBuilder((prev) => !prev)}
                className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors whitespace-nowrap"
              >
                <GitBranch className="w-3.5 h-3.5" />
                {showGitLinkBuilder ? 'Hide' : 'GitHub Link'}
              </button>
            </div>
          </div>

          {showGitLinkBuilder && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={ghUser}
                  onChange={(e) => handleSaveGhUser(e.target.value)}
                  placeholder="GitHub username"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <input
                  type="text"
                  value={ghRepo}
                  onChange={(e) => handleSaveGhRepo(e.target.value)}
                  placeholder="Repository name"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              {githubPagesUrl && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 px-3 py-2">
                  <span className="text-xs font-mono text-slate-800 dark:text-slate-200 truncate">
                    {githubPagesUrl}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={githubPagesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                    >
                      <Sparkles className="w-3 h-3" />
                      Open
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(githubPagesUrl, 'pages')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    >
                      {copiedTarget === 'pages' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedTarget === 'pages' ? 'Copied' : 'Copy'}
                    </button>
                    {githubRepoUrl && (
                      <a
                        href={githubRepoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-slate-500 hover:underline"
                      >
                        Repo
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};
