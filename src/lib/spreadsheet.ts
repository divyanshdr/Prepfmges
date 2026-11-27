import { ERROR_FOCUS_OPTIONS, FMGE_SUBJECTS, GT_SUBJECT } from '../data/fmgeSubjects';
import { ErrorFocusType, McqAttempt } from '../types/fmge';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportAttemptsToCsv(attempts: McqAttempt[]): string {
  const headers = [
    'Date',
    'Mode',
    'Subject',
    'Correct',
    'Wrong',
    'Skipped',
    'Total',
    'Accuracy_Pct',
    'Duration_Min',
    'Custom_Tags',
    'Error_Focus',
    'Notes',
  ];

  const rows = attempts.map((a) => {
    const total = a.correct + a.wrong + a.skipped;
    const acc = a.correct + a.wrong > 0 ? ((a.correct / (a.correct + a.wrong)) * 100).toFixed(1) : '0.0';
    return [
      escapeCsvCell(a.date),
      escapeCsvCell(a.mode === 'gt' ? 'GT' : 'Subject'),
      escapeCsvCell(a.subjectName),
      a.correct,
      a.wrong,
      a.skipped,
      total,
      acc,
      a.durationMinutes,
      escapeCsvCell(a.customTags.join('; ')),
      escapeCsvCell(a.errorFocus),
      escapeCsvCell(a.notes),
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateCsvTemplate(): string {
  const headers = [
    'Date',
    'Mode',
    'Subject',
    'Correct',
    'Wrong',
    'Skipped',
    'Duration_Min',
    'Custom_Tags',
    'Error_Focus',
    'Notes',
  ];
  const sampleRow1 = [
    '2026-11-26',
    'Subject',
    'Community Medicine (PSM)',
    '38',
    '10',
    '2',
    '42',
    'Epidemiology; Biostatistics',
    'Fact Recall',
    'Reviewed 2x2 table sensitivity formulas',
  ];
  const sampleRow2 = [
    '2026-11-24',
    'GT',
    'Full Syllabus Grand Test (GT)',
    '174',
    '112',
    '14',
    '180',
    'Paper II (Clinical); Image-Based Questions',
    'Time Pressure',
    'GT #4 baseline',
  ];
  return [
    headers.join(','),
    sampleRow1.map(escapeCsvCell).join(','),
    sampleRow2.map(escapeCsvCell).join(','),
  ].join('\n');
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseSpreadsheetCsv(csvText: string): {
  imported: McqAttempt[];
  skippedRows: number;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { imported: [], skippedRows: 0 };
  }

  const headerCells = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (names: string[]) => headerCells.findIndex((h) => names.some((n) => h.includes(n)));

  const iDate = idx(['date']);
  const iMode = idx(['mode', 'type']);
  const iSubject = idx(['subject']);
  const iCorrect = idx(['correct']);
  const iWrong = idx(['wrong', 'incorrect']);
  const iSkipped = idx(['skip']);
  const iDuration = idx(['duration', 'min']);
  const iTags = idx(['tag']);
  const iError = idx(['error', 'focus']);
  const iNotes = idx(['note']);

  const imported: McqAttempt[] = [];
  let skippedRows = 0;
  const nowIso = new Date().toISOString();

  for (let r = 1; r < lines.length; r += 1) {
    const row = parseCsvLine(lines[r]);
    const dateVal = iDate >= 0 ? row[iDate] : '';
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(dateVal) ? dateVal : '';
    const correct = Math.max(0, Math.min(500, parseInt(row[iCorrect] ?? '0', 10) || 0));
    const wrong = Math.max(0, Math.min(500, parseInt(row[iWrong] ?? '0', 10) || 0));
    const skipped = iSkipped >= 0 ? Math.max(0, Math.min(500, parseInt(row[iSkipped] ?? '0', 10) || 0)) : 0;

    if (!validDate || correct + wrong + skipped < 1 || correct + wrong + skipped > 500) {
      skippedRows += 1;
      continue;
    }

    const modeRaw = (iMode >= 0 ? row[iMode] : '').toLowerCase();
    const subjectRaw = (iSubject >= 0 ? row[iSubject] : '').toLowerCase();
    const isGt = modeRaw === 'gt' || modeRaw.includes('grand') || subjectRaw.includes('gt') || subjectRaw.includes('grand');

    let matchedSubject = GT_SUBJECT;
    if (!isGt) {
      matchedSubject =
        FMGE_SUBJECTS.find(
          (s) =>
            s.id.toLowerCase() === subjectRaw ||
            s.name.toLowerCase() === subjectRaw ||
            s.shortName.toLowerCase() === subjectRaw ||
            s.name.toLowerCase().includes(subjectRaw)
        ) ?? FMGE_SUBJECTS[0];
    }

    const rawTags = iTags >= 0 && row[iTags]
      ? row[iTags]
          .split(/[;|]/)
          .map((t) => t.trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 10)
      : [];

    const errorRaw = iError >= 0 ? row[iError] : 'None';
    const matchedError =
      ERROR_FOCUS_OPTIONS.find((e) => e.toLowerCase() === errorRaw.toLowerCase()) ?? 'None';

    imported.push({
      id: `imp_${Date.now()}_${r}_${Math.random().toString(36).slice(2, 7)}`,
      mode: isGt ? 'gt' : 'subject',
      subjectId: matchedSubject.id,
      subjectName: matchedSubject.name,
      date: validDate,
      correct,
      wrong,
      skipped,
      durationMinutes: iDuration >= 0 ? Math.max(0, Math.min(600, parseInt(row[iDuration] ?? '0', 10) || 0)) : 0,
      customTags: rawTags,
      errorFocus: matchedError as ErrorFocusType,
      notes: iNotes >= 0 ? (row[iNotes] ?? '').slice(0, 500) : '',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return { imported, skippedRows };
}
