import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, CheckCircle2, Clock3, Plus, Target, Timer } from 'lucide-react';
import { CATEGORY_META, CATEGORY_ORDER, PRIORITY_META, STATUS_META } from '../constants';
import type { FocusStats, Task, TaskCategory, ThemeMode } from '../types';
import { getDateKey, isValidDateString } from '../utils/storage';

type AnalyticsRange = '7d' | '4w';

interface AnalyticsViewProps {
  tasks: Task[];
  selectedCategory: TaskCategory | null;
  focusStats: FocusStats;
  theme: ThemeMode;
  onAddFirstTask: () => void;
}

const CATEGORY_HEX: Record<TaskCategory, string> = {
  work: '#3b82f6',
  personal: '#10b981',
  study: '#6366f1',
  health: '#14b8a6',
  finance: '#f59e0b',
};

const STATUS_HEX = {
  done: '#10b981',
  in_progress: '#3b82f6',
  todo: '#f59e0b',
};

function getEffectiveDateKey(task: Task): string {
  if (task.date && isValidDateString(task.date)) {
    return task.date;
  }
  return getDateKey(new Date(task.createdAt));
}

function formatDayShort(date: Date): string {
  try {
    return new Intl.DateTimeFormat('ar-MA', { weekday: 'short' }).format(date);
  } catch {
    return getDateKey(date).slice(5);
  }
}

function formatDayFull(date: Date): string {
  try {
    return new Intl.DateTimeFormat('ar-MA', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return getDateKey(date);
  }
}

function formatRangeShort(start: Date, end: Date): string {
  try {
    const fmt = new Intl.DateTimeFormat('ar-MA', { day: 'numeric', month: 'short' });
    return `${fmt.format(start)} - ${fmt.format(end)}`;
  } catch {
    return `${getDateKey(start).slice(5)} - ${getDateKey(end).slice(5)}`;
  }
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
  suffix = '',
}: {
  active?: boolean;
  payload?: readonly CustomTooltipPayloadItem[];
  label?: string;
  suffix?: string;
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  return (
    <div
      dir="rtl"
      className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-right shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
    >
      {label && (
        <div className="mb-1.5 text-[11.5px] font-semibold text-slate-800 dark:text-slate-100">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div
            key={`${entry.dataKey ?? entry.name}-${idx}`}
            className="flex items-center justify-between gap-4 text-[11.5px]"
          >
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color || '#10b981' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {entry.value}
              {suffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsView({
  tasks,
  selectedCategory,
  focusStats,
  theme,
  onAddFirstTask,
}: AnalyticsViewProps) {
  const [range, setRange] = useState<AnalyticsRange>('7d');
  const isDark = theme === 'dark';

  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.14)';
  const remainingBarColor = isDark ? '#334155' : '#cbd5e1';

  const scopedTasks = useMemo(() => {
    if (!selectedCategory) {
      return tasks;
    }
    return tasks.filter((t) => t.category === selectedCategory);
  }, [tasks, selectedCategory]);

  const seriesData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const byDate = new Map<string, { total: number; done: number; active: number }>();
    scopedTasks.forEach((task) => {
      const key = getEffectiveDateKey(task);
      const bucket = byDate.get(key) ?? { total: 0, done: 0, active: 0 };
      bucket.total += 1;
      if (task.done) {
        bucket.done += 1;
      } else {
        bucket.active += 1;
      }
      byDate.set(key, bucket);
    });

    if (range === '7d') {
      const points = [];
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const key = getDateKey(d);
        const stats = byDate.get(key) ?? { total: 0, done: 0, active: 0 };
        const rate = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
        points.push({
          label: i === 0 ? 'اليوم' : formatDayShort(d),
          fullLabel: formatDayFull(d),
          done: stats.done,
          active: stats.active,
          total: stats.total,
          rate,
        });
      }
      return points;
    }

    // 4-week buckets (each bucket = 7 days ending at today)
    const weeks = [];
    for (let w = 3; w >= 0; w -= 1) {
      const end = new Date(today);
      end.setDate(today.getDate() - w * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);

      let total = 0;
      let done = 0;
      let active = 0;
      for (let dOffset = 0; dOffset < 7; dOffset += 1) {
        const cursor = new Date(start);
        cursor.setDate(start.getDate() + dOffset);
        const stats = byDate.get(getDateKey(cursor));
        if (stats) {
          total += stats.total;
          done += stats.done;
          active += stats.active;
        }
      }
      const rate = total > 0 ? Math.round((done / total) * 100) : 0;
      weeks.push({
        label: w === 0 ? 'هذا الأسبوع' : `قبل ${w === 1 ? 'أسبوع' : `${w} أسابيع`}`,
        fullLabel: formatRangeShort(start, end),
        done,
        active,
        total,
        rate,
      });
    }
    return weeks;
  }, [scopedTasks, range]);

  const kpis = useMemo(() => {
    const periodTotal = seriesData.reduce((sum, p) => sum + p.total, 0);
    const periodDone = seriesData.reduce((sum, p) => sum + p.done, 0);
    const periodActive = seriesData.reduce((sum, p) => sum + p.active, 0);
    const periodRate = periodTotal > 0 ? Math.round((periodDone / periodTotal) * 100) : 0;

    const allDone = scopedTasks.filter((t) => t.done).length;
    const allTotal = scopedTasks.length;

    const nonEmptyRates = seriesData.filter((p) => p.total > 0).map((p) => p.rate);
    const avgRate =
      nonEmptyRates.length > 0
        ? Math.round(nonEmptyRates.reduce((a, b) => a + b, 0) / nonEmptyRates.length)
        : 0;

    const todayKey = getDateKey();
    const todaySessions = focusStats.dateKey === todayKey ? focusStats.sessions : 0;
    const todayMinutes = focusStats.dateKey === todayKey ? focusStats.totalMinutes : 0;

    return {
      periodTotal,
      periodDone,
      periodActive,
      periodRate,
      allDone,
      allTotal,
      avgRate,
      todaySessions,
      todayMinutes,
    };
  }, [seriesData, scopedTasks, focusStats]);

  const categoryData = useMemo(() => {
    return CATEGORY_ORDER.map((cat) => {
      const catTasks = scopedTasks.filter((t) => t.category === cat);
      const done = catTasks.filter((t) => t.done).length;
      const pending = catTasks.length - done;
      return {
        category: cat,
        label: CATEGORY_META[cat].label,
        done,
        pending,
        total: catTasks.length,
        color: CATEGORY_HEX[cat],
      };
    });
  }, [scopedTasks]);

  const statusData = useMemo(() => {
    const counts = {
      done: scopedTasks.filter((t) => t.status === 'done').length,
      in_progress: scopedTasks.filter((t) => t.status === 'in_progress').length,
      todo: scopedTasks.filter((t) => t.status === 'todo').length,
    };
    return (['done', 'in_progress', 'todo'] as const)
      .map((key) => ({
        key,
        name: STATUS_META[key].label,
        value: counts[key],
        color: STATUS_HEX[key],
      }))
      .filter((item) => item.value > 0);
  }, [scopedTasks]);

  const priorityCounts = useMemo(() => {
    return {
      high: scopedTasks.filter((t) => !t.done && t.priority === 'high').length,
      medium: scopedTasks.filter((t) => !t.done && t.priority === 'medium').length,
      low: scopedTasks.filter((t) => !t.done && t.priority === 'low').length,
    };
  }, [scopedTasks]);

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
          <BarChart3 className="h-6 w-6" strokeWidth={1.8} />
        </div>
        <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
          مساحة التحليلات جاهزة
        </p>
        <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          أضف بعض المهام وأنجزها لتظهر هنا رسوم معدلات الإنجاز الأسبوعية واتجاهات الإنتاجية.
        </p>
        <button
          type="button"
          onClick={onAddFirstTask}
          className="no-print mt-5 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          إضافة أول مهمة
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Scope & Range Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            تحليلات الإنجاز والإنتاجية
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {selectedCategory
              ? `مؤشرات تصنيف «${CATEGORY_META[selectedCategory].label}» (${scopedTasks.length} مهمة)`
              : `نظرة شاملة على جميع المهام (${scopedTasks.length} مهمة)`}
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
          role="group"
          aria-label="النطاق الزمني"
        >
          <button
            type="button"
            onClick={() => setRange('7d')}
            className={`min-h-[32px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              range === '7d'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            آخر 7 أيام
          </button>
          <button
            type="button"
            onClick={() => setRange('4w')}
            className={`min-h-[32px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              range === '4w'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            آخر 4 أسابيع
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>معدل الإنجاز</span>
            <Target className="h-4 w-4 text-emerald-600 dark:text-emerald-400" strokeWidth={2} />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {kpis.periodRate}%
          </div>
          <div className="mt-1 text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400">
            {range === '7d' ? 'خلال آخر 7 أيام' : 'خلال آخر 4 أسابيع'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>المهام المكتملة</span>
            <CheckCircle2
              className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
              strokeWidth={2}
            />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {kpis.periodDone}
          </div>
          <div className="mt-1 text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400">
            الإجمالي الكلي: {kpis.allDone} / {kpis.allTotal}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>قيد المتابعة</span>
            <Clock3 className="h-4 w-4 text-amber-500" strokeWidth={2} />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {kpis.periodActive}
          </div>
          <div className="mt-1 text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400">
            من أصل {kpis.periodTotal} مهمة مجدولة
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>تركيز اليوم</span>
            <Timer className="h-4 w-4 text-indigo-500 dark:text-indigo-400" strokeWidth={2} />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {kpis.todayMinutes}
            <span className="mr-1 font-sans text-xs font-medium text-slate-500 dark:text-slate-400">
              د
            </span>
          </div>
          <div className="mt-1 text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400">
            {kpis.todaySessions} {kpis.todaySessions === 1 ? 'جلسة مكتملة' : 'جلسات مكتملة'}
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Completion Volume Bar Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                حجم الإنجاز والمهام المتبقية
              </h3>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                مقارنة المهام المكتملة بالمتبقية حسب {range === '7d' ? 'اليوم' : 'الأسبوع'}
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                مكتملة
              </span>
              <span className="flex items-center gap-1">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: remainingBarColor }}
                />
                متبقية
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={seriesData}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                barGap={2}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                  content={({ active, payload }) => {
                    const first = payload?.[0]?.payload as { fullLabel?: string } | undefined;
                    return (
                      <ChartTooltip
                        active={active}
                        label={first?.fullLabel}
                        payload={payload as readonly CustomTooltipPayloadItem[]}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="done"
                  name="مكتملة"
                  stackId="tasks"
                  fill="#10b981"
                  radius={[0, 0, 4, 4]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="active"
                  name="متبقية"
                  stackId="tasks"
                  fill={remainingBarColor}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Productivity Trend Area Chart */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                اتجاه نسبة الإنجاز
              </h3>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                تغيّر نسبة الإنجاز المئوية ({range === '7d' ? 'يومياً' : 'أسبوعياً'})
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
              المتوسط: {kpis.avgRate}%
            </span>
          </div>

          <div className="h-[260px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={seriesData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="touzaniRateGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine
                  y={kpis.avgRate}
                  stroke="#059669"
                  strokeDasharray="4 4"
                  strokeOpacity={0.65}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    const first = payload?.[0]?.payload as { fullLabel?: string } | undefined;
                    return (
                      <ChartTooltip
                        active={active}
                        label={first?.fullLabel}
                        payload={payload as readonly CustomTooltipPayloadItem[]}
                        suffix="%"
                      />
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rate"
                  name="نسبة الإنجاز"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#touzaniRateGrad)"
                  activeDot={{ r: 5, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Bottom Breakdown Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Category Breakdown */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              الإنجاز حسب التصنيف
            </h3>
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
              توزيع المهام المكتملة والمتبقية في كل مجال
            </p>
          </div>

          <div className="h-[220px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridColor} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={56}
                  tick={{ fill: axisColor, fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                  content={({ active, payload, label }) => (
                    <ChartTooltip
                      active={active}
                      label={typeof label === 'string' ? label : undefined}
                      payload={payload as readonly CustomTooltipPayloadItem[]}
                    />
                  )}
                />
                <Bar dataKey="done" name="مكتملة" stackId="cat" maxBarSize={20} radius={[0, 0, 0, 0]}>
                  {categoryData.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Bar>
                <Bar
                  dataKey="pending"
                  name="متبقية"
                  stackId="cat"
                  fill={remainingBarColor}
                  radius={[0, 6, 6, 0]}
                  maxBarSize={20}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Status Donut + Active Priorities */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">توزيع الحالات</h3>
          <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
            الوضع الحالي لجميع المهام المعروضة
          </p>

          {statusData.length > 0 ? (
            <div className="relative mt-2 h-[148px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={62}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => (
                      <ChartTooltip
                        active={active}
                        payload={payload as readonly CustomTooltipPayloadItem[]}
                      />
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                  {scopedTasks.length}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">مهمة</span>
              </div>
            </div>
          ) : (
            <div className="flex h-[148px] items-center justify-center text-xs text-slate-400">
              لا توجد بيانات بعد
            </div>
          )}

          <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <div className="mb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              المهام المتبقية حسب الأولوية
            </div>
            {(['high', 'medium', 'low'] as const).map((p) => (
              <div key={p} className="flex items-center justify-between">
                <span className={`font-medium ${PRIORITY_META[p].textClass}`}>
                  {PRIORITY_META[p].label}
                </span>
                <span className="font-mono font-semibold text-slate-700 tabular-nums dark:text-slate-200">
                  {priorityCounts[p]}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
