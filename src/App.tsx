import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Plus,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AttemptModal } from './components/AttemptModal';
import { BrandLogo } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { LeaderboardView } from './components/LeaderboardView';
import { LogAndSpreadsheetView } from './components/LogAndSpreadsheetView';
import { OverviewView } from './components/OverviewView';
import {
  ChromeInstallBanner,
  OfflineIndicator,
  PWAInstallButton,
} from './components/PWAInstallButton';
import { RemindersAndSettingsView } from './components/RemindersAndSettingsView';
import { StartPage } from './components/StartPage';
import { SubjectsAndTagsView } from './components/SubjectsAndTagsView';
import { StudyDataProvider, useStudyData } from './context/StudyDataContext';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { sendStudyNotification } from './lib/reminders';
import { AttemptMode, McqAttempt } from './types/fmge';

type TabId = 'overview' | 'subjects' | 'logs' | 'leaderboard' | 'settings';

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'subjects', label: 'Subjects & Tags', shortLabel: 'Subjects', icon: BarChart3 },
  { id: 'logs', label: 'Log & Google Sheet', shortLabel: 'Sheets', icon: FileSpreadsheet },
  { id: 'leaderboard', label: 'Leaderboard', shortLabel: 'Ranks', icon: Trophy },
  { id: 'settings', label: 'Reminders & Setup', shortLabel: 'Setup', icon: Bell },
];

const AppShell: React.FC = () => {
  const {
    user,
    needsSheetAuth,
    linkedSheet,
    hasUnsyncedChanges,
    settings,
    analytics,
    signInWithGoogle,
    signOutUser,
  } = useStudyData();
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [showStartPage, setShowStartPage] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return localStorage.getItem('pulseprep-skip-start') !== 'true';
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<AttemptMode>('subject');
  const [modalSubjectId, setModalSubjectId] = useState<string | undefined>(undefined);
  const [editingAttempt, setEditingAttempt] = useState<McqAttempt | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('pulseprep-theme') === 'dark';
  });

  const lastRemindedDateRef = useRef<string>('');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('pulseprep-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('pulseprep-theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    if (!settings.reminderEnabled) return;
    const timer = window.setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const todayKey = `${now.toISOString().slice(0, 10)}_${settings.reminderTime}`;
      if (`${hh}:${mm}` === settings.reminderTime && lastRemindedDateRef.current !== todayKey) {
        lastRemindedDateRef.current = todayKey;
        sendStudyNotification(
          'FMGE Daily Practice Reminder',
          `You have logged ${analytics.todayMcqs} of ${settings.dailyMcqGoal} MCQs today. Open PulsePrep to record your session.`
        );
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [settings.reminderEnabled, settings.reminderTime, settings.dailyMcqGoal, analytics.todayMcqs]);

  const openLogger = (mode: AttemptMode = 'subject', subjectId?: string) => {
    setEditingAttempt(null);
    setModalMode(mode);
    setModalSubjectId(subjectId);
    setModalOpen(true);
  };

  const openEditor = (attempt: McqAttempt) => {
    setEditingAttempt(attempt);
    setModalMode(attempt.mode);
    setModalSubjectId(attempt.subjectId);
    setModalOpen(true);
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  if (showStartPage) {
    return (
      <>
        <StartPage
          onEnterDashboard={(skipFuture) => {
            if (typeof skipFuture === 'boolean') {
              localStorage.setItem('pulseprep-skip-start', skipFuture ? 'true' : 'false');
            }
            setShowStartPage(false);
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar (240px) */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setShowStartPage(true)}
            title="Open PulsePrep Start Page"
            className="text-left focus:outline-none"
          >
            <BrandLogo size="sm" showText />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'text-teal-800 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-nav-active"
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="absolute inset-0 rounded-lg bg-teal-50 dark:bg-teal-950/50 -z-0"
                  />
                )}
                <Icon className="w-4 h-4 shrink-0 relative z-10" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <PWAInstallButton />

          {user ? (
            <div className="space-y-2">
              <div className="text-xs">
                <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                  {user.displayName || settings.displayName}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {linkedSheet
                    ? `Sheet: ${linkedSheet.title}`
                    : needsSheetAuth
                      ? 'Reconnect Google Sheets'
                      : 'Google Connected'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {needsSheetAuth && (
                  <button
                    onClick={signInWithGoogle}
                    className="flex-1 px-2.5 py-1.5 rounded-md bg-teal-700 text-white text-[11px] font-medium hover:bg-teal-800 transition-colors whitespace-nowrap"
                  >
                    Connect Sheet
                  </button>
                )}
                <button
                  onClick={signOutUser}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-3 h-3" />
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <GoogleSignInButton onClick={signInWithGoogle} label="Sign in with Google" />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Optional: sync to your free Google Spreadsheet & Leaderboard.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Compact Sticky Top Bar */}
        <header className="h-[52px] lg:h-16 sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setShowStartPage(true)}
              aria-label="Open PulsePrep Start Page"
              className="lg:hidden inline-flex items-center gap-2 shrink-0"
            >
              <BrandLogo size="sm" />
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
                PulsePrep
              </span>
            </button>
            <span className="lg:hidden text-slate-300 dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {activeNav.label}
            </h1>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            <span>{settings.examSession}</span>
            <span aria-hidden="true">·</span>
            <span>{isOnline ? 'Offline-Ready' : 'Offline Mode'}</span>
            {linkedSheet && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  onClick={() => setActiveTab('logs')}
                  className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
                >
                  {hasUnsyncedChanges ? 'Sheet Sync Pending' : 'Google Sheet Linked'}
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {needsSheetAuth ? (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="lg:hidden min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('logs')}
                className="lg:hidden min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-teal-700 dark:text-teal-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {hasUnsyncedChanges ? 'Sync' : 'Sheet'}
              </button>
            )}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => openLogger('subject')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-teal-700 text-white text-xs sm:text-sm font-medium hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Log MCQs
            </motion.button>
          </div>
        </header>

        <main className="flex-1 max-w-[1200px] w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6">
          <ChromeInstallBanner />
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
            >
              {activeTab === 'overview' && (
                <OverviewView
                  onOpenLogger={openLogger}
                  onEditAttempt={openEditor}
                  onNavigateTab={setActiveTab}
                />
              )}
              {activeTab === 'subjects' && <SubjectsAndTagsView />}
              {activeTab === 'logs' && (
                <LogAndSpreadsheetView
                  onOpenLogger={openLogger}
                  onEditAttempt={openEditor}
                />
              )}
              {activeTab === 'leaderboard' && <LeaderboardView />}
              {activeTab === 'settings' && (
                <RemindersAndSettingsView
                  darkMode={darkMode}
                  onToggleDarkMode={() => setDarkMode((prev) => !prev)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Fixed Smartphone Bottom Tab Bar (56px, thumb zone) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-indicator"
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-teal-700 dark:bg-teal-400"
                />
              )}
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <AttemptModal
        isOpen={modalOpen}
        editingAttempt={editingAttempt}
        defaultMode={modalMode}
        defaultSubjectId={modalSubjectId}
        onClose={() => setModalOpen(false)}
      />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <StudyDataProvider>
          <AppShell />
        </StudyDataProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
