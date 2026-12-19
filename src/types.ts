export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskCategory = 'work' | 'personal' | 'study' | 'health' | 'finance';

export type SmartView = 'today' | 'scheduled' | 'starred' | 'completed' | 'all';
export type ViewMode = 'table' | 'kanban' | 'timeline' | 'analytics' | 'install';
export type DockTab = 'focus' | 'notes' | 'inspector';
export type PomodoroMode = 'focus' | 'short_break' | 'long_break';
export type AlarmSound = 'gentle' | 'classic' | 'digital';
export type ThemeMode = 'light' | 'dark';

export interface Subtask {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  text: string;
  time: string; // "HH:MM" or ""
  date: string; // "YYYY-MM-DD" or ""
  done: boolean;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  starred: boolean;
  notes: string;
  subtasks: Subtask[];
  createdAt: number;
  lastAlertedKey?: string;
}

export interface FocusStats {
  dateKey: string;
  sessions: number;
  totalMinutes: number;
}

export type ToastTone = 'success' | 'info' | 'error';

export interface ToastMessage {
  id: number;
  text: string;
  tone: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
}
