import type {
  AlarmSound,
  PomodoroMode,
  SmartView,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from './types';

export const SUPPORT_PHONE = '0638452773';

export const CATEGORY_META: Record<
  TaskCategory,
  { label: string; textClass: string; dotClass: string }
> = {
  work: {
    label: 'عمل',
    textClass: 'text-blue-700 dark:text-blue-300',
    dotClass: 'bg-blue-500',
  },
  personal: {
    label: 'شخصي',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
  },
  study: {
    label: 'دراسة',
    textClass: 'text-indigo-700 dark:text-indigo-300',
    dotClass: 'bg-indigo-500',
  },
  health: {
    label: 'صحة',
    textClass: 'text-teal-700 dark:text-teal-300',
    dotClass: 'bg-teal-500',
  },
  finance: {
    label: 'مالية',
    textClass: 'text-amber-700 dark:text-amber-300',
    dotClass: 'bg-amber-500',
  },
};

export const CATEGORY_ORDER: TaskCategory[] = [
  'personal',
  'work',
  'study',
  'health',
  'finance',
];

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; textClass: string; rank: number }
> = {
  high: {
    label: 'عالية',
    textClass: 'text-red-700 dark:text-red-400',
    rank: 3,
  },
  medium: {
    label: 'متوسطة',
    textClass: 'text-amber-700 dark:text-amber-400',
    rank: 2,
  },
  low: {
    label: 'عادية',
    textClass: 'text-slate-500 dark:text-slate-400',
    rank: 1,
  },
};

export const STATUS_META: Record<
  TaskStatus,
  { label: string; textClass: string; columnHint: string }
> = {
  todo: {
    label: 'قيد الانتظار',
    textClass: 'text-amber-700 dark:text-amber-400',
    columnHint: 'مهام جاهزة للبدء',
  },
  in_progress: {
    label: 'قيد التنفيذ',
    textClass: 'text-blue-700 dark:text-blue-400',
    columnHint: 'مهام تعمل عليها الآن',
  },
  done: {
    label: 'مكتملة',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    columnHint: 'مهام تم إنجازها',
  },
};

export const SMART_VIEW_META: Record<
  SmartView,
  { label: string; description: string }
> = {
  today: {
    label: 'اليوم',
    description: 'مهام اليوم والمهام النشطة غير المؤرخة',
  },
  scheduled: {
    label: 'المجدولة',
    description: 'جميع المهام المرتبطة بوقت تنبيه أو تاريخ',
  },
  starred: {
    label: 'المميزة بنجمة',
    description: 'المهام ذات الأهمية القصوى للمتابعة',
  },
  completed: {
    label: 'المكتملة',
    description: 'سجل المهام التي أتممتها',
  },
  all: {
    label: 'جميع المهام',
    description: 'كل المهام في مساحة عمل Touzani',
  },
};

export const POMODORO_PRESETS: Record<
  PomodoroMode,
  { label: string; minutes: number }
> = {
  focus: { label: 'تركيز', minutes: 25 },
  short_break: { label: 'استراحة قصيرة', minutes: 5 },
  long_break: { label: 'استراحة طويلة', minutes: 15 },
};

export const ALARM_SOUND_META: Record<AlarmSound, { label: string }> = {
  gentle: { label: 'رنين لطيف' },
  classic: { label: 'تنبيه كلاسيكي' },
  digital: { label: 'نغمة رقمية' },
};
