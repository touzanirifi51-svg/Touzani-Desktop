import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  Download,
  Eye,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Palette,
  Rocket,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { User } from 'firebase/auth';
import {
  ADMIN_EMAIL,
  DEFAULT_SITE_CONFIG,
  deleteBroadcastMessage,
  ensureCountersInitialized,
  isAdminEmail,
  saveCachedSiteConfig,
  saveSiteConfig,
  sendBroadcastMessage,
  subscribeToBroadcasts,
  subscribeToCounters,
  subscribeToDirectoryUsers,
  type BroadcastMessage,
  type DirectoryUser,
  type SiteConfig,
  type SiteCounters,
} from '../utils/adminConfig';

type AdminTab = 'analytics' | 'site' | 'notifications' | 'updates';

export interface AdminPageProps {
  user: User | null;
  authReady: boolean;
  siteConfig: SiteConfig;
  onUpdateLocalSiteConfig: (next: SiteConfig) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onBackToApp: () => void;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const COLOR_PRESETS = [
  { name: 'أخضر زمردي', primary: '#059669', secondary: '#0d9488' },
  { name: 'أزرق نيلي', primary: '#4f46e5', secondary: '#7c3aed' },
  { name: 'أزرق سماوي', primary: '#2563eb', secondary: '#0284c7' },
  { name: 'قرمزي ستوديو', primary: '#e11d48', secondary: '#be123c' },
  { name: 'عنبري دافئ', primary: '#d97706', secondary: '#ea580c' },
  { name: 'بنفسجي ملكي', primary: '#7c3aed', secondary: '#c026d3' },
];

export default function AdminPage({
  user,
  authReady,
  siteConfig,
  onUpdateLocalSiteConfig,
  onSignIn,
  onSignOut,
  onBackToApp,
  onToast,
}: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Real-time Firestore data
  const [counters, setCounters] = useState<SiteCounters>({
    visitsCount: 0,
    registeredCount: 0,
    installsCount: 0,
  });
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [broadcasts, setBroadcasts] = useState<BroadcastMessage[]>([]);

  // Site editor draft state
  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [savingSite, setSavingSite] = useState(false);

  // Broadcast composer state
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifType, setNotifType] = useState<'info' | 'update' | 'alert'>('info');
  const [sendingNotif, setSendingNotif] = useState(false);

  // Update publisher state
  const [releaseNotes, setReleaseNotes] = useState(siteConfig.updateNotes || '');
  const [publishingUpdate, setPublishingUpdate] = useState(false);

  const isAuthorized = Boolean(user && isAdminEmail(user.email));

  useEffect(() => {
    setDraft(siteConfig);
    setReleaseNotes(siteConfig.updateNotes || '');
  }, [siteConfig]);

  // Strict admin-only subscriptions — nothing loads until owner Google account is verified
  useEffect(() => {
    if (!isAuthorized) {
      setUsers([]);
      setBroadcasts([]);
      return;
    }
    void ensureCountersInitialized();
    const unsubCounters = subscribeToCounters(setCounters);
    const unsubBroadcasts = subscribeToBroadcasts(setBroadcasts, 30);
    const unsubUsers = subscribeToDirectoryUsers(setUsers);
    return () => {
      unsubCounters();
      unsubBroadcasts();
      unsubUsers();
    };
  }, [isAuthorized]);

  const chartData = useMemo(
    () => [
      { name: 'الزوار', value: counters.visitsCount, fill: '#3ea6ff' },
      { name: 'المسجلون', value: Math.max(counters.registeredCount, users.length), fill: '#2ba640' },
      { name: 'التثبيتات', value: counters.installsCount, fill: '#ff4e45' },
    ],
    [counters, users.length],
  );

  // 1. Auth loading gate
  if (!authReady) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#0f0f0f] text-[#f1f1f1]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#ff4e45]" />
          <p className="text-sm text-[#aaaaaa]">جارٍ التحقق من الصلاحيات...</p>
        </div>
      </div>
    );
  }

  // 2. Signed-out gate — Google Sign-In only (no dashboard shown, no admin email leaked)
  if (!user) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0f0f0f] p-4 text-[#f1f1f1]">
        <div className="w-full max-w-md rounded-2xl border border-[#2b2b2b] bg-[#181818] p-8 text-center shadow-2xl">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ff0033] text-white shadow-lg shadow-[#ff0033]/25">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">الدخول محمي للمدير فقط</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#aaaaaa]">
            الدخول متاح عبر حساب Google المصرّح به فقط. لا يوجد تسجيل عادي لهذه الصفحة.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-6 flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#0f0f0f] transition-colors hover:bg-zinc-200"
          >
            <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            تسجيل الدخول بـ Google
          </button>
          <button
            type="button"
            onClick={onBackToApp}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#aaaaaa] transition-colors hover:bg-[#272727] hover:text-white"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            العودة إلى الموقع الرئيسي
          </button>
        </div>
      </div>
    );
  }

  // 3. Forbidden gate — any Google account other than the owner sees ONLY this message
  if (!isAuthorized) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0f0f0f] p-4 text-[#f1f1f1]">
        <div className="w-full max-w-md rounded-2xl border border-[#4a1c24] bg-[#181818] p-8 text-center shadow-2xl">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ff4e45]/15 text-[#ff4e45]">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            ممنوع - هذه الصفحة خاصة بالمدير فقط
          </h1>
          <p className="mt-2.5 text-xs leading-relaxed text-[#aaaaaa]">
            تم رفض الوصول للحساب:{' '}
            <span className="font-mono text-[#e4e4e7]" dir="ltr">
              {user.email}
            </span>
          </p>
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#272727] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#383838]"
            >
              <LogOut className="h-3.5 w-3.5" />
              تغيير حساب Google
            </button>
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#ff0033] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#e1002d]"
            >
              العودة للموقع
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveSite = async () => {
    setSavingSite(true);
    try {
      saveCachedSiteConfig(draft);
      onUpdateLocalSiteConfig(draft);
      if (isAuthorized && user) {
        await saveSiteConfig(user.uid, draft);
        onToast('تم حفظ تعديلات الموقع في Firebase وتطبيقها مباشرة على جميع المستخدمين', 'success');
      } else {
        onToast('تم حفظ المعاينة محلياً — سجّل الدخول بحساب المدير لحفظها في Firebase لكل المستخدمين', 'info');
      }
    } catch {
      onToast('تم التطبيق محلياً — تعذّر الحفظ في Firebase حالياً', 'error');
    } finally {
      setSavingSite(false);
    }
  };

  const handleResetSite = async () => {
    setSavingSite(true);
    try {
      const next: SiteConfig = {
        ...DEFAULT_SITE_CONFIG,
        latestVersion: siteConfig.latestVersion || DEFAULT_SITE_CONFIG.latestVersion,
        updateNotes: siteConfig.updateNotes || '',
      };
      setDraft(next);
      saveCachedSiteConfig(next);
      onUpdateLocalSiteConfig(next);
      if (isAuthorized && user) {
        await saveSiteConfig(user.uid, next);
      }
      onToast('تمت استعادة الإعدادات الافتراضية للموقع', 'info');
    } catch {
      onToast('تعذّرت استعادة الإعدادات الافتراضية', 'error');
    } finally {
      setSavingSite(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifBody.trim()) {
      onToast('اكتب عنوان الإشعار ونص الرسالة أولاً', 'error');
      return;
    }
    if (!isAuthorized || !user) {
      onToast('سجّل الدخول بحساب المدير المصرّح به لإرسال الإشعارات لجميع المستخدمين', 'error');
      onSignIn();
      return;
    }
    setSendingNotif(true);
    try {
      await sendBroadcastMessage(user.uid, {
        title: notifTitle,
        body: notifBody,
        type: notifType,
      });
      setNotifTitle('');
      setNotifBody('');
      onToast('تم إرسال الإشعار لجميع المستخدمين بنجاح', 'success');
    } catch {
      onToast('تعذّر إرسال الإشعار', 'error');
    } finally {
      setSendingNotif(false);
    }
  };

  const handleDeleteBroadcast = async (id: string) => {
    if (!isAuthorized) {
      onToast('تسجيل دخول المدير مطلوب لحذف الإشعارات', 'error');
      return;
    }
    try {
      await deleteBroadcastMessage(id);
      onToast('تم حذف الإشعار', 'info');
    } catch {
      onToast('تعذّر حذف الإشعار', 'error');
    }
  };

  const handlePublishUpdate = async () => {
    if (!isAuthorized || !user) {
      onToast('سجّل الدخول بحساب المدير المصرّح به لنشر تحديث جديد لكل المستخدمين', 'error');
      onSignIn();
      return;
    }
    setPublishingUpdate(true);
    try {
      const stamp = `v${new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '')}`;
      const next: SiteConfig = {
        ...siteConfig,
        latestVersion: stamp,
        updateNotes: releaseNotes.trim() || 'تحديث جديد لتحسين الأداء وإضافة مزايا جديدة.',
      };
      await saveSiteConfig(user.uid, next);
      await sendBroadcastMessage(user.uid, {
        title: `تحديث جديد (${stamp})`,
        body: next.updateNotes || 'اضغط تحديث الآن للحصول على أحدث نسخة من التطبيق.',
        type: 'update',
      });
      onToast(`تم نشر التحديث ${stamp} وإبلاغ جميع المستخدمين`, 'success');
    } catch {
      onToast('تعذّر نشر التحديث', 'error');
    } finally {
      setPublishingUpdate(false);
    }
  };

  const navItems: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'analytics', label: 'الإحصائيات', icon: BarChart3 },
    { id: 'site', label: 'تعديل الموقع', icon: Palette },
    { id: 'notifications', label: 'الإشعارات', icon: BellRing },
    { id: 'updates', label: 'التحديثات', icon: Rocket },
  ];

  const effectiveRegistered = Math.max(counters.registeredCount, users.length);

  return (
    <div className="flex min-h-[100dvh] bg-[#0f0f0f] text-[#f1f1f1]">
      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* YouTube Studio-style Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-64 flex-col border-l border-[#272727] bg-[#161616] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#272727] px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ff0033] text-xs font-extrabold text-white shadow-sm">
              TS
            </span>
            <div>
              <p className="text-sm font-bold tracking-tight text-white" dir="ltr">
                Touzani Studio
              </p>
              <p className="text-[11px] text-[#aaaaaa]">لوحة التحكم /admin</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="إغلاق القائمة"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#aaaaaa] hover:bg-[#272727] hover:text-white lg:hidden"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Account Summary */}
        <div className="flex flex-col items-center border-b border-[#272727] px-5 py-5 text-center">
          {isAuthorized && user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Admin'}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-full object-cover ring-2 ring-[#2ba640]/60"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#272727] text-white">
              {isAuthorized ? (
                <ShieldCheck className="h-6 w-6 text-[#2ba640]" />
              ) : (
                <Lock className="h-6 w-6 text-[#aaaaaa]" />
              )}
            </div>
          )}
          <p className="mt-3 text-sm font-bold text-white">
            {isAuthorized
              ? user?.displayName || 'مدير التطبيق'
              : user
                ? user.displayName || 'حساب ضيف'
                : 'وضع المعاينة'}
          </p>
          <p className="mt-0.5 max-w-full truncate font-mono text-[11px] text-[#aaaaaa]" dir="ltr">
            {isAuthorized ? ADMIN_EMAIL : user ? user.email : 'غير مسجّل الدخول'}
          </p>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-1 p-3" aria-label="أقسام لوحة التحكم">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`relative flex min-h-[44px] w-full items-center gap-3 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#272727] text-white'
                    : 'text-[#aaaaaa] hover:bg-[#1f1f1f] hover:text-white'
                }`}
              >
                {active && (
                  <span className="absolute inset-y-2 right-0 w-1 rounded-l-full bg-[#ff0033]" />
                )}
                <Icon className={`h-4.5 w-4.5 shrink-0 ${active ? 'text-[#ff4e45]' : ''}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Footer actions */}
        <div className="space-y-1.5 border-t border-[#272727] p-3">
          <button
            type="button"
            onClick={onBackToApp}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#aaaaaa] transition-colors hover:bg-[#272727] hover:text-white"
          >
            <ArrowRight className="h-4 w-4 shrink-0" />
            العودة إلى التطبيق
          </button>
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-4 py-2 text-xs font-semibold text-[#ff4e45] transition-colors hover:bg-[#ff4e45]/10"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              تسجيل الخروج
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0f0f0f] transition-colors hover:bg-zinc-200"
            >
              تسجيل الدخول بـ Google
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Studio Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#272727] bg-[#161616]/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#303030] text-[#f1f1f1] hover:bg-[#272727] lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <h1 className="text-lg font-bold tracking-tight text-white">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-[#aaaaaa] sm:inline">
              الإصدار:{' '}
              <strong className="font-mono text-white" dir="ltr">
                {siteConfig.latestVersion}
              </strong>
            </span>
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#303030] bg-[#212121] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#2e2e2e]"
            >
              معاينة الموقع
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-5xl space-y-5">
            {/* Inline Cloud-Auth Banner (dashboard stays open immediately without blocking!) */}
            {authReady && !isAuthorized && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#383838] bg-[#1c1c1c] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ff0033]/15 text-[#ff4e45]">
                    <Lock className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">
                      {user
                        ? 'هذا الحساب للمعاينة فقط — صلاحيات الحفظ السحابي مخصصة للمدير'
                        : 'وضع المعاينة مفتوح — سجّل الدخول لحفظ التعديلات في Firebase وإرسال الإشعارات للجميع'}
                    </p>
                    <p className="text-xs text-[#aaaaaa]">
                      {user
                        ? `الحساب الحالي: ${user.email}`
                        : 'يمكنك تصفح الإحصائيات ومعاينة وتعديل الموقع محلياً الآن، وعند تسجيل الدخول تُحفظ التغييرات لكل المستخدمين.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={user ? onSignOut : onSignIn}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0f0f0f] transition-colors hover:bg-zinc-200"
                >
                  {user ? 'تغيير الحساب' : 'تسجيل الدخول بـ Google'}
                </button>
              </div>
            )}

            {/* Quick Section Tabs on Mobile */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#ff0033] text-white'
                        : 'border border-[#2b2b2b] bg-[#181818] text-[#aaaaaa]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: ANALYTICS */}
            {activeTab === 'analytics' && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#2b2b2b] bg-[#181818] p-5">
                    <div className="flex items-center justify-between text-[#aaaaaa]">
                      <span className="text-xs font-semibold">عدد الزوار</span>
                      <Eye className="h-4.5 w-4.5 text-[#3ea6ff]" />
                    </div>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-white tabular-nums">
                      {counters.visitsCount.toLocaleString('en-US')}
                    </p>
                    <p className="mt-1 text-xs text-[#888888]">إجمالي جلسات زيارة التطبيق</p>
                  </div>

                  <div className="rounded-2xl border border-[#2b2b2b] bg-[#181818] p-5">
                    <div className="flex items-center justify-between text-[#aaaaaa]">
                      <span className="text-xs font-semibold">عدد المسجلين</span>
                      <Users className="h-4.5 w-4.5 text-[#2ba640]" />
                    </div>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-white tabular-nums">
                      {effectiveRegistered.toLocaleString('en-US')}
                    </p>
                    <p className="mt-1 text-xs text-[#888888]">حسابات Google المسجّلة</p>
                  </div>

                  <div className="rounded-2xl border border-[#2b2b2b] bg-[#181818] p-5">
                    <div className="flex items-center justify-between text-[#aaaaaa]">
                      <span className="text-xs font-semibold">عدد مرات التثبيت</span>
                      <Download className="h-4.5 w-4.5 text-[#ff4e45]" />
                    </div>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-white tabular-nums">
                      {counters.installsCount.toLocaleString('en-US')}
                    </p>
                    <p className="mt-1 text-xs text-[#888888]">عمليات تثبيت الـ PWA المكتملة</p>
                  </div>
                </div>

                {/* Recharts Bar Overview */}
                <section className="rounded-2xl border border-[#2b2b2b] bg-[#181818] p-5">
                  <h2 className="mb-4 text-sm font-bold text-white">مؤشرات الأداء المباشرة</h2>
                  <div className="h-64 w-full" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2b2b2b" vertical={false} />
                        <XAxis dataKey="name" stroke="#aaaaaa" tick={{ fill: '#d4d4d8', fontSize: 12 }} />
                        <YAxis stroke="#aaaaaa" allowDecimals={false} tick={{ fill: '#aaaaaa', fontSize: 12 }} />
                        <Tooltip
                          cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                          contentStyle={{
                            backgroundColor: '#212121',
                            border: '1px solid #383838',
                            borderRadius: 12,
                            color: '#f1f1f1',
                            fontSize: 12,
                          }}
                        />
                        <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={64}>
                          {chartData.map((entry) => (
                            <Cell key={entry.name} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Registered Users Table (populated securely only for authorized admin) */}
                {isAuthorized && (
                  <section className="overflow-hidden rounded-2xl border border-[#2b2b2b] bg-[#181818]">
                    <div className="flex items-center justify-between border-b border-[#272727] px-5 py-4">
                      <h2 className="text-sm font-bold text-white">المستخدمون المسجلون ({users.length})</h2>
                    </div>
                    {users.length === 0 ? (
                      <div className="px-5 py-10 text-center text-sm text-[#888888]">
                        لم يُسجّل مستخدمون إضافيون بعد — سيظهر هنا كل من يسجّل الدخول بـ Google.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-sm">
                          <thead className="border-b border-[#272727] bg-[#141414] text-xs text-[#aaaaaa]">
                            <tr>
                              <th className="px-5 py-3 font-semibold">المستخدم</th>
                              <th className="px-5 py-3 font-semibold">البريد الإلكتروني</th>
                              <th className="px-5 py-3 font-semibold">آخر ظهور</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#252525]">
                            {users.map((u) => (
                              <tr key={u.uid} className="hover:bg-[#1f1f1f]">
                                <td className="px-5 py-3">
                                  <div className="flex items-center gap-2.5">
                                    {u.photoURL ? (
                                      <img
                                        src={u.photoURL}
                                        alt={u.displayName}
                                        referrerPolicy="no-referrer"
                                        className="h-8 w-8 rounded-full object-cover"
                                      />
                                    ) : (
                                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2b2b2b] text-xs font-bold text-white">
                                        {u.displayName.charAt(0).toUpperCase()}
                                      </span>
                                    )}
                                    <span className="font-semibold text-white">{u.displayName}</span>
                                  </div>
                                </td>
                                <td className="px-5 py-3 font-mono text-xs text-[#aaaaaa]" dir="ltr">
                                  {u.email}
                                </td>
                                <td className="px-5 py-3 text-xs text-[#aaaaaa] tabular-nums">
                                  {u.lastSeenAt
                                    ? new Date(u.lastSeenAt).toLocaleString('ar-MA', {
                                        dateStyle: 'short',
                                        timeStyle: 'short',
                                      })
                                    : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                )}
              </>
            )}

            {/* TAB 2: SITE CUSTOMIZATION */}
            {activeTab === 'site' && (
              <div className="grid gap-6 lg:grid-cols-5">
                <section className="space-y-5 rounded-2xl border border-[#2b2b2b] bg-[#181818] p-5 lg:col-span-3">
                  <div>
                    <h2 className="text-base font-bold text-white">تعديل عنوان الموقع والوصف والمظهر</h2>
                    <p className="mt-1 text-xs text-[#aaaaaa]">
                      {isAuthorized
                        ? 'كل تغيير يُحفظ في Firebase وينعكس فوراً على جميع المستخدمين.'
                        : 'التعديلات تُطبّق محلياً للمعاينة الآن، وتُحفظ للجميع بعد تسجيل دخول المدير.'}
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#d4d4d8]">
                        عنوان الموقع
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={draft.siteTitle}
                        onChange={(e) => setDraft({ ...draft, siteTitle: e.target.value })}
                        className="min-h-[42px] w-full rounded-xl border border-[#303030] bg-[#121212] px-3.5 text-sm text-white focus:border-[#3ea6ff] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#d4d4d8]">
                        وصف الموقع
                      </label>
                      <textarea
                        rows={3}
                        maxLength={300}
                        value={draft.siteDescription}
                        onChange={(e) => setDraft({ ...draft, siteDescription: e.target.value })}
                        className="w-full rounded-xl border border-[#303030] bg-[#121212] px-3.5 py-2.5 text-sm text-white focus:border-[#3ea6ff] focus:outline-none"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#d4d4d8]">
                          <ImageIcon className="h-3.5 w-3.5" />
                          رابط صورة الشعار (اختياري)
                        </label>
                        <input
                          type="url"
                          dir="ltr"
                          placeholder="https://..."
                          value={draft.logoUrl}
                          onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                          className="min-h-[42px] w-full rounded-xl border border-[#303030] bg-[#121212] px-3.5 font-mono text-xs text-white placeholder:text-[#666666] focus:border-[#3ea6ff] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#d4d4d8]">
                          <ImageIcon className="h-3.5 w-3.5" />
                          رابط صورة البانر (اختياري)
                        </label>
                        <input
                          type="url"
                          dir="ltr"
                          placeholder="https://..."
                          value={draft.bannerUrl}
                          onChange={(e) => setDraft({ ...draft, bannerUrl: e.target.value })}
                          className="min-h-[42px] w-full rounded-xl border border-[#303030] bg-[#121212] px-3.5 font-mono text-xs text-white placeholder:text-[#666666] focus:border-[#3ea6ff] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Colors */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#d4d4d8]">
                          اللون الأساسي
                        </label>
                        <div className="flex items-center gap-2 rounded-xl border border-[#303030] bg-[#121212] px-3 py-2">
                          <input
                            type="color"
                            value={draft.primaryColor}
                            onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                            className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={draft.primaryColor}
                            onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                            className="w-full bg-transparent font-mono text-xs text-white focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#d4d4d8]">
                          اللون الثانوي
                        </label>
                        <div className="flex items-center gap-2 rounded-xl border border-[#303030] bg-[#121212] px-3 py-2">
                          <input
                            type="color"
                            value={draft.secondaryColor}
                            onChange={(e) => setDraft({ ...draft, secondaryColor: e.target.value })}
                            className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            value={draft.secondaryColor}
                            onChange={(e) => setDraft({ ...draft, secondaryColor: e.target.value })}
                            className="w-full bg-transparent font-mono text-xs text-white focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs text-[#aaaaaa]">أطقم ألوان جاهزة:</p>
                      <div className="flex flex-wrap gap-2">
                        {COLOR_PRESETS.map((preset) => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                primaryColor: preset.primary,
                                secondaryColor: preset.secondary,
                              })
                            }
                            className="inline-flex items-center gap-2 rounded-lg border border-[#303030] bg-[#121212] px-2.5 py-1.5 text-xs font-medium text-[#e4e4e7] transition-colors hover:border-[#52525b]"
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-full"
                              style={{ background: `linear-gradient(135deg, ${preset.primary}, ${preset.secondary})` }}
                            />
                            {preset.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 border-t border-[#272727] pt-4">
                    <button
                      type="button"
                      disabled={savingSite}
                      onClick={() => void handleSaveSite()}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#ff0033] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#e1002d] disabled:opacity-60"
                    >
                      {savingSite ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      {isAuthorized ? 'حفظ التعديلات في Firebase' : 'حفظ للمعاينة المحلية'}
                    </button>
                    <button
                      type="button"
                      disabled={savingSite}
                      onClick={() => void handleResetSite()}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#303030] bg-[#212121] px-4 py-2 text-xs font-semibold text-[#d4d4d8] transition-colors hover:bg-[#2e2e2e]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      استعادة الافتراضي
                    </button>
                  </div>
                </section>

                {/* Live Mini Preview */}
                <section className="rounded-2xl border border-[#2b2b2b] bg-[#181818] p-5 lg:col-span-2">
                  <h3 className="mb-3 text-sm font-bold text-white">معاينة مباشرة</h3>
                  <div className="overflow-hidden rounded-xl border border-[#303030] bg-[#0f0f0f]">
                    {draft.bannerUrl ? (
                      <img
                        src={draft.bannerUrl}
                        alt="معاينة البانر"
                        className="h-28 w-full object-cover"
                      />
                    ) : (
                      <div
                        className="h-20 w-full"
                        style={{
                          background: `linear-gradient(120deg, ${draft.primaryColor}, ${draft.secondaryColor})`,
                        }}
                      />
                    )}
                    <div className="p-4">
                      <div className="flex items-center gap-3">
                        {draft.logoUrl ? (
                          <img
                            src={draft.logoUrl}
                            alt="الشعار"
                            className="h-11 w-11 rounded-xl object-cover ring-2 ring-[#2b2b2b]"
                          />
                        ) : (
                          <div
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold text-white"
                            style={{ backgroundColor: draft.primaryColor }}
                            dir="ltr"
                          >
                            T.M
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-base font-bold text-white">
                            {draft.siteTitle || 'Touzani'}
                          </p>
                          <p className="text-[11px] text-[#aaaaaa]">معاينة الهوية الجديدة</p>
                        </div>
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-[#cccccc]">
                        {draft.siteDescription || 'وصف الموقع يظهر هنا.'}
                      </p>
                      <button
                        type="button"
                        className="mt-4 w-full rounded-lg py-2 text-xs font-bold text-white"
                        style={{
                          background: `linear-gradient(90deg, ${draft.primaryColor}, ${draft.secondaryColor})`,
                        }}
                      >
                        زر تجريبي بالألوان الجديدة
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* TAB 3: BROADCAST NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <div className="grid gap-6 lg:grid-cols-5">
                <form
                  onSubmit={(e) => void handleSendBroadcast(e)}
                  className="space-y-4 rounded-2xl border border-[#2b2b2b] bg-[#181818] p-5 lg:col-span-2"
                >
                  <div>
                    <h2 className="text-base font-bold text-white">إرسال إشعار للجميع</h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#aaaaaa]">
                      يصل فوراً لكل المستخدمين المتصلين ويدفع تنبيهاً عبر Service Worker لكل من سمح بالإشعارات.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#d4d4d8]">
                      نوع الإشعار
                    </label>
                    <select
                      value={notifType}
                      onChange={(e) => setNotifType(e.target.value as 'info' | 'update' | 'alert')}
                      className="min-h-[42px] w-full rounded-xl border border-[#303030] bg-[#121212] px-3 text-sm text-white focus:border-[#3ea6ff] focus:outline-none"
                    >
                      <option value="info">إعلان عام</option>
                      <option value="update">تحديث جديد</option>
                      <option value="alert">تنبيه مهم</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#d4d4d8]">
                      عنوان الإشعار
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      placeholder="مثال: ميزة جديدة متوفرة الآن!"
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-[#303030] bg-[#121212] px-3.5 text-sm text-white placeholder:text-[#666666] focus:border-[#3ea6ff] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#d4d4d8]">
                      نص الرسالة
                    </label>
                    <textarea
                      rows={4}
                      maxLength={600}
                      placeholder="اكتب رسالتك لكل مستخدمي التطبيق..."
                      value={notifBody}
                      onChange={(e) => setNotifBody(e.target.value)}
                      className="w-full rounded-xl border border-[#303030] bg-[#121212] px-3.5 py-2.5 text-sm text-white placeholder:text-[#666666] focus:border-[#3ea6ff] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sendingNotif}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#ff0033] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#e1002d] disabled:opacity-60"
                  >
                    {sendingNotif ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    إرسال للجميع
                  </button>
                </form>

                {/* Broadcast History */}
                <section className="overflow-hidden rounded-2xl border border-[#2b2b2b] bg-[#181818] lg:col-span-3">
                  <div className="border-b border-[#272727] px-5 py-4">
                    <h2 className="text-sm font-bold text-white">
                      سجل الإشعارات المرسلة ({broadcasts.length})
                    </h2>
                  </div>
                  {broadcasts.length === 0 ? (
                    <div className="px-5 py-12 text-center text-sm text-[#888888]">
                      لم تُرسل أي إشعارات عامة بعد.
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#252525]">
                      {broadcasts.map((msg) => (
                        <li
                          key={msg.id}
                          className="flex items-start justify-between gap-3 px-5 py-4 hover:bg-[#1f1f1f]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  msg.type === 'alert'
                                    ? 'bg-[#ff4e45]'
                                    : msg.type === 'update'
                                      ? 'bg-[#2ba640]'
                                      : 'bg-[#3ea6ff]'
                                }`}
                              />
                              <p className="font-bold text-white">{msg.title}</p>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[#bbbbbb]">{msg.body}</p>
                            <p className="mt-1.5 text-[11px] text-[#777777] tabular-nums">
                              {new Date(msg.createdAt).toLocaleString('ar-MA', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </p>
                          </div>
                          {isAuthorized && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteBroadcast(msg.id)}
                              aria-label="حذف الإشعار"
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#888888] transition-colors hover:bg-[#ff4e45]/15 hover:text-[#ff4e45]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}

            {/* TAB 4: UPDATES */}
            {activeTab === 'updates' && (
              <section className="max-w-2xl space-y-5 rounded-2xl border border-[#2b2b2b] bg-[#181818] p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-white">إدارة ونشر التحديثات</h2>
                    <p className="mt-1 text-xs text-[#aaaaaa]">
                      عند الضغط على «نشر تحديث»، يُحدّث رقم الإصدار في Firebase ويظهر فوراً إشعار «يوجد تحديث جديد» لجميع المستخدمين.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-lg bg-[#2ba640]/15 px-3 py-1.5 text-xs font-bold text-[#2ba640]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span dir="ltr">{siteConfig.latestVersion}</span>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#d4d4d8]">
                    ملاحظات التحديث (تظهر للمستخدمين)
                  </label>
                  <textarea
                    rows={4}
                    maxLength={500}
                    placeholder="مثال: تحسين سرعة التطبيق وإضافة ميزات جديدة لتنظيم المهام..."
                    value={releaseNotes}
                    onChange={(e) => setReleaseNotes(e.target.value)}
                    className="w-full rounded-xl border border-[#303030] bg-[#121212] px-3.5 py-2.5 text-sm text-white placeholder:text-[#666666] focus:border-[#3ea6ff] focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  disabled={publishingUpdate}
                  onClick={() => void handlePublishUpdate()}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#ff0033] px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#ff0033]/20 transition-colors hover:bg-[#e1002d] disabled:opacity-60"
                >
                  {publishingUpdate ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  ) : (
                    <Rocket className="h-4.5 w-4.5" />
                  )}
                  نشر تحديث
                </button>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
