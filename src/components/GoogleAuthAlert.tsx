import React, { useState } from 'react';
import { AlertCircle, Check, Copy, ExternalLink } from 'lucide-react';
import { FIREBASE_PROJECT_ID } from '../lib/firebase';

interface GoogleAuthAlertProps {
  error: string | null;
}

export const GoogleAuthAlert: React.FC<GoogleAuthAlertProps> = ({ error }) => {
  const [copied, setCopied] = useState(false);

  if (!error) return null;

  const isUnauthorizedDomain = error.startsWith('UNAUTHORIZED_DOMAIN:');
  const domain = isUnauthorizedDomain
    ? error.replace('UNAUTHORIZED_DOMAIN:', '').trim()
    : typeof window !== 'undefined'
      ? window.location.hostname
      : '';

  if (!isUnauthorizedDomain) {
    return (
      <div
        role="alert"
        className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5"
      >
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <span className="leading-relaxed">{error}</span>
      </div>
    );
  }

  const firebaseAuthSettingsUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`;

  const handleCopyDomain = async () => {
    try {
      await navigator.clipboard.writeText(domain);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      role="alert"
      className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200 space-y-2.5"
    >
      <div className="flex items-start gap-2">
        <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold">
            Authorize <span className="font-mono">{domain}</span> for Google Sign-In
          </div>
          <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
            Firebase blocks Google Sign-In on new domains until allowlisted. Open Firebase Authentication Settings, click <strong>Authorized domains → Add domain</strong>, and paste <span className="font-mono font-semibold">{domain}</span>.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pl-6">
        <button
          type="button"
          onClick={handleCopyDomain}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-amber-100/50 transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              Copied {domain}
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy {domain}
            </>
          )}
        </button>

        <a
          href={firebaseAuthSettingsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 transition-colors"
        >
          Open Firebase Authorized Domains
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};
