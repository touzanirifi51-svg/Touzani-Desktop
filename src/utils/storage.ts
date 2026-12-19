import type {
  AlarmSound,
  FocusStats,
  Subtask,
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  ThemeMode,
} from '../types';

export const STORAGE_KEY = 'Touzani_Desktop_v1';
export const SCRATCHPAD_KEY = 'Touzani_Scratchpad_v1';
export const THEME_KEY = 'Touzani_Theme_v1';
export const SOUND_KEY = 'Touzani_AlarmSound_v1';
export const FOCUS_STATS_KEY = 'Touzani_FocusStats_v1';

const VALID_PRIORITIES = new Set<TaskPriority>(['low', 'medium', 'high']);
const VALID_STATUSES = new Set<TaskStatus>(['todo', 'in_progress', 'done']);
const VALID_CATEGORIES = new Set<TaskCategory>([
  'work',
  'personal',
  'study',
  'health',
  'finance',
]);
const VALID_SOUNDS = new Set<AlarmSound>(['gentle', 'classic', 'digital']);

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function isValidTimeString(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isValidDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

export function getDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTomorrowDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return getDateKey(d);
}

export function getClockInfo(date: Date): {
  timeFull: string;
  hhmm: string;
  dateKey: string;
  dateLabel: string;
} {
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());
  const dateKey = getDateKey(date);

  let dateLabel = dateKey;
  try {
    dateLabel = new Intl.DateTimeFormat('ar-MA', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    // Fallback to ISO date.
  }

  return {
    timeFull: `${hours}:${minutes}:${seconds}`,
    hhmm: `${hours}:${minutes}`,
    dateKey,
    dateLabel,
  };
}

export function formatShortDate(dateKey: string): string {
  if (!dateKey) {
    return '';
  }
  const today = getDateKey();
  const tomorrow = getTomorrowDateKey();
  if (dateKey === today) {
    return 'اليوم';
  }
  if (dateKey === tomorrow) {
    return 'غداً';
  }
  const [year, month, day] = dateKey.split('-').map(Number);
  if (!year || !month || !day) {
    return dateKey;
  }
  try {
    return new Intl.DateTimeFormat('ar-MA', {
      day: 'numeric',
      month: 'short',
    }).format(new Date(year, month - 1, day));
  } catch {
    return dateKey;
  }
}

export function getSnoozedTime(minutesAhead: number): { time: string; date: string } {
  const future = new Date(Date.now() + minutesAhead * 60_000);
  return {
    time: `${pad2(future.getHours())}:${pad2(future.getMinutes())}`,
    date: getDateKey(future),
  };
}

function normalizeSubtasks(raw: unknown): Subtask[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const result: Subtask[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const rec = item as Record<string, unknown>;
    const text = typeof rec.text === 'string' ? rec.text.trim() : '';
    if (!text) {
      continue;
    }
    result.push({
      id: typeof rec.id === 'string' && rec.id.trim() ? rec.id : generateId(),
      text,
      done: typeof rec.done === 'boolean' ? rec.done : false,
    });
  }
  return result;
}

export function normalizeTasks(raw: unknown): Task[] | null {
  if (!Array.isArray(raw)) {
    return null;
  }

  const normalized: Task[] = [];
  const today = getDateKey();

  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const record = item as Record<string, unknown>;
    const rawText =
      typeof record.text === 'string'
        ? record.text
        : typeof record.title === 'string'
          ? record.title
          : typeof record.name === 'string'
            ? record.name
            : '';
    const text = rawText.trim();
    if (!text) {
      continue;
    }

    const rawTime = typeof record.time === 'string' ? record.time.trim() : '';
    const time = isValidTimeString(rawTime) ? rawTime : '';

    const rawDate = typeof record.date === 'string' ? record.date.trim() : '';
    const date = isValidDateString(rawDate) ? rawDate : time ? today : '';

    const legacyDone =
      typeof record.done === 'boolean'
        ? record.done
        : typeof record.completed === 'boolean'
          ? record.completed
          : false;

    const rawStatus =
      typeof record.status === 'string' && VALID_STATUSES.has(record.status as TaskStatus)
        ? (record.status as TaskStatus)
        : legacyDone
          ? 'done'
          : 'todo';

    const done = rawStatus === 'done';

    const priority: TaskPriority =
      typeof record.priority === 'string' && VALID_PRIORITIES.has(record.priority as TaskPriority)
        ? (record.priority as TaskPriority)
        : 'low';

    const category: TaskCategory =
      typeof record.category === 'string' && VALID_CATEGORIES.has(record.category as TaskCategory)
        ? (record.category as TaskCategory)
        : 'personal';

    const starred = typeof record.starred === 'boolean' ? record.starred : priority === 'high';
    const notes = typeof record.notes === 'string' ? record.notes : '';
    const subtasks = normalizeSubtasks(record.subtasks);

    const id =
      typeof record.id === 'string' && record.id.trim()
        ? record.id
        : typeof record.id === 'number'
          ? String(record.id)
          : generateId();

    const createdAt =
      typeof record.createdAt === 'number' && Number.isFinite(record.createdAt)
        ? record.createdAt
        : Date.now();

    const lastAlertedKey =
      typeof record.lastAlertedKey === 'string' ? record.lastAlertedKey : undefined;

    normalized.push({
      id,
      text,
      time,
      date,
      done,
      status: rawStatus,
      priority,
      category,
      starred,
      notes,
      subtasks,
      createdAt,
      ...(lastAlertedKey ? { lastAlertedKey } : {}),
    });
  }

  return normalized;
}

export function loadTasks(): Task[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return [];
    }
    const parsed: unknown = JSON.parse(saved);
    return normalizeTasks(parsed) ?? [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}

export function createTask(input: {
  text: string;
  time?: string;
  date?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  starred?: boolean;
}): Task {
  const cleanTime = input.time && isValidTimeString(input.time.trim()) ? input.time.trim() : '';
  const cleanDate =
    input.date && isValidDateString(input.date.trim())
      ? input.date.trim()
      : getDateKey();

  return {
    id: generateId(),
    text: input.text.trim(),
    time: cleanTime,
    date: cleanDate,
    done: false,
    status: 'todo',
    priority: input.priority ?? 'low',
    category: input.category ?? 'personal',
    starred: input.starred ?? false,
    notes: '',
    subtasks: [],
    createdAt: Date.now(),
  };
}

export function loadScratchpad(): string {
  try {
    return window.localStorage.getItem(SCRATCHPAD_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveScratchpad(content: string): void {
  try {
    window.localStorage.setItem(SCRATCHPAD_KEY, content);
  } catch {
    // Ignore safely.
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore safely.
  }
}

export function loadAlarmSound(): AlarmSound {
  try {
    const saved = window.localStorage.getItem(SOUND_KEY);
    if (saved && VALID_SOUNDS.has(saved as AlarmSound)) {
      return saved as AlarmSound;
    }
    return 'gentle';
  } catch {
    return 'gentle';
  }
}

export function saveAlarmSound(sound: AlarmSound): void {
  try {
    window.localStorage.setItem(SOUND_KEY, sound);
  } catch {
    // Ignore safely.
  }
}

export function loadFocusStats(): FocusStats {
  const today = getDateKey();
  try {
    const raw = window.localStorage.getItem(FOCUS_STATS_KEY);
    if (!raw) {
      return { dateKey: today, sessions: 0, totalMinutes: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<FocusStats>;
    if (parsed.dateKey !== today) {
      return { dateKey: today, sessions: 0, totalMinutes: 0 };
    }
    return {
      dateKey: today,
      sessions: typeof parsed.sessions === 'number' ? parsed.sessions : 0,
      totalMinutes: typeof parsed.totalMinutes === 'number' ? parsed.totalMinutes : 0,
    };
  } catch {
    return { dateKey: today, sessions: 0, totalMinutes: 0 };
  }
}

export function saveFocusStats(stats: FocusStats): void {
  try {
    window.localStorage.setItem(FOCUS_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore safely.
  }
}

export function exportBackupToFile(tasks: Task[], scratchpad: string): string {
  const dateKey = getDateKey();
  const filename = `touzani-desktop-backup-${dateKey}.json`;
  const payload = JSON.stringify(
    {
      app: 'Touzani Desktop',
      version: 2,
      exportedAt: new Date().toISOString(),
      tasks,
      scratchpad,
    },
    null,
    2,
  );
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}

export function parseBackupJson(raw: unknown): { tasks: Task[]; scratchpad?: string } | null {
  if (Array.isArray(raw)) {
    const tasks = normalizeTasks(raw);
    return tasks ? { tasks } : null;
  }
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    if (Array.isArray(rec.tasks)) {
      const tasks = normalizeTasks(rec.tasks);
      if (!tasks) {
        return null;
      }
      return {
        tasks,
        scratchpad: typeof rec.scratchpad === 'string' ? rec.scratchpad : undefined,
      };
    }
  }
  return null;
}
