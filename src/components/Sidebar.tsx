import {
  CalendarClock,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  Inbox,
  LogOut,
  Moon,
  Phone,
  Printer,
  Search,
  Smartphone,
  Star,
  Sun,
  SunMedium,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORY_META, CATEGORY_ORDER, SMART_VIEW_META, SUPPORT_PHONE } from '../constants';
import type { SmartView, TaskCategory, ThemeMode } from '../types';

interface SidebarProps {
  isOpen: boolean;
  onCloseMobile: () => void;
  smartView: SmartView;
  selectedCategory: TaskCategory | null;
  onSelectSmartView: (view: SmartView) => void;
  onSelectCategory: (category: TaskCategory | null) => void;
  smartCounts: Record<SmartView, number>;
  categoryCounts: Record<TaskCategory, number>;
  clockTime: string;
  clockDateLabel: string;
  totalCount: number;
  doneCount: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenCommandPalette: () => void;
  onExport: () => void;
  onTriggerImport: () => void;
  onPrint: () => void;
  onCopySupport: () => void;
  cloudUserName: string | null;
  cloudLoading: boolean;
  onSignInCloud: () => void;
  onSignOutCloud: () => void;
  isInstalled: boolean;
  onOpenInstallPage: () => void;
}

const SMART_VIEW_ICONS: Record<SmartView, typeof SunMedium> = {
  today: SunMedium,
  scheduled: CalendarClock,
  starred: Star,
  completed: CheckCircle2,
  all: Inbox,
};

const SMART_VIEW_ORDER: SmartView[] = ['today', 'scheduled', 'starred', 'all', 'completed'];

export function Sidebar({
  isOpen,
  onCloseMobile,
  smartView,
  selectedCategory,
  onSelectSmartView,
  onSelectCategory,
  smartCounts,
  categoryCounts,
  clockTime,
  clockDateLabel,
  totalCount,
  doneCount,
  theme,
  onToggleTheme,
  onOpenCommandPalette,
  onExport,
  onTriggerImport,
  onPrint,
  onCopySupport,
  cloudUserName,
  cloudLoading,
  onSignInCloud,
  onSignOutCloud,
  isInstalled,
  onOpenInstallPage,
}: SidebarProps) {
  const completionPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="no-print fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 right-0 z-40 flex w-[264px] shrink-0 flex-col border-l border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="التنقل الرئيسي"
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-sm font-bold tracking-wider text-white"
              dir="ltr"
              aria-hidden="true"
            >
              T.M
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap" dir="ltr">
              Touzani
            </span>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="إغلاق القائمة"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:hidden"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Command Palette Trigger */}
        <div className="px-3.5 pt-3.5">
          <button
            type="button"
            onClick={() => {
              onOpenCommandPalette();
              onCloseMobile();
            }}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-700 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200"
          >
            <span className="flex items-center gap-2 whitespace-nowrap">
              <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              بحث وأوامر سريعة
            </span>
            <kbd
              className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400"
              dir="ltr"
            >
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Navigation Lists */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <nav aria-label="العروض الذكية" className="space-y-0.5">
            {SMART_VIEW_ORDER.map((viewId) => {
              const Icon = SMART_VIEW_ICONS[viewId];
              const isActive = smartView === viewId && selectedCategory === null;
              return (
                <button
                  key={viewId}
                  type="button"
                  onClick={() => {
                    onSelectSmartView(viewId);
                    onSelectCategory(null);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                      strokeWidth={2}
                    />
                    <span className="truncate">{SMART_VIEW_META[viewId].label}</span>
                  </span>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isActive
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {smartCounts[viewId]}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Categories */}
          <div className="mt-6">
            <div className="mb-1.5 flex items-center justify-between px-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                التصنيفات
              </span>
              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => onSelectCategory(null)}
                  className="text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  إظهار الكل
                </button>
              )}
            </div>

            <div className="space-y-0.5">
              {CATEGORY_ORDER.map((cat) => {
                const meta = CATEGORY_META[cat];
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      onSelectCategory(isActive ? null : cat);
                      onCloseMobile();
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{meta.label}</span>
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums dark:text-slate-500">
                      {categoryCounts[cat]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Desktop Status, Progress & Tools */}
        <div className="border-t border-slate-100 p-3.5 dark:border-slate-800/80">
          {/* Live Clock & Daily Progress */}
          <div className="mb-3 rounded-xl bg-slate-50 px-3.5 py-3 dark:bg-slate-800/60">
            <div className="flex items-baseline justify-between">
              <span
                className="font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-100"
                dir="ltr"
              >
                {clockTime}
              </span>
              <span className="font-mono text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                {completionPct}%
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {clockDateLabel}
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              <span>إنجاز المهام</span>
              <span>
                {doneCount} / {totalCount}
              </span>
            </div>
          </div>

          {/* Utility Row */}
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={onExport}
              title="حفظ نسخة احتياطية للفلاشة (JSON)"
              aria-label="حفظ للفلاشة"
              className="flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[10px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Download className="h-4 w-4" strokeWidth={1.9} />
              حفظ
            </button>
            <button
              type="button"
              onClick={onTriggerImport}
              title="استرجاع نسخة احتياطية (JSON)"
              aria-label="استرجاع"
              className="flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[10px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Upload className="h-4 w-4" strokeWidth={1.9} />
              استرجاع
            </button>
            <button
              type="button"
              onClick={onPrint}
              title="طباعة المهام"
              aria-label="طباعة"
              className="flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[10px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Printer className="h-4 w-4" strokeWidth={1.9} />
              طباعة
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
              aria-label={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
              className="flex flex-col items-center justify-center gap-1 rounded-lg py-2 text-[10px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" strokeWidth={1.9} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.9} />
              )}
              {theme === 'dark' ? 'نهاري' : 'ليلي'}
            </button>
          </div>

          {/* Install Guide Link / Installed Status */}
          <div className="mt-2.5 border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
            {isInstalled ? (
              <div className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-[11.5px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                التطبيق مثبت
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onOpenInstallPage();
                  onCloseMobile();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-l from-blue-600 via-indigo-600 to-violet-600 px-3 py-1.5 text-[11.5px] font-semibold text-white shadow-sm shadow-indigo-500/20 transition-all hover:brightness-105"
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                صفحة تثبيت التطبيق
              </button>
            )}
          </div>

          {/* Cloud Sync Row */}
          <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800/80">
            {cloudUserName ? (
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="flex min-w-0 items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                  <Cloud className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  <span className="truncate">{cloudUserName}</span>
                </span>
                <button
                  type="button"
                  onClick={onSignOutCloud}
                  title="تسجيل الخروج من المزامنة السحابية"
                  className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <LogOut className="h-3 w-3" />
                  خروج
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={cloudLoading}
                onClick={onSignInCloud}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:text-emerald-800 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
              >
                <Cloud className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                {cloudLoading ? 'جاري الاتصال...' : 'مزامنة سحابية (حاسوب وهاتف)'}
              </button>
            )}
          </div>

          {/* Support / Inquiry Phone Row */}
          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11.5px] dark:border-slate-800/80">
            <a
              href={`tel:${SUPPORT_PHONE}`}
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-emerald-700 dark:text-slate-400 dark:hover:text-emerald-400"
              title="الاتصال للدعم أو الاستفسار"
            >
              <Phone className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>للدعم:</span>
              <span className="font-mono font-semibold tabular-nums" dir="ltr">
                {SUPPORT_PHONE}
              </span>
            </a>
            <button
              type="button"
              onClick={onCopySupport}
              title="نسخ رقم الدعم"
              aria-label="نسخ رقم الدعم"
              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Copy className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
