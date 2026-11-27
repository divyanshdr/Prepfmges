import React, { useState } from 'react';
import { Bell, Calendar, Check, ExternalLink, LogOut, Moon, Sun, Trash2 } from 'lucide-react';
import { EXAM_SESSION_OPTIONS } from '../data/fmgeSubjects';
import { useStudyData } from '../context/StudyDataContext';
import {
  downloadReminderIcs,
  getGoogleCalendarReminderUrl,
  requestNotificationPermission,
  sendStudyNotification,
} from '../lib/reminders';
import { GoogleSignInButton } from './GoogleSignInButton';
import { PWAInstallButton } from './PWAInstallButton';

interface RemindersAndSettingsViewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export const RemindersAndSettingsView: React.FC<RemindersAndSettingsViewProps> = ({
  darkMode,
  onToggleDarkMode,
}) => {
  const {
    user,
    linkedSheet,
    settings,
    updateSettings,
    clearAllLocalData,
    attempts,
    signInWithGoogle,
    signOutUser,
  } = useStudyData();
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'default'
  );
  const [savedNotice, setSavedNotice] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleEnableNotifications = async () => {
    const perm = await requestNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      await updateSettings({ reminderEnabled: true });
      await sendStudyNotification(
        'PulsePrep FMGE Reminders Active',
        `Daily reminder scheduled for ${settings.reminderTime} (${settings.dailyMcqGoal} MCQs/day goal).`
      );
      setSavedNotice('Browser study notifications enabled.');
    } else {
      setSavedNotice('Browser notification permission was blocked. You can still download the .ics Calendar Reminder below.');
    }
  };

  const handleTestNotification = async () => {
    const sent = await sendStudyNotification(
      'FMGE Daily Practice Reminder',
      `Target: ${settings.dailyMcqGoal} MCQs today for ${settings.examSession}. Open PulsePrep to log your attempt.`
    );
    setSavedNotice(
      sent
        ? 'Test notification sent!'
        : 'Enable notification permissions first or use the Calendar .ics export.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Study Reminders */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Daily Study Reminders
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Stay consistent with browser alerts and recurring phone/desktop calendar reminders
              </p>
            </div>
            <Bell className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Reminder Time (Daily)
              </label>
              <input
                type="time"
                value={settings.reminderTime}
                onChange={(e) => updateSettings({ reminderTime: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Browser Alert Status
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    settings.reminderEnabled
                      ? updateSettings({ reminderEnabled: false })
                      : handleEnableNotifications()
                  }
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-colors border ${
                    settings.reminderEnabled && notifPermission === 'granted'
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {settings.reminderEnabled && notifPermission === 'granted'
                    ? 'Active (Click to Pause)'
                    : 'Enable Browser Alerts'}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleTestNotification}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Send Test Alert
            </button>
            <a
              href={getGoogleCalendarReminderUrl(settings)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 transition-colors"
            >
              <Calendar className="w-3.5 h-3.5" />
              Add to Google Calendar
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => downloadReminderIcs(settings)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Calendar className="w-3.5 h-3.5" />
              Download .ics Alarm
            </button>
          </div>

          {savedNotice && (
            <p className="text-xs font-medium text-teal-700 dark:text-teal-400 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              {savedNotice}
            </p>
          )}
        </div>

        {/* FMGE Study Goal & Profile */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              FMGE Target & Profile
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Calibrates your daily MCQ goal, countdown recommendations, and display name
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                maxLength={60}
                value={settings.displayName}
                onChange={(e) => updateSettings({ displayName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target FMGE Session
              </label>
              <select
                value={settings.examSession}
                onChange={(e) => updateSettings({ examSession: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                {EXAM_SESSION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Exam Date
              </label>
              <input
                type="date"
                value={settings.targetExamDate}
                onChange={(e) => updateSettings({ targetExamDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Daily MCQ Goal
              </label>
              <input
                type="number"
                min={10}
                max={1000}
                value={settings.dailyMcqGoal}
                onChange={(e) =>
                  updateSettings({ dailyMcqGoal: parseInt(e.target.value, 10) || 150 })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Google Account & Offline App Install */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Google Account & Offline App Install
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {user
              ? `Signed in as ${user.displayName || user.email}${linkedSheet ? ` · Sheet: ${linkedSheet.title}` : ''}`
              : 'Sign in to sync with Google Sheets or install PulsePrep on your phone home screen for offline use.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <PWAInstallButton />
          {user ? (
            <button
              type="button"
              onClick={signOutUser}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          ) : (
            <GoogleSignInButton onClick={signInWithGoogle} />
          )}
        </div>
      </div>

      {/* Appearance, Offline Storage & Data Management */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Appearance & Offline Storage
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All logs are stored 100% free locally in IndexedDB for instant offline study, with optional Google Sheets sync.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            disabled={attempts.length === 0}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Local Data
          </button>
        </div>
      </div>

      {confirmClearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Clear Local Device Data?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              This removes all {attempts.length} locally stored MCQ attempts and custom tags on this browser. Any data already synced to your Google Spreadsheet will remain untouched in Google Sheets.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmClearOpen(false);
                  await clearAllLocalData();
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-rose-600 text-white hover:bg-rose-700"
              >
                Clear Local Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
