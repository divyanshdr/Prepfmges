import { ERROR_FOCUS_OPTIONS, FMGE_SUBJECTS, GT_SUBJECT } from '../data/fmgeSubjects';
import { CustomTagItem, ErrorFocusType, McqAttempt, UserSettings } from '../types/fmge';
import { getDefaultSettings } from './offlineStore';

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  sheetTitles: string[];
  spreadsheetUrl: string;
}

const ATTEMPT_HEADERS = [
  'ID',
  'Date',
  'Mode',
  'SubjectId',
  'SubjectName',
  'Correct',
  'Wrong',
  'Skipped',
  'Total',
  'Net_Pct',
  'Duration_Min',
  'Custom_Tags',
  'Error_Focus',
  'Notes',
  'CreatedAt',
  'UpdatedAt',
];

const TAG_HEADERS = ['ID', 'Tag_Name', 'SubjectId', 'CreatedAt'];
const SETTING_HEADERS = ['Key', 'Value'];

async function sheetsFetch(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    if (res.status === 401) {
      throw new Error('Google session expired. Please click "Sign in with Google" to reconnect your spreadsheet.');
    }
    throw new Error(`Google Sheets API error (${res.status}): ${body || res.statusText}`);
  }

  return res.json();
}

export async function findPulsePrepSpreadsheets(
  accessToken: string
): Promise<DriveSpreadsheetFile[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
  const data = await sheetsFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime desc&pageSize=20&fields=${fields}`,
    accessToken
  );
  return Array.isArray(data.files) ? data.files : [];
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const data = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`,
    accessToken
  );

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'FMGE Tracker',
    sheetTitles: Array.isArray(data.sheets)
      ? data.sheets.map((s: { properties?: { title?: string } }) => s.properties?.title || '')
      : [],
    spreadsheetUrl:
      data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}`,
  };
}

export async function createPulsePrepSpreadsheet(
  accessToken: string,
  title = 'PulsePrep FMGE Tracker'
): Promise<SpreadsheetMetadata> {
  const created = await sheetsFetch('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: [
        { properties: { title: 'Attempts', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'Tags', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'Settings', gridProperties: { frozenRowCount: 1 } } },
      ],
    }),
  });

  const spreadsheetId = created.spreadsheetId as string;

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: 'Attempts!A1:P1', values: [ATTEMPT_HEADERS] },
          { range: 'Tags!A1:D1', values: [TAG_HEADERS] },
          { range: 'Settings!A1:B1', values: [SETTING_HEADERS] },
        ],
      }),
    }
  );

  return {
    spreadsheetId,
    title,
    sheetTitles: ['Attempts', 'Tags', 'Settings'],
    spreadsheetUrl:
      created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}`,
  };
}

async function ensureRequiredTabs(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  const missing = ['Attempts', 'Tags', 'Settings'].filter(
    (tab) => !meta.sheetTitles.includes(tab)
  );

  if (missing.length > 0) {
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missing.map((title) => ({
            addSheet: { properties: { title, gridProperties: { frozenRowCount: 1 } } },
          })),
        }),
      }
    );
    return getSpreadsheetMetadata(accessToken, spreadsheetId);
  }
  return meta;
}

export async function writeToGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  attempts: McqAttempt[],
  tags: CustomTagItem[],
  settings: UserSettings
): Promise<SpreadsheetMetadata> {
  const meta = await ensureRequiredTabs(accessToken, spreadsheetId);

  // Clear existing ranges first so deleted rows don't linger
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: ['Attempts!A1:P5000', 'Tags!A1:D2000', 'Settings!A1:B50'],
      }),
    }
  );

  const attemptRows = attempts.map((a) => {
    const total = a.correct + a.wrong + a.skipped;
    const netPct = total > 0 ? Number(((a.correct / total) * 100).toFixed(1)) : 0;
    return [
      a.id,
      a.date,
      a.mode === 'gt' ? 'GT' : 'Subject',
      a.subjectId,
      a.subjectName,
      a.correct,
      a.wrong,
      a.skipped,
      total,
      netPct,
      a.durationMinutes,
      a.customTags.join('; '),
      a.errorFocus,
      a.notes,
      a.createdAt,
      a.updatedAt,
    ];
  });

  const tagRows = tags.map((t) => [t.id, t.name, t.subjectId, t.createdAt]);

  const settingRows: [string, string | number | boolean][] = [
    ['displayName', settings.displayName],
    ['examSession', settings.examSession],
    ['targetExamDate', settings.targetExamDate],
    ['dailyMcqGoal', settings.dailyMcqGoal],
    ['reminderEnabled', settings.reminderEnabled],
    ['reminderTime', settings.reminderTime],
    ['leaderboardOptIn', settings.leaderboardOptIn],
  ];

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: 'Attempts!A1', values: [ATTEMPT_HEADERS, ...attemptRows] },
          { range: 'Tags!A1', values: [TAG_HEADERS, ...tagRows] },
          { range: 'Settings!A1', values: [SETTING_HEADERS, ...settingRows] },
        ],
      }),
    }
  );

  return meta;
}

export async function readFromGoogleSheet(
  accessToken: string,
  spreadsheetId: string
): Promise<{
  metadata: SpreadsheetMetadata;
  attempts: McqAttempt[];
  tags: CustomTagItem[];
  settings: Partial<UserSettings>;
}> {
  const metadata = await getSpreadsheetMetadata(accessToken, spreadsheetId);
  const attemptsTab = metadata.sheetTitles.includes('Attempts')
    ? 'Attempts'
    : metadata.sheetTitles[0];

  const ranges: string[] = [];
  if (attemptsTab) ranges.push(`${attemptsTab}!A1:P5000`);
  if (metadata.sheetTitles.includes('Tags')) ranges.push('Tags!A1:D2000');
  if (metadata.sheetTitles.includes('Settings')) ranges.push('Settings!A1:B50');

  if (ranges.length === 0) {
    return { metadata, attempts: [], tags: [], settings: {} };
  }

  const queryRanges = ranges.map((r) => `ranges=${encodeURIComponent(r)}`).join('&');
  const res = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchGet?${queryRanges}`,
    accessToken
  );

  const valueRanges: { range: string; values?: string[][] }[] = res.valueRanges ?? [];
  const attemptsSheetValues = valueRanges[0]?.values ?? [];
  const tagsSheetValues = metadata.sheetTitles.includes('Tags')
    ? valueRanges[1]?.values ?? []
    : [];
  const settingsSheetValues = metadata.sheetTitles.includes('Settings')
    ? valueRanges[metadata.sheetTitles.includes('Tags') ? 2 : 1]?.values ?? []
    : [];

  // Parse Attempts flexibly by header names (works with PulsePrep tab OR custom user Google Sheet!)
  const attempts: McqAttempt[] = [];
  if (attemptsSheetValues.length >= 2) {
    const headers = attemptsSheetValues[0].map((h) => String(h).trim().toLowerCase());
    const findCol = (keys: string[]) =>
      headers.findIndex((h) => keys.some((k) => h === k || h.includes(k)));

    const iId = findCol(['id']);
    const iDate = findCol(['date']);
    const iMode = findCol(['mode', 'type']);
    const iSubId = findCol(['subjectid']);
    const iSubName = findCol(['subjectname', 'subject']);
    const iCorrect = findCol(['correct']);
    const iWrong = findCol(['wrong', 'incorrect']);
    const iSkipped = findCol(['skipped', 'skip']);
    const iDur = findCol(['duration', 'min']);
    const iTags = findCol(['tag']);
    const iError = findCol(['error', 'focus']);
    const iNotes = findCol(['note']);
    const iCreated = findCol(['created']);
    const iUpdated = findCol(['updated']);

    const nowIso = new Date().toISOString();

    for (let r = 1; r < attemptsSheetValues.length; r += 1) {
      const row = attemptsSheetValues[r];
      const dateVal = String(row[iDate] ?? '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) continue;

      const correct = Math.max(0, Math.min(500, parseInt(String(row[iCorrect] ?? '0'), 10) || 0));
      const wrong = Math.max(0, Math.min(500, parseInt(String(row[iWrong] ?? '0'), 10) || 0));
      const skipped =
        iSkipped >= 0
          ? Math.max(0, Math.min(500, parseInt(String(row[iSkipped] ?? '0'), 10) || 0))
          : 0;
      if (correct + wrong + skipped < 1) continue;

      const modeStr = String(iMode >= 0 ? row[iMode] ?? '' : '').toLowerCase();
      const subIdRaw = String(iSubId >= 0 ? row[iSubId] ?? '' : '').toLowerCase();
      const subNameRaw = String(iSubName >= 0 ? row[iSubName] ?? '' : '').toLowerCase();
      const isGt =
        modeStr === 'gt' ||
        modeStr.includes('grand') ||
        subIdRaw === 'full-gt' ||
        subNameRaw.includes('grand');

      const matchedSub = isGt
        ? GT_SUBJECT
        : FMGE_SUBJECTS.find(
            (s) =>
              s.id === subIdRaw ||
              s.name.toLowerCase() === subNameRaw ||
              s.shortName.toLowerCase() === subNameRaw ||
              s.name.toLowerCase().includes(subNameRaw)
          ) ?? FMGE_SUBJECTS[0];

      const rawTags =
        iTags >= 0 && row[iTags]
          ? String(row[iTags])
              .split(/[;|]/)
              .map((t) => t.trim().slice(0, 40))
              .filter(Boolean)
              .slice(0, 10)
          : [];

      const errRaw = String(iError >= 0 ? row[iError] ?? 'None' : 'None');
      const matchedErr =
        ERROR_FOCUS_OPTIONS.find((o) => o.toLowerCase() === errRaw.toLowerCase()) ?? 'None';

      attempts.push({
        id:
          (iId >= 0 && String(row[iId] ?? '').trim()) ||
          `gs_${Date.now()}_${r}_${Math.random().toString(36).slice(2, 6)}`,
        mode: isGt ? 'gt' : 'subject',
        subjectId: matchedSub.id,
        subjectName: matchedSub.name,
        date: dateVal,
        correct,
        wrong,
        skipped,
        durationMinutes:
          iDur >= 0 ? Math.max(0, Math.min(600, parseInt(String(row[iDur] ?? '0'), 10) || 0)) : 0,
        customTags: rawTags,
        errorFocus: matchedErr as ErrorFocusType,
        notes: iNotes >= 0 ? String(row[iNotes] ?? '').slice(0, 500) : '',
        createdAt: (iCreated >= 0 && String(row[iCreated] ?? '').trim()) || nowIso,
        updatedAt: (iUpdated >= 0 && String(row[iUpdated] ?? '').trim()) || nowIso,
      });
    }
  }

  // Parse Tags
  const tags: CustomTagItem[] = [];
  for (let r = 1; r < tagsSheetValues.length; r += 1) {
    const row = tagsSheetValues[r];
    const name = String(row[1] ?? '').trim().slice(0, 40);
    if (!name) continue;
    tags.push({
      id: String(row[0] ?? '').trim() || `tag_${r}`,
      name,
      subjectId: String(row[2] ?? '').trim().slice(0, 48),
      createdAt: String(row[3] ?? '').trim() || new Date().toISOString(),
    });
  }

  // Parse Settings
  const defaults = getDefaultSettings();
  const parsedSettings: Partial<UserSettings> = {};
  for (let r = 1; r < settingsSheetValues.length; r += 1) {
    const key = String(settingsSheetValues[r][0] ?? '').trim();
    const val = String(settingsSheetValues[r][1] ?? '').trim();
    if (!key) continue;
    if (key === 'displayName' && val) parsedSettings.displayName = val.slice(0, 60);
    if (key === 'examSession' && val) parsedSettings.examSession = val.slice(0, 40);
    if (key === 'targetExamDate' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
      parsedSettings.targetExamDate = val;
    }
    if (key === 'dailyMcqGoal') {
      parsedSettings.dailyMcqGoal = Math.max(10, Math.min(1000, parseInt(val, 10) || defaults.dailyMcqGoal));
    }
    if (key === 'reminderEnabled') parsedSettings.reminderEnabled = val.toLowerCase() === 'true';
    if (key === 'reminderTime' && /^\d{2}:\d{2}$/.test(val)) parsedSettings.reminderTime = val;
    if (key === 'leaderboardOptIn') parsedSettings.leaderboardOptIn = val.toLowerCase() === 'true';
  }

  return { metadata, attempts, tags, settings: parsedSettings };
}
