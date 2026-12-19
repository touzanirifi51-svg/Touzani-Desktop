import {
  ArrowRight,
  CheckCircle2,
  Download,
  Monitor,
  Share,
  Smartphone,
  Sparkles,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import iphoneInstallGuideImg from '../assets/images/iphone_pwa_install_guide_1797682194255.jpg';
import type { InstallPlatform } from '../hooks/useDesktopInstall';

interface InstallPageViewProps {
  isInstalled: boolean;
  canInstall: boolean;
  platform: InstallPlatform;
  onInstall: () => void;
  onBack: () => void;
}

export function InstallPageView({
  isInstalled,
  canInstall,
  platform,
  onInstall,
  onBack,
}: InstallPageViewProps) {
  return (
    <div className="space-y-4">
      {/* Back button */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
      >
        <ArrowRight className="h-3.5 w-3.5" />
        العودة إلى المهام
      </button>

      {/* Hero Card */}
      <section className="overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-l from-blue-600 via-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-indigo-500/20 dark:border-indigo-500/30">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-lg font-bold tracking-wider text-white ring-1 ring-white/25 backdrop-blur"
              dir="ltr"
            >
              T.M
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">ثبّت تطبيق Touzani على جهازك</h2>
              <p className="mt-1 text-sm text-blue-100">
                يعمل كتطبيق مستقل على ويندوز وأندرويد وآيفون — بدون متاجر وبدون إنترنت.
              </p>
            </div>
          </div>

          {isInstalled ? (
            <div className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/20 px-5 py-2.5 text-sm font-bold text-white ring-1 ring-white/30 backdrop-blur">
              <CheckCircle2 className="h-5 w-5" />
              التطبيق مثبت
            </div>
          ) : canInstall ? (
            <button
              type="button"
              onClick={onInstall}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-white px-6 py-2.5 text-sm font-bold text-indigo-700 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-50 active:translate-y-0"
            >
              <Download className="h-4.5 w-4.5 motion-safe:animate-bounce" />
              ثبّت التطبيق الآن
            </button>
          ) : (
            <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/20">
              <Sparkles className="h-4 w-4" />
              اتبع الخطوات بالأسفل حسب جهازك
            </span>
          )}
        </div>
      </section>

      {/* Benefits Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
            <WifiOff className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">يعمل بدون إنترنت</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              مهامك وملاحظاتك محفوظة على جهازك وتعمل في أي وقت.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
            <RefreshCw className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">تحديثات تلقائية</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              يصلك تنبيه فوري عند توفر نسخة جديدة بضغطة واحدة.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Smartphone className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">أيقونة مباشرة</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              يظهر بشعار Touzani على سطح المكتب أو الشاشة الرئيسية.
            </p>
          </div>
        </div>
      </div>

      {/* Platform Guides */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Android */}
        <article
          className={`rounded-2xl border bg-white p-5 dark:bg-slate-900 ${
            platform === 'android'
              ? 'border-indigo-400 ring-1 ring-indigo-400/40 dark:border-indigo-500'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                <Smartphone className="h-4.5 w-4.5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                هاتف Android
              </h3>
            </div>
            {platform === 'android' && (
              <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                جهازك الحالي
              </span>
            )}
          </div>
          <ol className="space-y-2.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-slate-100">1.</strong> افتح الموقع في متصفح{' '}
              <strong>Google Chrome</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">2.</strong> اضغط على زر{' '}
              <strong>ثبّت التطبيق</strong> بالأعلى أو قائمة النقاط الثلاث <strong>(⋮)</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">3.</strong> اختر{' '}
              <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.
            </li>
          </ol>
        </article>

        {/* iPhone / iPad */}
        <article
          className={`rounded-2xl border bg-white p-5 dark:bg-slate-900 ${
            platform === 'ios'
              ? 'border-indigo-400 ring-1 ring-indigo-400/40 dark:border-indigo-500'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
                <Share className="h-4.5 w-4.5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                هاتف iPhone / iPad
              </h3>
            </div>
            {platform === 'ios' && (
              <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                جهازك الحالي
              </span>
            )}
          </div>
          <div className="mb-3 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700">
            <img
              src={iphoneInstallGuideImg}
              alt="شرح تثبيت التطبيق على iPhone من Safari"
              className="h-auto w-full object-cover"
            />
          </div>
          <ol className="space-y-2.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-slate-100">1.</strong> افتح الموقع في متصفح{' '}
              <strong>Safari</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">2.</strong> اضغط على زر{' '}
              <strong>مشاركة (Share)</strong> أسفل الشاشة.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">3.</strong> اختر{' '}
              <strong>أضف إلى الشاشة الرئيسية</strong> ثم اضغط <strong>إضافة</strong>.
            </li>
          </ol>
        </article>

        {/* Windows / Mac Desktop */}
        <article
          className={`rounded-2xl border bg-white p-5 dark:bg-slate-900 ${
            platform === 'windows' || platform === 'mac'
              ? 'border-indigo-400 ring-1 ring-indigo-400/40 dark:border-indigo-500'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400">
                <Monitor className="h-4.5 w-4.5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                الحاسوب (Windows / Mac)
              </h3>
            </div>
            {(platform === 'windows' || platform === 'mac') && (
              <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                جهازك الحالي
              </span>
            )}
          </div>
          <ol className="space-y-2.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-slate-100">1.</strong> افتح الموقع في متصفح{' '}
              <strong>Google Chrome</strong> أو <strong>Microsoft Edge</strong>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">2.</strong> اضغط زر{' '}
              <strong>ثبّت التطبيق</strong> بالأعلى أو أيقونة التثبيت داخل شريط العنوان.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">3.</strong> أكّد التثبيت وستجد أيقونة{' '}
              <strong>Touzani</strong> مباشرة على سطح المكتب.
            </li>
          </ol>
        </article>
      </div>
    </div>
  );
}
