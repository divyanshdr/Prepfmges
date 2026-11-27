import { UserSettings } from '../types/fmge';

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'denied';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  return Notification.requestPermission();
}

export async function sendStudyNotification(title: string, body: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: './pwa-192x192.png',
          badge: './pwa-192x192.png',
          tag: 'pulseprep-daily-reminder',
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: './pwa-192x192.png',
    });
    return true;
  } catch {
    return false;
  }
}

export function downloadReminderIcs(settings: UserSettings): void {
  const [hourStr, minStr] = settings.reminderTime.split(':');
  const hour = Number(hourStr) || 20;
  const min = Number(minStr) || 0;

  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(hour).padStart(2, '0');
  const mm = String(min).padStart(2, '0');

  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, min, 0);
  const endDate = new Date(start.getTime() + 30 * 60000);
  const eh = String(endDate.getHours()).padStart(2, '0');
  const em = String(endDate.getMinutes()).padStart(2, '0');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PulsePrep FMGE//Study Reminder//EN',
    'BEGIN:VEVENT',
    `UID:pulseprep-daily-${Date.now()}@pulseprep.local`,
    `DTSTAMP:${y}${m}${d}T${hh}${mm}00`,
    `DTSTART:${y}${m}${d}T${hh}${mm}00`,
    `DTEND:${y}${m}${d}T${eh}${em}00`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:FMGE Daily Practice (${settings.dailyMcqGoal} MCQs)`,
    `DESCRIPTION:Log your daily Subject-Wise or GT MCQs in PulsePrep FMGE and review weak topic tags for ${settings.examSession}.`,
    'BEGIN:VALARM',
    'TRIGGER:-PT5M',
    'ACTION:DISPLAY',
    'DESCRIPTION:FMGE MCQ Practice Reminder',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'fmge-daily-study-reminder.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getGoogleCalendarReminderUrl(settings: UserSettings): string {
  const [hourStr, minStr] = settings.reminderTime.split(':');
  const hour = Number(hourStr) || 20;
  const min = Number(minStr) || 0;

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, min, 0);
  const end = new Date(start.getTime() + 30 * 60000);

  const fmt = (dt: Date) => {
    const yr = dt.getFullYear();
    const mo = String(dt.getMonth() + 1).padStart(2, '0');
    const da = String(dt.getDate()).padStart(2, '0');
    const hr = String(dt.getHours()).padStart(2, '0');
    const mn = String(dt.getMinutes()).padStart(2, '0');
    return `${yr}${mo}${da}T${hr}${mn}00`;
  };

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `FMGE Daily Practice (${settings.dailyMcqGoal} MCQs)`,
    dates: `${fmt(start)}/${fmt(end)}`,
    recur: 'RRULE:FREQ=DAILY',
    details: `Log your daily Subject-Wise or Grand Test MCQs in PulsePrep FMGE and review weak topic tags for ${settings.examSession}.`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

