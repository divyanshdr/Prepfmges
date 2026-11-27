import React, { useState } from 'react';
import { Download, ExternalLink, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isChromeMobile, isInIframe, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
        Install Chrome App
      </button>
    );
  }

  if (isIOS || isChromeMobile) {
    const currentUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';

    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
          Install Mobile App
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4">
            <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border-t sm:border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-xl">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {isIOS ? 'Install PulsePrep on iPhone or iPad' : 'Install PulsePrep in Chrome Mobile'}
              </h3>
              {isIOS ? (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  1. Tap the <strong>Share</strong> icon in Safari.
                  <br />
                  2. Scroll down and select <strong>Add to Home Screen</strong> for full offline study access.
                </p>
              ) : (
                <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed space-y-2">
                  <p>
                    1. Tap the <strong>⋮</strong> menu in Google Chrome.
                    <br />
                    2. Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </p>
                  {isInIframe && currentUrl && (
                    <a
                      href={currentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open standalone tab first if Install is hidden
                    </a>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-teal-700 py-2 text-sm font-medium text-white hover:bg-teal-800 transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const ChromeInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, isChromeMobile, isInIframe, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('pulseprep-chrome-banner-dismissed') === '1';
  });

  if (dismissed || isInstalled || (!isInstallable && !isChromeMobile)) {
    return null;
  }

  const currentUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem('pulseprep-chrome-banner-dismissed', '1');
  };

  return (
    <div className="mb-4 rounded-2xl border border-teal-200 dark:border-teal-900 bg-teal-50/80 dark:bg-teal-950/40 px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <Smartphone className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
        <div className="text-xs text-teal-900 dark:text-teal-200 min-w-0">
          <span className="font-semibold">
            {isInstallable ? 'Install PulsePrep in Chrome' : 'Chrome Mobile Detected'}
          </span>
          <span className="hidden sm:inline text-teal-700 dark:text-teal-300">
            {isInstallable
              ? ' — Add to your home screen for instant offline access.'
              : ' — Tap Chrome ⋮ menu → Install app.'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {isInstallable ? (
          <button
            type="button"
            onClick={install}
            className="min-h-[36px] px-3 py-1 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            Install
          </button>
        ) : (
          isInIframe &&
          currentUrl && (
            <a
              href={currentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              Open Tab
              <ExternalLink className="w-3 h-3" />
            </a>
          )
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — All logs saved locally to your device</span>
    </div>
  );
};
