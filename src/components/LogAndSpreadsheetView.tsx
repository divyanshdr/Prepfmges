import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unlink,
  Upload,
} from 'lucide-react';
import { useStudyData } from '../context/StudyDataContext';
import {
  downloadCsvFile,
  exportAttemptsToCsv,
  generateCsvTemplate,
} from '../lib/spreadsheet';
import { AttemptMode, McqAttempt } from '../types/fmge';
import { GtTrajectoryChart } from './Charts';
import { GoogleSignInButton } from './GoogleSignInButton';

interface LogAndSpreadsheetViewProps {
  onOpenLogger: (mode?: AttemptMode, subjectId?: string) => void;
  onEditAttempt: (attempt: McqAttempt) => void;
}

export const LogAndSpreadsheetView: React.FC<LogAndSpreadsheetViewProps> = ({
  onOpenLogger,
  onEditAttempt,
}) => {
  const {
    needsSheetAuth,
    isSyncing,
    hasUnsyncedChanges,
    syncError,
    linkedSheet,
    driveSheets,
    attempts,
    customTags,
    signInWithGoogle,
    refreshDriveSheets,
    createNewGoogleSheet,
    connectExistingGoogleSheet,
    pullFromGoogleSheet,
    pushToGoogleSheet,
    unlinkGoogleSheet,
    deleteAttempt,
    importCsvAttempts,
  } = useStudyData();

  const [modeFilter, setModeFilter] = useState<'all' | 'subject' | 'gt'>('all');
  const [search, setSearch] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [confirmPushOpen, setConfirmPushOpen] = useState(false);
  const [confirmDeleteAttempt, setConfirmDeleteAttempt] = useState<McqAttempt | null>(null);
  const [isDraggingCsv, setIsDraggingCsv] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const gtAttempts = useMemo(
    () => attempts.filter((a) => a.mode === 'gt'),
    [attempts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attempts.filter((a) => {
      if (modeFilter !== 'all' && a.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        a.subjectName.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q) ||
        a.customTags.some((t) => t.toLowerCase().includes(q)) ||
        a.date.includes(q)
      );
    });
  }, [attempts, modeFilter, search]);

  const handleExportCsv = () => {
    const csv = exportAttemptsToCsv(attempts);
    downloadCsvFile(`pulseprep-fmge-log-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  const handleDownloadTemplate = () => {
    downloadCsvFile('pulseprep-fmge-spreadsheet-template.csv', generateCsvTemplate());
  };

  const processCsvFile = async (file: File) => {
    const text = await file.text();
    const { importedCount, skippedRows } = await importCsvAttempts(text);
    setStatusMessage(
      importedCount > 0
        ? `Imported ${importedCount} attempt${importedCount === 1 ? '' : 's'} from ${file.name}${skippedRows > 0 ? ` (${skippedRows} invalid row(s) skipped)` : ''}.`
        : 'No valid rows found. Use the CSV template format (Date YYYY-MM-DD, Subject, Correct, Wrong, Skipped).'
    );
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processCsvFile(file);
    e.target.value = '';
  };

  const handleCsvDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingCsv(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processCsvFile(file);
    }
  };

  const handlePull = async () => {
    setStatusMessage('');
    try {
      const res = await pullFromGoogleSheet();
      setStatusMessage(
        `Loaded ${res.attemptsCount} attempt(s) and ${res.tagsCount} custom tag(s) from Google Sheets.`
      );
    } catch {
      // syncError displayed cleanly
    }
  };

  const handleConfirmedPush = async () => {
    setConfirmPushOpen(false);
    setStatusMessage('');
    try {
      await pushToGoogleSheet();
      setStatusMessage(
        `Synced ${attempts.length} attempt(s), ${customTags.length} tag(s), and settings to "${linkedSheet?.title}".`
      );
    } catch {
      // syncError displayed cleanly
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <GtTrajectoryChart gtAttempts={gtAttempts} />

      {/* Google Sheets Live Database Connector */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Google Spreadsheet Database Sync (100% Free)
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Store daily MCQ attempts, custom tags, and settings in your own Google Sheet alongside offline local IndexedDB storage.
            </p>
          </div>

          {needsSheetAuth && (
            <GoogleSignInButton
              onClick={signInWithGoogle}
              label="Connect Google Sheets"
            />
          )}
        </div>

        {syncError && (
          <div className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {syncError}
          </div>
        )}

        {statusMessage && (
          <div className="px-4 py-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900 text-xs text-teal-800 dark:text-teal-300">
            {statusMessage}
          </div>
        )}

        {!needsSheetAuth && linkedSheet && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <span className="truncate">{linkedSheet.title}</span>
                <a
                  href={linkedSheet.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline shrink-0"
                >
                  Open Sheet
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {linkedSheet.lastSyncedAt
                  ? `Last synced ${new Date(linkedSheet.lastSyncedAt).toLocaleString()}`
                  : 'Connected · Ready to sync'}
                {hasUnsyncedChanges ? ' · Local changes pending push' : ''}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePull}
                disabled={isSyncing}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                Pull Sheet
              </button>
              <button
                type="button"
                onClick={() => setConfirmPushOpen(true)}
                disabled={isSyncing}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                {isSyncing ? 'Syncing...' : 'Sync to Sheet'}
              </button>
              <button
                type="button"
                onClick={unlinkGoogleSheet}
                title="Disconnect this spreadsheet"
                className="col-span-2 sm:col-span-1 min-h-[44px] inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-500 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-900 transition-colors whitespace-nowrap"
              >
                <Unlink className="w-3.5 h-3.5" />
                Unlink
              </button>
            </div>
          </div>
        )}

        {!needsSheetAuth && !linkedSheet && (
          <div className="space-y-4 pt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => createNewGoogleSheet('PulsePrep FMGE Tracker')}
                disabled={isSyncing}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {isSyncing ? 'Creating...' : 'Create "PulsePrep FMGE Tracker" Sheet'}
              </button>
              <button
                type="button"
                onClick={refreshDriveSheets}
                disabled={isSyncing}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh My Sheets
              </button>
            </div>

            {driveSheets.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Existing PulsePrep spreadsheets in your Google Drive:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {driveSheets.map((file) => (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => connectExistingGoogleSheet(file.id)}
                      className="min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 hover:border-teal-600 text-left transition-colors"
                    >
                      <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {file.name}
                      </span>
                      <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400 shrink-0">
                        Connect
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={sheetUrlInput}
                onChange={(e) => setSheetUrlInput(e.target.value)}
                placeholder="Or paste an existing Google Sheet URL or ID..."
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="button"
                onClick={() => connectExistingGoogleSheet(sheetUrlInput)}
                disabled={!sheetUrlInput.trim() || isSyncing}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                Link Sheet ID
              </button>
            </div>
          </div>
        )}

        {/* Drag-and-Drop CSV Dropzone & Quick Export */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingCsv(true);
          }}
          onDragLeave={() => setIsDraggingCsv(false)}
          onDrop={handleCsvDrop}
          className={`rounded-xl border border-dashed p-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isDraggingCsv
              ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/30'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30'
          }`}
        >
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
              Drop a CSV spreadsheet here or tap Import CSV
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Works offline with Excel, Apple Numbers, or exported Google Sheets
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Template
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Import CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={attempts.length === 0}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export ({attempts.length})
            </button>
          </div>
        </div>
      </div>

      {/* Full Attempts Ledger */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Complete MCQ & Grand Test Ledger
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Showing {filtered.length} of {attempts.length} logged attempts
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'subject', label: 'Subject' },
                  { id: 'gt', label: 'GT' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setModeFilter(t.id)}
                  className={`flex-1 sm:flex-none min-h-[38px] px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    modeFilter === t.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:flex-none">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search subject, tag, date..."
                className="w-full sm:w-52 min-h-[42px] pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <button
              onClick={() => onOpenLogger('gt')}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Log GT
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No matching MCQ attempts found.
            </p>
            <button
              onClick={() => onOpenLogger('subject')}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Daily Attempt
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Tap List */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((a) => {
                const total = a.correct + a.wrong + a.skipped;
                const net = total > 0 ? (a.correct / total) * 100 : 0;
                return (
                  <div key={a.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onEditAttempt(a)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {a.subjectName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        <span className="font-mono">{a.date}</span>
                        {' · '}
                        <span className="font-mono">{a.correct}C/{a.wrong}W/{a.skipped}S</span>
                        {a.customTags.length > 0 ? ` · ${a.customTags[0]}` : ''}
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100 mr-1">
                        {net.toFixed(0)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAttempt(a)}
                        aria-label={`Delete ${a.subjectName} attempt`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                    <th className="py-2.5 px-6">Date</th>
                    <th className="py-2.5 px-4">Subject / Mode</th>
                    <th className="py-2.5 px-4">Tags & Error Pattern</th>
                    <th className="py-2.5 px-4 text-right">C / W / S</th>
                    <th className="py-2.5 px-4 text-right">Net %</th>
                    <th className="py-2.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filtered.map((a) => {
                    const total = a.correct + a.wrong + a.skipped;
                    const net = total > 0 ? (a.correct / total) * 100 : 0;
                    return (
                      <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-6 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {a.date}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {a.subjectName}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {a.mode === 'gt' ? 'Grand Test' : 'Subject-Wise'} · {total} Qs
                            {a.durationMinutes > 0 ? ` · ${a.durationMinutes}m` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="text-slate-700 dark:text-slate-300 truncate">
                            {a.customTags.length > 0 ? a.customTags.join(' · ') : 'No tags'}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {a.errorFocus !== 'None' ? a.errorFocus : ''}
                            {a.errorFocus !== 'None' && a.notes ? ' · ' : ''}
                            {a.notes}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="text-emerald-700 dark:text-emerald-400">{a.correct}</span>
                          {' / '}
                          <span className="text-rose-600 dark:text-rose-400">{a.wrong}</span>
                          {' / '}
                          <span className="text-amber-600 dark:text-amber-400">{a.skipped}</span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-slate-900 dark:text-slate-100">
                          {net.toFixed(1)}%
                        </td>
                        <td className="py-3 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => onEditAttempt(a)}
                              aria-label={`Edit ${a.subjectName} attempt`}
                              className="p-2 rounded-md text-slate-500 hover:text-teal-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setConfirmDeleteAttempt(a)}
                              aria-label={`Delete ${a.subjectName} attempt`}
                              className="p-2 rounded-md text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Explicit Confirmation Modal for Writing/Updating Google Sheet */}
      {confirmPushOpen && linkedSheet && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Confirm Google Spreadsheet Update
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              This will update the <strong>Attempts</strong>, <strong>Tags</strong>, and{' '}
              <strong>Settings</strong> tabs in your Google Sheet{' '}
              <strong>&ldquo;{linkedSheet.title}&rdquo;</strong> with{' '}
              <span className="font-mono font-semibold">{attempts.length}</span> MCQ attempt(s) and{' '}
              <span className="font-mono font-semibold">{customTags.length}</span> custom tag(s).
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmPushOpen(false)}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmedPush}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-xl bg-teal-700 text-white hover:bg-teal-800"
              >
                Confirm & Sync Sheet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal for Deleting an Attempt */}
      {confirmDeleteAttempt && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Delete MCQ Attempt?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Remove the <strong>{confirmDeleteAttempt.subjectName}</strong> log from{' '}
              <span className="font-mono">{confirmDeleteAttempt.date}</span> (
              {confirmDeleteAttempt.correct}C / {confirmDeleteAttempt.wrong}W /{' '}
              {confirmDeleteAttempt.skipped}S)?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAttempt(null)}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteAttempt.id;
                  setConfirmDeleteAttempt(null);
                  await deleteAttempt(id);
                }}
                className="min-h-[44px] px-4 py-2 text-xs font-medium rounded-xl bg-rose-600 text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
