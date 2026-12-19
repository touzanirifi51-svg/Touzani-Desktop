import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Headphones,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Palette,
  Pencil,
  Plus,
  Power,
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
import {
  deleteManagedSite,
  ensurePrimaryManagedSite,
  getDaysRemaining,
  permanentlyDeleteTrashItem,
  PRIMARY_SITE_ID,
  restoreTrashItem,
  saveManagedSite,
  subscribeToAllSupportRequests,
  subscribeToAllTrash,
  subscribeToManagedSites,
  toggleManagedSite,
  updateSupportRequestStatus,
  verifyControlPasscode,
  type ManagedSite,
  type SupportRequest,
  type TrashBinItem,
} from '../utils/masterControl';

type ControlTab = 'sites' | 'trash' | 'support' | 'analytics' | 'site' | 'broadcast';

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
  { name: 'سماوي NASA', primary: '#0284c7', secondary: '#06b6d4' },
  { name: 'أخضر زمردي', primary: '#059669', secondary: '#0d9488' },
  { name: 'أزرق نيلي', primary: '#4f46e5', secondary: '#7c3aed' },
  { name: 'قرمزي ستوديو', primary: '#e11d48', secondary: '#be123c' },
  { name: 'عنبري دافئ', primary: '#d97706', secondary: '#ea580c' },
];

const UNLOCK_SESSION_KEY = 'touzani_master_control_unlocked_v1';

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
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(UNLOCK_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [verifyingPin, setVerifyingPin] = useState(false);

  const [activeTab, setActiveTab] = useState<ControlTab>('sites');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Firebase state
  const [sites, setSites] = useState<ManagedSite[]>([]);
  const [trashItems, setTrashItems] = useState<TrashBinItem[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>([]);
  const [counters, setCounters] = useState<SiteCounters>({
    visitsCount: 0,
    registeredCount: 0,
    installsCount: 0,
  });
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [broadcasts, setBroadcasts] = useState<BroadcastMessage[]>([]);

  // Site modal (Add / Edit)
  const [editingSite, setEditingSite] = useState<ManagedSite | null>(null);
  const [siteModalOpen, setSiteModalOpen] = useState(false);
  const [siteForm, setSiteForm] = useState({
    name: '',
    domain: '',
    description: '',
    enabled: true,
    maintenanceMessage: 'الموقع متوقف مؤقتاً للصيانة والتحديث، يرجى المحاولة لاحقاً.',
    primaryColor: '#00d4ff',
  });
  const [savingFleetSite, setSavingFleetSite] = useState(false);
  const [statsModalSite, setStatsModalSite] = useState<ManagedSite | null>(null);

  // Main site config editor state
  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [savingSite, setSavingSite] = useState(false);

  // Broadcast & Updates
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifType, setNotifType] = useState<'info' | 'update' | 'alert'>('info');
  const [sendingNotif, setSendingNotif] = useState(false);
  const [releaseNotes, setReleaseNotes] = useState(siteConfig.updateNotes || '');
  const [publishingUpdate, setPublishingUpdate] = useState(false);

  // Clock readout for NASA feel
  const [utcNow, setUtcNow] = useState(() => new Date().toISOString().slice(11, 19));

  const isFirebaseAdmin = Boolean(user && isAdminEmail(user.email));

  useEffect(() => {
    const id = window.setInterval(() => {
      setUtcNow(new Date().toISOString().slice(11, 19));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setDraft(siteConfig);
    setReleaseNotes(siteConfig.updateNotes || '');
  }, [siteConfig]);

  useEffect(() => {
    if (!unlocked || !isFirebaseAdmin || !user) {
      return;
    }
    void ensureCountersInitialized();
    void ensurePrimaryManagedSite(user.uid);
    const unsubSites = subscribeToManagedSites(setSites);
    const unsubTrash = subscribeToAllTrash(setTrashItems);
    const unsubSupport = subscribeToAllSupportRequests(setSupportRequests);
    const unsubCounters = subscribeToCounters(setCounters);
    const unsubUsers = subscribeToDirectoryUsers(setUsers);
    const unsubBroadcasts = subscribeToBroadcasts(setBroadcasts, 30);
    return () => {
      unsubSites();
      unsubTrash();
      unsubSupport();
      unsubCounters();
      unsubUsers();
      unsubBroadcasts();
    };
  }, [unlocked, isFirebaseAdmin, user]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyingPin(true);
    setPinError('');
    try {
      const ok = await verifyControlPasscode(pinInput);
      if (ok) {
        setUnlocked(true);
        setPinInput('');
        try {
          window.sessionStorage.setItem(UNLOCK_SESSION_KEY, '1');
        } catch {
          // Ignore.
        }
        onToast('تم فتح مركز التحكم الرئيسي', 'success');
      } else {
        setPinError('كود خاطئ');
        setPinInput('');
      }
    } finally {
      setVerifyingPin(false);
    }
  };

  const handleLockConsole = () => {
    setUnlocked(false);
    try {
      window.sessionStorage.removeItem(UNLOCK_SESSION_KEY);
    } catch {
      // Ignore.
    }
  };

  const pendingSupportCount = supportRequests.filter((r) => r.status === 'pending').length;
  const activeTrashCount = trashItems.filter((i) => !i.restored).length;
  const onlineSitesCount = sites.filter((s) => s.enabled).length;

  const chartData = useMemo(
    () => [
      { name: 'الزوار', value: counters.visitsCount, fill: '#00d4ff' },
      { name: 'المسجلون', value: Math.max(counters.registeredCount, users.length), fill: '#10b981' },
      { name: 'التثبيتات', value: counters.installsCount, fill: '#f59e0b' },
    ],
    [counters, users.length],
  );

  /* ---------------- Passcode Gate (NASA Lock Screen) ---------------- */
  if (!unlocked) {
    return (
      <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#05080f] p-4 text-slate-100">
        {/* Subtle orbital grid background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, #162238 1px, transparent 1px), linear-gradient(to bottom, #162238 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div className="relative w-full max-w-md rounded-2xl border border-[#1d2a42] bg-[#0b111d]/95 p-8 shadow-2xl shadow-cyan-950/30 backdrop-blur">
          <div className="mb-6 flex items-center justify-between border-b border-[#1d2a42] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/15 text-cyan-400">
                <Activity className="h-5 w-5" />
              </span>
              <div className="text-right">
                <p className="font-mono text-[11px] uppercase tracking-widest text-cyan-400" dir="ltr">
                  MASTER CONTROL
                </p>
                <h1 className="text-sm font-bold text-white">مركز التحكم الرئيسي</h1>
              </div>
            </div>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums" dir="ltr">
              UTC {utcNow}
            </span>
          </div>

          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
            <KeyRound className="h-7 w-7" />
          </div>

          <p className="text-center text-sm text-slate-300">
            أدخل الكود السري للوصول إلى لوحة التحكم في مواقعك ونظام الاسترجاع.
          </p>

          <form onSubmit={(e) => void handlePasscodeSubmit(e)} className="mt-6 space-y-4">
            <div>
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                dir="ltr"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (pinError) setPinError('');
                }}
                placeholder="••••••••"
                aria-label="الكود السري"
                className={`min-h-[50px] w-full rounded-xl border bg-[#060a13] px-4 text-center font-mono text-xl tracking-[0.45em] text-white placeholder:tracking-[0.25em] placeholder:text-slate-600 focus:outline-none ${
                  pinError
                    ? 'border-red-500 ring-2 ring-red-500/30'
                    : 'border-[#1d2a42] focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/25'
                }`}
              />
              {pinError && (
                <p
                  role="alert"
                  className="mt-2.5 flex items-center justify-center gap-1.5 text-sm font-bold text-red-400"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  {pinError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={verifyingPin || !pinInput.trim()}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 transition-all hover:brightness-110 disabled:opacity-50"
            >
              {verifyingPin ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              دخول إلى مركز التحكم
            </button>
          </form>

          <button
            type="button"
            onClick={onBackToApp}
            className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold text-slate-400 transition-colors hover:bg-[#141d2e] hover:text-white"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            العودة إلى التطبيق
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- Handlers ---------------- */
  const requireAdminAuth = () => {
    if (!isFirebaseAdmin || !user) {
      onToast('سجّل الدخول بحساب المدير (Google) لتنفيذ هذا الإجراء وحفظه في Firebase', 'error');
      return false;
    }
    return true;
  };

  const openAddSiteModal = () => {
    setEditingSite(null);
    setSiteForm({
      name: '',
      domain: '',
      description: '',
      enabled: true,
      maintenanceMessage: 'الموقع متوقف مؤقتاً للصيانة والتحديث، يرجى المحاولة لاحقاً.',
      primaryColor: '#00d4ff',
    });
    setSiteModalOpen(true);
  };

  const openEditSiteModal = (site: ManagedSite) => {
    setEditingSite(site);
    setSiteForm({
      name: site.name,
      domain: site.domain,
      description: site.description,
      enabled: site.enabled,
      maintenanceMessage: site.maintenanceMessage,
      primaryColor: site.primaryColor,
    });
    setSiteModalOpen(true);
  };

  const handleSaveFleetSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAdminAuth() || !user) return;
    if (!siteForm.domain.trim() || !siteForm.name.trim()) {
      onToast('أدخل اسم الموقع ورابط الدومين', 'error');
      return;
    }
    setSavingFleetSite(true);
    try {
      await saveManagedSite(user.uid, editingSite?.id ?? null, siteForm);
      setSiteModalOpen(false);
      onToast(editingSite ? 'تم تحديث بيانات الموقع في Firebase' : 'تمت إضافة الموقع إلى الأسطول', 'success');
    } catch {
      onToast('تعذّر حفظ الموقع', 'error');
    } finally {
      setSavingFleetSite(false);
    }
  };

  const handleToggleSite = async (site: ManagedSite) => {
    if (!requireAdminAuth() || !user) return;
    try {
      await toggleManagedSite(user.uid, site);
      onToast(site.enabled ? `تم إيقاف ${site.domain}` : `تم تشغيل ${site.domain}`, 'info');
    } catch {
      onToast('تعذّر تغيير حالة الموقع', 'error');
    }
  };

  const handleDeleteSite = async (site: ManagedSite) => {
    if (!requireAdminAuth()) return;
    if (site.id === PRIMARY_SITE_ID) {
      onToast('لا يمكن حذف الموقع الرئيسي — يمكنك إيقافه مؤقتاً فقط', 'error');
      return;
    }
    try {
      await deleteManagedSite(site.id);
      onToast(`تم حذف ${site.domain} من القائمة`, 'info');
    } catch {
      onToast('تعذّر حذف الموقع', 'error');
    }
  };

  const handleRestoreTrash = async (item: TrashBinItem) => {
    if (!requireAdminAuth()) return;
    try {
      await restoreTrashItem(item);
      onToast(`تم استرجاع المهمة «${item.text}» لحساب المستخدم بنجاح`, 'success');
    } catch {
      onToast('تعذّر استرجاع المهمة', 'error');
    }
  };

  const handleDeleteTrashForever = async (item: TrashBinItem) => {
    if (!requireAdminAuth()) return;
    try {
      await permanentlyDeleteTrashItem(item.id);
      onToast('تم حذف العنصر نهائياً من سلة المحذوفات', 'info');
    } catch {
      onToast('تعذّر الحذف النهائي', 'error');
    }
  };

  const handleResolveSupport = async (req: SupportRequest, approveRestore: boolean) => {
    if (!requireAdminAuth()) return;
    try {
      if (approveRestore && req.trashItemId) {
        const match = trashItems.find((t) => t.id === req.trashItemId && !t.restored);
        if (match) {
          await restoreTrashItem(match);
        }
      }
      await updateSupportRequestStatus(
        req.id,
        'resolved',
        approveRestore
          ? 'تم قبول طلبك واسترجاع المهمة بنجاح إلى قائمتك.'
          : 'تمت مراجعة الطلب وحلّ المشكلة.',
      );
      onToast('تم قبول الطلب ومعالجته بنجاح', 'success');
    } catch {
      onToast('تعذّر تحديث حالة الطلب', 'error');
    }
  };

  const handleRejectSupport = async (req: SupportRequest) => {
    if (!requireAdminAuth()) return;
    try {
      await updateSupportRequestStatus(req.id, 'rejected', 'تعذّر تنفيذ الطلب حالياً.');
      onToast('تم رفض الطلب', 'info');
    } catch {
      onToast('تعذّر رفض الطلب', 'error');
    }
  };

  const handleSaveSiteConfig = async () => {
    if (!requireAdminAuth() || !user) return;
    setSavingSite(true);
    try {
      await saveSiteConfig(user.uid, draft);
      onUpdateLocalSiteConfig(draft);
      onToast('تم حفظ تعديلات الموقع في Firebase', 'success');
    } catch {
      onToast('تعذّر حفظ التعديلات', 'error');
    } finally {
      setSavingSite(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAdminAuth() || !user) return;
    if (!notifTitle.trim() || !notifBody.trim()) {
      onToast('أدخل عنوان الإشعار ونص الرسالة', 'error');
      return;
    }
    setSendingNotif(true);
    try {
      await sendBroadcastMessage(user.uid, { title: notifTitle, body: notifBody, type: notifType });
      setNotifTitle('');
      setNotifBody('');
      onToast('تم إرسال الإشعار لجميع المستخدمين', 'success');
    } catch {
      onToast('تعذّر إرسال الإشعار', 'error');
    } finally {
      setSendingNotif(false);
    }
  };

  const handlePublishUpdate = async () => {
    if (!requireAdminAuth() || !user) return;
    setPublishingUpdate(true);
    try {
      const stamp = `v${new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '')}`;
      const next: SiteConfig = {
        ...siteConfig,
        latestVersion: stamp,
        updateNotes: releaseNotes.trim() || 'تحديث جديد لتحسين الأداء.',
      };
      await saveSiteConfig(user.uid, next);
      await sendBroadcastMessage(user.uid, {
        title: `تحديث جديد (${stamp})`,
        body: next.updateNotes,
        type: 'update',
      });
      onToast(`تم نشر التحديث ${stamp}`, 'success');
    } catch {
      onToast('تعذّر نشر التحديث', 'error');
    } finally {
      setPublishingUpdate(false);
    }
  };

  const navItems: { id: ControlTab; label: string; icon: typeof Globe; badge?: number }[] = [
    { id: 'sites', label: 'مواقعي', icon: Globe, badge: sites.length || undefined },
    { id: 'trash', label: 'سلة المحذوفات', icon: Trash2, badge: activeTrashCount || undefined },
    { id: 'support', label: 'طلبات الدعم', icon: Headphones, badge: pendingSupportCount || undefined },
    { id: 'analytics', label: 'الإحصائيات', icon: BarChart3 },
    { id: 'site', label: 'تعديل الموقع', icon: Palette },
    { id: 'broadcast', label: 'الإشعارات والتحديثات', icon: BellRing },
  ];

  const effectiveRegistered = Math.max(counters.registeredCount, users.length);

  const handleExportAllDataJson = () => {
    const today = new Date().toISOString().slice(0, 10);
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Touzani Master Control',
      siteConfig,
      counters: {
        ...counters,
        effectiveRegistered,
      },
      managedSites: sites,
      users,
      trashItems,
      supportRequests,
      broadcasts,
    };
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `touzani-control-backup-${today}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onToast('تم تصدير بيانات الموقع والمستخدمين كملف JSON', 'success');
    } catch {
      onToast('تعذّر تصدير ملف JSON', 'error');
    }
  };

  return (
    <div className="flex min-h-[100dvh] bg-[#05080f] text-slate-100">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* NASA Mission Control Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-68 flex-col border-l border-[#1d2a42] bg-[#090e1a] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#1d2a42] px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/15 text-cyan-400">
              <Activity className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="font-mono text-[11px] font-bold tracking-widest text-cyan-400" dir="ltr">
                MASTER CTRL
              </p>
              <p className="text-xs font-bold text-white">مركز التحكم الرئيسي</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="إغلاق القائمة"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-[#141d2e] hover:text-white lg:hidden"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Telemetry Status Mini Box */}
        <div className="mx-3 mt-3 rounded-xl border border-[#1d2a42] bg-[#0d1526] p-3 font-mono text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">UTC CLOCK</span>
            <span className="font-semibold text-cyan-400 tabular-nums" dir="ltr">
              {utcNow}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-slate-400">FLEET ONLINE</span>
            <span className="flex items-center gap-1.5 font-semibold text-emerald-400 tabular-nums" dir="ltr">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {onlineSitesCount}/{sites.length}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-slate-400">CLOUD LINK</span>
            <span className={`font-semibold ${isFirebaseAdmin ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isFirebaseAdmin ? 'SECURE' : 'AUTH REQ'}
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1 p-3" aria-label="أقسام مركز التحكم">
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
                className={`relative flex min-h-[42px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? 'border border-cyan-500/35 bg-cyan-500/10 text-cyan-300'
                    : 'border border-transparent text-slate-400 hover:bg-[#111a2e] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="font-mono text-[11px] font-bold text-slate-300 tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Controls */}
        <div className="space-y-1.5 border-t border-[#1d2a42] p-3">
          <button
            type="button"
            onClick={handleLockConsole}
            className="flex min-h-[38px] w-full items-center gap-2 rounded-xl border border-[#1d2a42] bg-[#0d1526] px-3.5 py-1.5 text-xs font-semibold text-amber-400 transition-colors hover:bg-[#141f36]"
          >
            <Lock className="h-3.5 w-3.5 shrink-0" />
            قفل المركز بالكود
          </button>
          <button
            type="button"
            onClick={onBackToApp}
            className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-slate-400 transition-colors hover:bg-[#111a2e] hover:text-white"
          >
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            العودة للتطبيق
          </button>
          {user && (
            <button
              type="button"
              onClick={onSignOut}
              className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/10"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              تسجيل خروج Google
            </button>
          )}
        </div>
      </aside>

      {/* Main Telemetry Console */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#1d2a42] bg-[#090e1a]/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d2a42] text-slate-200 hover:bg-[#141d2e] lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-white sm:text-lg">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportAllDataJson}
              title="تصدير بيانات الموقع والمستخدمين كملف JSON"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-300 transition-colors hover:bg-cyan-500/20"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">تصدير JSON</span>
            </button>
            {isFirebaseAdmin ? (
              <span className="hidden items-center gap-1.5 font-mono text-[11px] font-semibold text-emerald-400 sm:inline-flex">
                <ShieldCheck className="h-4 w-4" />
                {ADMIN_EMAIL}
              </span>
            ) : (
              <button
                type="button"
                onClick={user ? onSignOut : onSignIn}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400"
              >
                {user ? 'تغيير حساب المدير' : 'ربط Google (Firebase)'}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-6xl space-y-5">
            {/* Firebase Owner Verification Notice if passcode unlocked without Google Admin */}
            {authReady && !isFirebaseAdmin && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <ShieldAlert className="h-5 w-5 shrink-0 text-amber-400" />
                  <div>
                    <p className="text-sm font-bold text-amber-200">
                      للمزامنة الحقيقية والحماية الكاملة في Firebase
                    </p>
                    <p className="text-xs text-amber-200/80">
                      سجّل الدخول بحساب Google المصرّح به لتشغيل/إيقاف المواقع ورؤية سلة المحذوفات وطلبات الدعم الحقيقية.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={user ? onSignOut : onSignIn}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300"
                >
                  {user ? 'تغيير الحساب' : 'تسجيل الدخول بـ Google'}
                </button>
              </div>
            )}

            {/* TAB 1: SITES FLEET */}
            {activeTab === 'sites' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-white">أسطول المواقع ({sites.length})</h2>
                    <p className="text-xs text-slate-400">
                      تحكم فوري في تشغيل وإيقاف وتعديل وإحصائيات كل مواقعك من مكان واحد.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddSiteModal}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.5} />
                    إضافة موقع جديد
                  </button>
                </div>

                {sites.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#24324d] bg-[#0b111d] p-10 text-center">
                    <Globe className="mx-auto mb-3 h-8 w-8 text-cyan-400/70" />
                    <p className="text-sm font-bold text-white">
                      {isFirebaseAdmin
                        ? 'جارٍ تهيئة touzani-desktop.vercel.app...'
                        : 'اربط حساب Google للمدير لعرض وإدارة touzani-desktop.vercel.app وباقي مواقعك'}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {sites.map((site) => (
                      <article
                        key={site.id}
                        className="flex flex-col justify-between rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-5 transition-colors hover:border-cyan-500/40"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                                style={{ backgroundColor: site.primaryColor }}
                              >
                                <Globe className="h-5 w-5" />
                              </span>
                              <div className="min-w-0">
                                <h3 className="truncate text-sm font-bold text-white">
                                  {site.name}
                                </h3>
                                <a
                                  href={`https://${site.domain}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 truncate font-mono text-[11.5px] text-cyan-400 hover:underline"
                                  dir="ltr"
                                >
                                  {site.domain}
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                </a>
                              </div>
                            </div>

                            <span
                              className={`inline-flex shrink-0 items-center gap-1.5 font-mono text-[10.5px] font-bold ${
                                site.enabled ? 'text-emerald-400' : 'text-red-400'
                              }`}
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  site.enabled ? 'bg-emerald-400' : 'bg-red-400'
                                }`}
                              />
                              {site.enabled ? 'ONLINE' : 'OFFLINE'}
                            </span>
                          </div>

                          <p className="mt-3 text-xs leading-relaxed text-slate-400">
                            {site.description || 'لا يوجد وصف مضاف.'}
                          </p>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#1d2a42] pt-4">
                          <button
                            type="button"
                            onClick={() => void handleToggleSite(site)}
                            className={`inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
                              site.enabled
                                ? 'border border-red-500/35 bg-red-500/10 text-red-400 hover:bg-red-500/20'
                                : 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" />
                            {site.enabled ? 'إيقاف' : 'تشغيل'}
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditSiteModal(site)}
                            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#1d2a42] bg-[#101828] px-3 text-xs font-semibold text-slate-200 hover:border-cyan-500/40 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            تعديل
                          </button>

                          <button
                            type="button"
                            onClick={() => setStatsModalSite(site)}
                            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#1d2a42] bg-[#101828] px-3 text-xs font-semibold text-cyan-400 hover:border-cyan-500/40"
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                            إحصائيات
                          </button>

                          {site.id !== PRIMARY_SITE_ID && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteSite(site)}
                              aria-label="حذف الموقع"
                              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1d2a42] text-slate-400 hover:border-red-500/40 hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* TAB 2: 30-DAY TRASH RECOVERY */}
            {activeTab === 'trash' && (
              <section className="overflow-hidden rounded-2xl border border-[#1d2a42] bg-[#0b111d]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1d2a42] px-5 py-4">
                  <div>
                    <h2 className="text-sm font-bold text-white">
                      سلة المحذوفات — احتفاظ لمدة 30 يوماً ({trashItems.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                      كل مهمة يحذفها المستخدم تُحفظ هنا لمدة 30 يوماً ويمكنك استرجاعها لحسابه بضغطة واحدة.
                    </p>
                  </div>
                </div>

                {trashItems.length === 0 ? (
                  <div className="px-5 py-14 text-center text-sm text-slate-400">
                    سلة المحذوفات فارغة حالياً.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#172236]">
                    {trashItems.map((item) => {
                      const daysLeft = getDaysRemaining(item.expiresAt);
                      return (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-[#0f1729]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-bold text-white">{item.text}</p>
                              {item.restored && (
                                <span className="font-mono text-[10.5px] font-bold text-emerald-400">
                                  تم الاسترجاع ✓
                                </span>
                              )}
                            </div>
                            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                              <span dir="ltr">{item.ownerEmail || item.ownerName}</span>
                              <span className="inline-flex items-center gap-1 font-mono text-amber-400">
                                <Clock className="h-3 w-3" />
                                متبقي {daysLeft} يوم
                              </span>
                              <span>
                                {new Date(item.deletedAt).toLocaleString('ar-MA', {
                                  dateStyle: 'short',
                                  timeStyle: 'short',
                                })}
                              </span>
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {!item.restored && (
                              <button
                                type="button"
                                onClick={() => void handleRestoreTrash(item)}
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                استرجاع
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteTrashForever(item)}
                              aria-label="حذف نهائي"
                              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1d2a42] text-slate-400 hover:border-red-500/40 hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}

            {/* TAB 3: SUPPORT REQUESTS */}
            {activeTab === 'support' && (
              <section className="overflow-hidden rounded-2xl border border-[#1d2a42] bg-[#0b111d]">
                <div className="border-b border-[#1d2a42] px-5 py-4">
                  <h2 className="text-sm font-bold text-white">
                    طلبات الدعم والاسترجاع ({supportRequests.length})
                  </h2>
                  <p className="text-xs text-slate-400">
                    اقبل الطلب لاسترجاع المهمة المحذوفة تلقائياً إلى قائمة المستخدم.
                  </p>
                </div>

                {supportRequests.length === 0 ? (
                  <div className="px-5 py-14 text-center text-sm text-slate-400">
                    لا توجد طلبات دعم حالياً.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#172236]">
                    {supportRequests.map((req) => (
                      <li
                        key={req.id}
                        className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 hover:bg-[#0f1729]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-white">{req.ownerName}</span>
                            <span className="font-mono text-[11px] text-slate-400" dir="ltr">
                              {req.ownerEmail}
                            </span>
                            <span
                              className={`font-mono text-[10.5px] font-bold ${
                                req.status === 'pending'
                                  ? 'text-amber-400'
                                  : req.status === 'resolved'
                                    ? 'text-emerald-400'
                                    : 'text-red-400'
                              }`}
                            >
                              {req.status === 'pending'
                                ? 'قيد الانتظار'
                                : req.status === 'resolved'
                                  ? 'تمت المعالجة'
                                  : 'مرفوض'}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-slate-200">{req.message}</p>
                          {req.taskText && (
                            <p className="mt-1 text-xs text-cyan-400">
                              المهمة المطلوبة: <strong>{req.taskText}</strong>
                            </p>
                          )}
                          <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                            {new Date(req.createdAt).toLocaleString('ar-MA', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </p>
                        </div>

                        {req.status === 'pending' && (
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleResolveSupport(req, Boolean(req.trashItemId))}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {req.trashItemId ? 'قبول واسترجاع' : 'قبول وحل'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRejectSupport(req)}
                              className="inline-flex min-h-[36px] items-center rounded-xl border border-red-500/35 px-3 text-xs font-semibold text-red-400 hover:bg-red-500/10"
                            >
                              رفض
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* TAB 4: GLOBAL ANALYTICS */}
            {activeTab === 'analytics' && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-5">
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="text-xs font-semibold">الزوار</span>
                      <Eye className="h-4.5 w-4.5 text-cyan-400" />
                    </div>
                    <p className="mt-3 font-mono text-3xl font-bold text-white tabular-nums">
                      {counters.visitsCount.toLocaleString('en-US')}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-5">
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="text-xs font-semibold">المسجلون</span>
                      <Users className="h-4.5 w-4.5 text-emerald-400" />
                    </div>
                    <p className="mt-3 font-mono text-3xl font-bold text-white tabular-nums">
                      {effectiveRegistered.toLocaleString('en-US')}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-5">
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="text-xs font-semibold">مرات التثبيت</span>
                      <Download className="h-4.5 w-4.5 text-amber-400" />
                    </div>
                    <p className="mt-3 font-mono text-3xl font-bold text-white tabular-nums">
                      {counters.installsCount.toLocaleString('en-US')}
                    </p>
                  </div>
                </div>

                <section className="rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-5">
                  <h2 className="mb-4 text-sm font-bold text-white">مؤشرات الأداء</h2>
                  <div className="h-64 w-full" dir="ltr">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1d2a42" vertical={false} />
                        <XAxis dataKey="name" stroke="#94a3b8" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                        <YAxis stroke="#94a3b8" allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                        <Tooltip
                          cursor={{ fill: 'rgba(0,212,255,0.06)' }}
                          contentStyle={{
                            backgroundColor: '#0b111d',
                            border: '1px solid #1d2a42',
                            borderRadius: 12,
                            color: '#f8fafc',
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

                <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-5">
                  <div>
                    <h2 className="text-sm font-bold text-white">تصدير نسخة كاملة من البيانات (JSON)</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      يتضمن إعدادات الموقع، الإحصائيات، قائمة المواقع، المستخدمين ({users.length})، سلة المحذوفات ({trashItems.length})، وطلبات الدعم ({supportRequests.length}).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportAllDataJson}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-cyan-400"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    تحميل ملف JSON
                  </button>
                </section>
              </>
            )}

            {/* TAB 5: SITE CUSTOMIZATION */}
            {activeTab === 'site' && (
              <section className="space-y-5 rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-6">
                <h2 className="text-base font-bold text-white">تعديل هوية الموقع الرئيسي</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">عنوان الموقع</label>
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.siteTitle}
                      onChange={(e) => setDraft({ ...draft, siteTitle: e.target.value })}
                      className="min-h-[42px] w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                      <ImageIcon className="h-3.5 w-3.5" />
                      رابط صورة الشعار
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={draft.logoUrl}
                      onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                      className="min-h-[42px] w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3.5 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">وصف الموقع</label>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={draft.siteDescription}
                    onChange={(e) => setDraft({ ...draft, siteDescription: e.target.value })}
                    className="w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setDraft({ ...draft, primaryColor: p.primary, secondaryColor: p.secondary })}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#1d2a42] bg-[#060a13] px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-500/40"
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ background: `linear-gradient(135deg, ${p.primary}, ${p.secondary})` }}
                      />
                      {p.name}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 border-t border-[#1d2a42] pt-4">
                  <button
                    type="button"
                    disabled={savingSite}
                    onClick={() => void handleSaveSiteConfig()}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-cyan-500 px-5 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
                  >
                    {savingSite ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    حفظ التعديلات
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...DEFAULT_SITE_CONFIG, latestVersion: siteConfig.latestVersion })}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#1d2a42] px-4 text-xs font-semibold text-slate-300 hover:bg-[#141d2e]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    الافتراضي
                  </button>
                </div>
              </section>
            )}

            {/* TAB 6: BROADCASTS & UPDATES */}
            {activeTab === 'broadcast' && (
              <div className="grid gap-5 lg:grid-cols-2">
                <form
                  onSubmit={(e) => void handleSendBroadcast(e)}
                  className="space-y-4 rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-5"
                >
                  <h2 className="text-sm font-bold text-white">إرسال إشعار للجميع</h2>
                  <select
                    value={notifType}
                    onChange={(e) => setNotifType(e.target.value as 'info' | 'update' | 'alert')}
                    className="min-h-[40px] w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3 text-sm text-white"
                  >
                    <option value="info">إعلان عام</option>
                    <option value="update">تحديث جديد</option>
                    <option value="alert">تنبيه مهم</option>
                  </select>
                  <input
                    type="text"
                    placeholder="عنوان الإشعار"
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3.5 text-sm text-white"
                  />
                  <textarea
                    rows={3}
                    placeholder="نص الرسالة لكل المستخدمين..."
                    value={notifBody}
                    onChange={(e) => setNotifBody(e.target.value)}
                    className="w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3.5 py-2.5 text-sm text-white"
                  />
                  <button
                    type="submit"
                    disabled={sendingNotif}
                    className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 text-sm font-bold text-slate-950 hover:bg-cyan-400"
                  >
                    <Send className="h-4 w-4" />
                    إرسال للجميع
                  </button>

                  {broadcasts.length > 0 && (
                    <div className="space-y-2 border-t border-[#1d2a42] pt-3">
                      {broadcasts.slice(0, 5).map((m) => (
                        <div key={m.id} className="flex items-start justify-between gap-2 text-xs">
                          <div>
                            <p className="font-bold text-white">{m.title}</p>
                            <p className="text-slate-400">{m.body}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void deleteBroadcastMessage(m.id)}
                            className="text-slate-500 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </form>

                <section className="space-y-4 rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">نشر تحديث جديد</h2>
                    <span className="font-mono text-xs text-emerald-400" dir="ltr">
                      {siteConfig.latestVersion}
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    placeholder="ملاحظات التحديث..."
                    value={releaseNotes}
                    onChange={(e) => setReleaseNotes(e.target.value)}
                    className="w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3.5 py-2.5 text-sm text-white"
                  />
                  <button
                    type="button"
                    disabled={publishingUpdate}
                    onClick={() => void handlePublishUpdate()}
                    className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <Rocket className="h-4 w-4" />
                    نشر تحديث
                  </button>
                </section>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Add / Edit Site Modal */}
      {siteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSiteModalOpen(false)}
        >
          <form
            onSubmit={(e) => void handleSaveFleetSite(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingSite ? 'تعديل الموقع' : 'إضافة موقع جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setSiteModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="اسم الموقع (مثال: Touzani Store)"
              value={siteForm.name}
              onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3.5 text-sm text-white"
            />
            <input
              type="text"
              required
              dir="ltr"
              placeholder="example.vercel.app"
              value={siteForm.domain}
              onChange={(e) => setSiteForm({ ...siteForm, domain: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3.5 font-mono text-sm text-white"
            />
            <textarea
              rows={2}
              placeholder="وصف قصير للموقع"
              value={siteForm.description}
              onChange={(e) => setSiteForm({ ...siteForm, description: e.target.value })}
              className="w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3.5 py-2 text-sm text-white"
            />
            <input
              type="text"
              placeholder="رسالة التوقف / الصيانة"
              value={siteForm.maintenanceMessage}
              onChange={(e) => setSiteForm({ ...siteForm, maintenanceMessage: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-[#1d2a42] bg-[#060a13] px-3.5 text-xs text-white"
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={siteForm.enabled}
                  onChange={(e) => setSiteForm({ ...siteForm, enabled: e.target.checked })}
                  className="h-4 w-4 accent-emerald-500"
                />
                الموقع قيد التشغيل (ONLINE)
              </label>
              <input
                type="color"
                value={siteForm.primaryColor}
                onChange={(e) => setSiteForm({ ...siteForm, primaryColor: e.target.value })}
                className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent"
              />
            </div>
            <button
              type="submit"
              disabled={savingFleetSite}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 text-sm font-bold text-slate-950 hover:bg-cyan-400"
            >
              {savingFleetSite ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              حفظ الموقع
            </button>
          </form>
        </div>
      )}

      {/* Per-Site Stats Modal */}
      {statsModalSite && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setStatsModalSite(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#1d2a42] bg-[#0b111d] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">{statsModalSite.name}</h3>
                <p className="font-mono text-xs text-cyan-400" dir="ltr">
                  {statsModalSite.domain}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStatsModalSite(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-[#1d2a42] bg-[#060a13] p-3">
                <p className="text-[11px] text-slate-400">الزوار</p>
                <p className="mt-1 font-mono text-lg font-bold text-cyan-400 tabular-nums">
                  {statsModalSite.id === PRIMARY_SITE_ID ? counters.visitsCount : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-[#1d2a42] bg-[#060a13] p-3">
                <p className="text-[11px] text-slate-400">المسجلون</p>
                <p className="mt-1 font-mono text-lg font-bold text-emerald-400 tabular-nums">
                  {statsModalSite.id === PRIMARY_SITE_ID ? effectiveRegistered : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-[#1d2a42] bg-[#060a13] p-3">
                <p className="text-[11px] text-slate-400">التثبيتات</p>
                <p className="mt-1 font-mono text-lg font-bold text-amber-400 tabular-nums">
                  {statsModalSite.id === PRIMARY_SITE_ID ? counters.installsCount : '—'}
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              {statsModalSite.id === PRIMARY_SITE_ID
                ? 'بيانات حية متزامنة مباشرة مع Firebase Firestore.'
                : 'للمواقع الإضافية، اربط الموقع بنفس مشروع Firebase لقراءة عدادات الزيارات التلقائية هنا.'}
            </p>
            <button
              type="button"
              onClick={() => setStatsModalSite(null)}
              className="w-full rounded-xl border border-[#1d2a42] py-2 text-xs font-semibold text-slate-200 hover:bg-[#141d2e]"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
