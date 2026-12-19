import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BarChart3,
  Bell,
  BellOff,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Columns3,
  Download,
  LogOut,
  Menu,
  PanelLeft,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Smartphone,
  SunMedium,
  Table2,
  Timer,
  WifiOff,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import AdminPage from './pages/Admin';
import { AlarmModal } from './components/AlarmModal';
import { AnalyticsView } from './components/AnalyticsView';
import { CommandPalette } from './components/CommandPalette';
import { InstallModal } from './components/InstallModal';
import { InstallPageView } from './components/InstallPageView';
import { KanbanView } from './components/KanbanView';
import { NotificationPermissionModal } from './components/NotificationPermissionModal';
import { QuickAddBar } from './components/QuickAddBar';
import { RightDock } from './components/RightDock';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TaskTableView } from './components/TaskTableView';
import { TimelineView } from './components/TimelineView';
import { ToastBanner } from './components/ToastBanner';
import { TrashSupportModal } from './components/TrashSupportModal';
import {
  CATEGORY_META,
  POMODORO_PRESETS,
  PRIORITY_META,
  SMART_VIEW_META,
  SUPPORT_PHONE,
} from './constants';
import { useAppUpdater } from './hooks/useAppUpdater';
import { useDesktopInstall } from './hooks/useDesktopInstall';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type {
  AlarmSound,
  DockTab,
  FocusStats,
  PomodoroMode,
  SmartView,
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  ThemeMode,
  ToastMessage,
  ToastTone,
  ViewMode,
} from './types';
import {
  type NotifState,
  ensureWebPushSubscription,
  getNotificationState,
  loadNotificationsEnabled,
  playAlarmChime,
  playFocusCompleteChime,
  requestDesktopNotificationPermission,
  saveNotificationsEnabled,
  showDesktopNotification,
} from './utils/alerts';
import {
  applySiteConfigToDocument,
  isAdminEmail,
  loadCachedSiteConfig,
  subscribeToBroadcasts,
  subscribeToSiteConfig,
  trackSiteCounter,
  upsertUserDirectoryEntry,
  type SiteConfig,
} from './utils/adminConfig';
import {
  addLocalTrashItem,
  archiveDeletedTaskToCloud,
  loadLocalTrash,
  removeLocalTrashItem,
  restoreTrashItem,
  submitSupportRequest,
  subscribeToPrimarySiteStatus,
  subscribeToUserSupportRequests,
  subscribeToUserTrash,
  type SupportRequest,
  type TrashBinItem,
} from './utils/masterControl';
import {
  createCloudTask,
  deleteCloudTask,
  ensureUserWorkspace,
  saveCloudWorkspacePrefs,
  subscribeToCloudTasks,
  updateCloudTask,
  uploadLocalTasksBatch,
} from './utils/cloudSync';
import {
  createTask,
  exportBackupToFile,
  generateId,
  getClockInfo,
  getDateKey,
  getSnoozedTime,
  loadAlarmSound,
  loadFocusStats,
  loadScratchpad,
  loadTasks,
  loadTheme,
  parseBackupJson,
  saveAlarmSound,
  saveFocusStats,
  saveScratchpad,
  saveTasks,
  saveTheme,
} from './utils/storage';

type SortOption = 'created' | 'priority' | 'time';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [scratchpad, setScratchpad] = useState<string>(() => loadScratchpad());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [alarmSound, setAlarmSound] = useState<AlarmSound>(() => loadAlarmSound());
  const [focusStats, setFocusStats] = useState<FocusStats>(() => loadFocusStats());

  const [smartView, setSmartView] = useState<SmartView>('today');
  const [selectedCategory, setSelectedCategory] = useState<TaskCategory | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [sortBy, setSortBy] = useState<SortOption>('created');
  const [searchQuery, setSearchQuery] = useState('');

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dockOpen, setDockOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true,
  );
  const [dockTab, setDockTab] = useState<DockTab>('focus');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [now, setNow] = useState<Date>(() => new Date());
  const [notifState, setNotifState] = useState<NotifState>(() => getNotificationState());
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() =>
    loadNotificationsEnabled(),
  );
  const [notifBannerDismissed, setNotifBannerDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('Touzani_NotifBannerDismissed_v1') === '1';
    } catch {
      return false;
    }
  });
  const [alarmQueue, setAlarmQueue] = useState<string[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Pomodoro state
  const [pomodoroMode, setPomodoroMode] = useState<PomodoroMode>('focus');
  const [pomodoroSecondsLeft, setPomodoroSecondsLeft] = useState<number>(
    POMODORO_PRESETS.focus.minutes * 60,
  );
  const [pomodoroRunning, setPomodoroRunning] = useState(false);
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);

  const { canInstall, isInstalled, shouldShowInstallButton, platform, install } =
    useDesktopInstall();
  const [showInstallModal, setShowInstallModal] = useState(false);
  const isOnline = useOnlineStatus();

  const handleUpdateDetected = useCallback(() => {
    showDesktopNotification(
      'Touzani — يوجد تحديث جديد',
      'اضغط لتحديث التطبيق إلى أحدث نسخة.',
      'touzani-update',
    );
  }, []);

  const {
    updateAvailable,
    hasPendingUpdate,
    checking: checkingUpdate,
    applyUpdate,
    dismissUpdate,
    checkForUpdates,
  } = useAppUpdater({ onUpdateAvailable: handleUpdateDetected });

  const [showBgNotifModal, setShowBgNotifModal] = useState(false);

  const isAdminLocation = () => {
    if (typeof window === 'undefined') return false;
    const p = window.location.pathname.replace(/\/+$/, '');
    const h = window.location.hash.toLowerCase();
    return (
      p === '/admin' ||
      p === '/admin.html' ||
      p === '/admin/index.html' ||
      p === '/control' ||
      p === '/control.html' ||
      p === '/control/index.html' ||
      h === '#admin' ||
      h === '#/admin' ||
      h === '#control' ||
      h === '#/control'
    );
  };

  // /admin & /control SPA routing, live Firestore SiteConfig & Master Control state
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => isAdminLocation());
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => loadCachedSiteConfig());
  const [primarySiteStatus, setPrimarySiteStatus] = useState<{
    enabled: boolean;
    maintenanceMessage: string;
  }>({ enabled: true, maintenanceMessage: '' });
  const [showTrashSupportModal, setShowTrashSupportModal] = useState(false);
  const [localTrash, setLocalTrash] = useState<TrashBinItem[]>(() => loadLocalTrash());
  const [cloudTrash, setCloudTrash] = useState<TrashBinItem[]>([]);
  const [userSupportRequests, setUserSupportRequests] = useState<SupportRequest[]>([]);
  const [remoteUpdateBanner, setRemoteUpdateBanner] = useState<{
    version: string;
    notes: string;
  } | null>(null);
  const initialBroadcastLoadedRef = useRef(false);

  const navigateTo = useCallback((path: string) => {
    if (window.location.pathname !== path || window.location.hash) {
      window.history.pushState({}, '', path);
    }
    setIsAdminRoute(path === '/admin' || path === '/control');
  }, []);

  // Firebase Cloud Sync state (optional — offline localStorage always works)
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [savedUserProfile, setSavedUserProfile] = useState<{
    displayName: string;
    photoURL: string | null;
    email: string | null;
  } | null>(() => {
    try {
      const raw = window.localStorage.getItem('Touzani_UserProfile_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        displayName?: string;
        photoURL?: string | null;
        email?: string | null;
      };
      if (!parsed.displayName) return null;
      return {
        displayName: parsed.displayName,
        photoURL: parsed.photoURL ?? null,
        email: parsed.email ?? null,
      };
    } catch {
      return null;
    }
  });
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const quickAddRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);
  const tasksRef = useRef<Task[]>(tasks);
  const scratchpadRef = useRef<string>(scratchpad);
  const themeRef = useRef<ThemeMode>(theme);
  const alarmSoundRef = useRef<AlarmSound>(alarmSound);
  const cloudUidRef = useRef<string | null>(null);
  const cloudPrefsReadyRef = useRef(false);
  const lastHydratedScratchpadRef = useRef<string | null>(null);
  const offeredLocalUploadRef = useRef<string | null>(null);
  const taskSyncTimersRef = useRef<Map<string, number>>(new Map());

  // Sync dark mode class on <html>
  useEffect(() => {
    themeRef.current = theme;
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    tasksRef.current = tasks;
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    scratchpadRef.current = scratchpad;
    saveScratchpad(scratchpad);
  }, [scratchpad]);

  useEffect(() => {
    alarmSoundRef.current = alarmSound;
    saveAlarmSound(alarmSound);
  }, [alarmSound]);

  useEffect(() => {
    cloudUidRef.current = cloudUser?.uid ?? null;
  }, [cloudUser]);

  useEffect(() => {
    saveFocusStats(focusStats);
  }, [focusStats]);

  const showToast = useCallback(
    (
      text: string,
      tone: ToastTone = 'info',
      action?: { label: string; onAction: () => void },
      durationMs = 4200,
    ) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastIdRef.current += 1;
      setToast({
        id: toastIdRef.current,
        text,
        tone,
        actionLabel: action?.label,
        onAction: action?.onAction,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  useEffect(() => {
    const timers = taskSyncTimersRef.current;
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const syncTaskUpdate = useCallback(
    (updated: Task, delayMs = 0) => {
      const uid = cloudUidRef.current;
      if (!uid) {
        return;
      }
      const existingTimer = taskSyncTimersRef.current.get(updated.id);
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer);
        taskSyncTimersRef.current.delete(updated.id);
      }
      const run = () => {
        taskSyncTimersRef.current.delete(updated.id);
        void updateCloudTask(uid, updated).catch(() => {
          showToast('تعذّرت مزامنة التعديل مع السحابة', 'error');
        });
      };
      if (delayMs > 0) {
        taskSyncTimersRef.current.set(updated.id, window.setTimeout(run, delayMs));
      } else {
        run();
      }
    },
    [showToast],
  );

  // Listen to Firebase Auth state & persist user name/photo locally + directory
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
      setAuthReady(true);
      setAvatarBroken(false);
      if (user) {
        const profile = {
          displayName: user.displayName || user.email || 'مستخدم Google',
          photoURL: user.photoURL ?? null,
          email: user.email ?? null,
        };
        setSavedUserProfile(profile);
        try {
          window.localStorage.setItem('Touzani_UserProfile_v1', JSON.stringify(profile));
        } catch {
          // Ignore storage errors.
        }
        void upsertUserDirectoryEntry({
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
        }).then((isNewUser) => {
          if (isNewUser) {
            void trackSiteCounter('registeredCount');
          }
        });
      } else {
        setSavedUserProfile(null);
        try {
          window.localStorage.removeItem('Touzani_UserProfile_v1');
        } catch {
          // Ignore storage errors.
        }
        cloudPrefsReadyRef.current = false;
        offeredLocalUploadRef.current = null;
        lastHydratedScratchpadRef.current = null;
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync browser back/forward & hash navigation for /admin route
  useEffect(() => {
    const syncRoute = () => {
      setIsAdminRoute(isAdminLocation());
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Apply live Firestore site customization (title, description, colors, theme-color)
  useEffect(() => {
    applySiteConfigToDocument(siteConfig);
  }, [siteConfig]);

  useEffect(() => {
    const unsubConfig = subscribeToSiteConfig((next) => {
      setSiteConfig(next);
      try {
        const seen = window.localStorage.getItem('Touzani_SeenRemoteVersion_v1');
        if (!seen) {
          window.localStorage.setItem('Touzani_SeenRemoteVersion_v1', next.latestVersion);
        } else if (next.latestVersion && next.latestVersion !== seen) {
          setRemoteUpdateBanner({
            version: next.latestVersion,
            notes: next.updateNotes || 'يوجد تحديث جديد، هل تريد التحديث؟',
          });
        }
      } catch {
        // Ignore storage errors.
      }
    });
    return () => unsubConfig();
  }, []);

  // Listen to primary site enabled/maintenance status controlled from Master Control App
  useEffect(() => {
    const unsubStatus = subscribeToPrimarySiteStatus((status) => {
      setPrimarySiteStatus(status);
    });
    return () => unsubStatus();
  }, []);

  // Sync user's 30-day cloud trash & support requests when signed in
  useEffect(() => {
    if (!cloudUser) {
      setCloudTrash([]);
      setUserSupportRequests([]);
      return;
    }
    const unsubTrash = subscribeToUserTrash(cloudUser.uid, (items) => {
      setCloudTrash(items);
    });
    const unsubRequests = subscribeToUserSupportRequests(cloudUser.uid, (requests) => {
      setUserSupportRequests(requests);

      // Notify user immediately when admin resolves/rejects a request or sends a reply
      const storageKey = `Touzani_SeenSupportReplies_${cloudUser.uid}`;
      let seen: Record<string, string> = {};
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          seen = JSON.parse(raw) as Record<string, string>;
        }
      } catch {
        seen = {};
      }

      let updated = false;
      for (const req of requests) {
        const hasAdminAction = req.status !== 'pending' || Boolean(req.adminReply.trim());
        const signature = `${req.status}:${req.adminReply.trim()}`;
        if (hasAdminAction && seen[req.id] !== signature) {
          seen[req.id] = signature;
          updated = true;

          const title =
            req.status === 'resolved'
              ? 'تم قبول طلبك واسترجاع المهمة'
              : req.status === 'rejected'
                ? 'تم الرد على طلب الدعم'
                : 'رد جديد من إدارة Touzani';
          const body = req.adminReply.trim()
            ? req.adminReply.trim()
            : req.taskText
              ? `المهمة: ${req.taskText}`
              : 'اضغط لعرض التفاصيل في قسم طلبات الدعم.';

          showToast(
            `${title} — ${body}`,
            req.status === 'rejected' ? 'info' : 'success',
            {
              label: 'عرض',
              onAction: () => {
                setShowTrashSupportModal(true);
                dismissToast();
              },
            },
            7000,
          );
          playAlarmChime(alarmSoundRef.current);
          showDesktopNotification(title, body, `touzani-support-${req.id}`, false);
        }
      }

      if (updated) {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(seen));
        } catch {
          // Ignore storage errors.
        }
      }
    });
    return () => {
      unsubTrash();
      unsubRequests();
    };
  }, [cloudUser, dismissToast, showToast]);

  // Track unique session visits and PWA installs safely via atomic +1 counters
  useEffect(() => {
    try {
      if (!window.sessionStorage.getItem('touzani_visit_counted')) {
        window.sessionStorage.setItem('touzani_visit_counted', '1');
        void trackSiteCounter('visitsCount');
      }
    } catch {
      // Ignore storage errors.
    }

    const onAppInstalled = () => {
      try {
        if (!window.localStorage.getItem('touzani_install_counted')) {
          window.localStorage.setItem('touzani_install_counted', '1');
          void trackSiteCounter('installsCount');
        }
      } catch {
        void trackSiteCounter('installsCount');
      }
    };
    window.addEventListener('appinstalled', onAppInstalled);
    return () => window.removeEventListener('appinstalled', onAppInstalled);
  }, []);

  // Real-time Admin broadcast notifications to all connected users
  useEffect(() => {
    const unsubBroadcasts = subscribeToBroadcasts((messages) => {
      if (messages.length === 0) {
        initialBroadcastLoadedRef.current = true;
        return;
      }
      const newest = messages[0];
      try {
        const lastSeenId = window.localStorage.getItem('Touzani_LastBroadcastId_v1');
        if (!initialBroadcastLoadedRef.current) {
          initialBroadcastLoadedRef.current = true;
          if (!lastSeenId) {
            window.localStorage.setItem('Touzani_LastBroadcastId_v1', newest.id);
            return;
          }
        }
        if (lastSeenId !== newest.id) {
          window.localStorage.setItem('Touzani_LastBroadcastId_v1', newest.id);
          playAlarmChime(alarmSoundRef.current);
          showDesktopNotification(
            newest.title,
            newest.body,
            `touzani-broadcast-${newest.id}`,
            true,
          );
          showToast(
            `${newest.title} — ${newest.body}`,
            newest.type === 'alert' ? 'error' : newest.type === 'update' ? 'success' : 'info',
            undefined,
            7000,
          );
        }
      } catch {
        // Ignore storage errors.
      }
    }, 5);
    return () => unsubBroadcasts();
  }, [showToast]);

  // Show first-visit notification & background permission modal after 3 seconds
  useEffect(() => {
    if (getNotificationState() !== 'default') {
      return;
    }
    try {
      if (window.localStorage.getItem('Touzani_BgNotifPromptDismissed_v1') === '1') {
        return;
      }
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      if (getNotificationState() === 'default') {
        setShowBgNotifModal(true);
      }
    }, 3000);
    return () => window.clearTimeout(timer);
  }, []);

  // Hydrate workspace prefs & subscribe to cloud tasks once signed in
  useEffect(() => {
    if (!authReady || !cloudUser) {
      return;
    }

    const uid = cloudUser.uid;
    let cancelled = false;
    let firstSnapshot = true;

    void ensureUserWorkspace(uid, {
      scratchpad: scratchpadRef.current,
      theme: themeRef.current,
      alarmSound: alarmSoundRef.current,
    })
      .then((prefs) => {
        if (cancelled) {
          return;
        }
        lastHydratedScratchpadRef.current = prefs.scratchpad;
        setScratchpad(prefs.scratchpad);
        setTheme(prefs.theme);
        setAlarmSound(prefs.alarmSound);
        cloudPrefsReadyRef.current = true;
      })
      .catch(() => {
        if (!cancelled) {
          showToast('تعذّر تحميل إعدادات السحابة', 'error');
        }
      });

    const unsubscribe = subscribeToCloudTasks(uid, (cloudTasks) => {
      if (cancelled) {
        return;
      }
      const wasFirst = firstSnapshot;
      firstSnapshot = false;

      if (
        wasFirst &&
        cloudTasks.length === 0 &&
        tasksRef.current.length > 0 &&
        offeredLocalUploadRef.current !== uid
      ) {
        offeredLocalUploadRef.current = uid;
        const localSnapshot = [...tasksRef.current];
        showToast(
          `لديك ${localSnapshot.length} ${localSnapshot.length === 1 ? 'مهمة محلية' : 'مهام محلية'} — هل تريد رفعها للسحابة؟`,
          'info',
          {
            label: 'رفع للسحابة',
            onAction: () => {
              dismissToast();
              void uploadLocalTasksBatch(uid, localSnapshot)
                .then((count) => {
                  showToast(`تم رفع ${count} ${count === 1 ? 'مهمة' : 'مهام'} إلى السحابة`, 'success');
                })
                .catch(() => {
                  showToast('تعذّر رفع المهام إلى السحابة', 'error');
                });
            },
          },
          10000,
        );
        return;
      }

      setTasks(cloudTasks);
    });

    return () => {
      cancelled = true;
      cloudPrefsReadyRef.current = false;
      unsubscribe();
    };
  }, [authReady, cloudUser, dismissToast, showToast]);

  // Debounced scratchpad cloud save (>= 1200ms)
  useEffect(() => {
    if (!cloudPrefsReadyRef.current || !cloudUser) {
      return;
    }
    if (lastHydratedScratchpadRef.current === scratchpad) {
      lastHydratedScratchpadRef.current = null;
      return;
    }
    const uid = cloudUser.uid;
    const timer = window.setTimeout(() => {
      void saveCloudWorkspacePrefs(uid, { scratchpad }).catch(() => {
        showToast('تعذّر حفظ الملاحظات في السحابة', 'error');
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [scratchpad, cloudUser, showToast]);

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (cloudPrefsReadyRef.current && cloudUidRef.current) {
      void saveCloudWorkspacePrefs(cloudUidRef.current, { theme: next }).catch(() => {
        showToast('تعذّر حفظ المظهر في السحابة', 'error');
      });
    }
  };

  const handleChangeAlarmSound = (sound: AlarmSound) => {
    setAlarmSound(sound);
    if (cloudPrefsReadyRef.current && cloudUidRef.current) {
      void saveCloudWorkspacePrefs(cloudUidRef.current, { alarmSound: sound }).catch(() => {
        showToast('تعذّر حفظ نغمة المنبه في السحابة', 'error');
      });
    }
  };

  const handleSignInCloud = async () => {
    setCloudLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const label = result.user.displayName || result.user.email || 'حسابك';
      showToast(`تم تفعيل المزامنة السحابية (${label})`, 'success');
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast('تم إلغاء تسجيل الدخول', 'info');
      } else if (code === 'auth/popup-blocked') {
        showToast('المتصفح منع نافذة تسجيل الدخول — اسمح بالنوافذ المنبثقة ثم أعد المحاولة', 'error');
      } else {
        showToast('تعذّر تسجيل الدخول للمزامنة السحابية', 'error');
      }
    } finally {
      setCloudLoading(false);
    }
  };

  const handleSignOutCloud = async () => {
    setCloudLoading(true);
    try {
      await signOut(auth);
      showToast('تم تسجيل الخروج — مهامك تبقى محفوظة محلياً على هذا الجهاز', 'info');
    } catch {
      showToast('تعذّر تسجيل الخروج', 'error');
    } finally {
      setCloudLoading(false);
    }
  };

  // Keyboard shortcuts for desktop ergonomics
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }

      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping || paletteOpen) {
        return;
      }

      if (event.key.toLowerCase() === 'n') {
        event.preventDefault();
        quickAddRef.current?.focus();
      } else if (event.key === '1') {
        setViewMode('table');
      } else if (event.key === '2') {
        setViewMode('kanban');
      } else if (event.key === '3') {
        setViewMode('timeline');
      } else if (event.key === '4') {
        setViewMode('analytics');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen]);

  // Ensure Web Push subscription is registered locally with the VAPID public key when permission is granted
  useEffect(() => {
    if (notifState === 'granted' && notificationsEnabled) {
      void ensureWebPushSubscription();
    }
  }, [notifState, notificationsEnabled]);

  // Live clock & scheduled alarm checker (handles minimized/background throttled tabs cleanly)
  useEffect(() => {
    let lastCheck = getClockInfo(new Date());

    const checkAlarms = (currentDate: Date) => {
      const current = getClockInfo(currentDate);
      const { hhmm, dateKey } = current;
      const alertKey = `${dateKey} ${hhmm}`;
      const sameDay = lastCheck.dateKey === dateKey;
      const windowStart = sameDay ? lastCheck.hhmm : hhmm;
      lastCheck = current;

      const dueTasks = tasksRef.current.filter((task) => {
        if (task.done || !task.time) {
          return false;
        }
        if (task.date && task.date !== dateKey) {
          return false;
        }
        // Match exact minute OR catch up a task that fell inside a throttled background interval
        const inWindow =
          task.time === hhmm || (sameDay && task.time > windowStart && task.time <= hhmm);
        if (!inWindow) {
          return false;
        }
        return task.lastAlertedKey !== alertKey && task.lastAlertedKey !== `${dateKey} ${task.time}`;
      });

      if (dueTasks.length === 0) {
        return;
      }

      const dueIds = new Set(dueTasks.map((t) => t.id));
      setTasks((prev) =>
        prev.map((t) => (dueIds.has(t.id) ? { ...t, lastAlertedKey: alertKey } : t)),
      );
      if (cloudUidRef.current) {
        const uid = cloudUidRef.current;
        dueTasks.forEach((t) => {
          void updateCloudTask(uid, { ...t, lastAlertedKey: alertKey }).catch(() => {
            // Silently ignore background alarm sync failures.
          });
        });
      }

      setAlarmQueue((prev) => {
        const existing = new Set(prev);
        const next = [...prev];
        dueTasks.forEach((t) => {
          if (!existing.has(t.id)) {
            next.push(t.id);
          }
        });
        return next;
      });

      playAlarmChime(alarmSoundRef.current);
      dueTasks.forEach((t) => {
        showDesktopNotification(
          'Touzani — حان وقت المهمة',
          `${t.text} (${t.time})`,
          `touzani-task-${t.id}-${dateKey}`,
        );
      });
    };

    const tick = () => {
      const current = new Date();
      setNow(current);
      checkAlarms(current);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };

    checkAlarms(new Date());
    const id = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Smart daily summary notification (once per day) + missed tasks alert on startup
  const checkedMissedRef = useRef(false);
  useEffect(() => {
    if (checkedMissedRef.current) {
      return;
    }
    checkedMissedRef.current = true;
    const { hhmm, dateKey } = getClockInfo(new Date());
    const todayPending = tasksRef.current.filter(
      (task) => !task.done && (!task.date || task.date === dateKey),
    );
    const missed = todayPending.filter(
      (task) =>
        Boolean(task.time) &&
        task.time < hhmm &&
        task.lastAlertedKey !== `${dateKey} ${task.time}`,
    );
    const overdueDays = tasksRef.current.filter(
      (task) => !task.done && Boolean(task.date) && task.date < dateKey,
    );

    const openTimelineAction = {
      label: 'عرض',
      onAction: () => {
        setSmartView('scheduled' as SmartView);
        setSelectedCategory(null);
        setViewMode('timeline');
        dismissToast();
      },
    };

    if (missed.length > 0) {
      showToast(
        missed.length === 1
          ? `فات وقت مهمة أثناء إغلاق التطبيق: ${missed[0].text} (${missed[0].time})`
          : `فات وقت ${missed.length} مهام أثناء إغلاق التطبيق`,
        'info',
        openTimelineAction,
        7000,
      );
    }

    // Fire once-per-day smart digest notification when user has tasks today or overdue
    const digestKey = 'Touzani_DailyDigestDate_v1';
    let alreadySentToday = false;
    try {
      alreadySentToday = window.localStorage.getItem(digestKey) === dateKey;
    } catch {
      alreadySentToday = false;
    }

    if (!alreadySentToday && (todayPending.length > 0 || overdueDays.length > 0)) {
      const timer = window.setTimeout(() => {
        try {
          window.localStorage.setItem(digestKey, dateKey);
        } catch {
          // Ignore storage errors.
        }
        const parts: string[] = [];
        if (todayPending.length > 0) {
          parts.push(`لديك ${todayPending.length} ${todayPending.length === 1 ? 'مهمة' : 'مهام'} لليوم`);
        }
        if (overdueDays.length > 0) {
          parts.push(`${overdueDays.length} متأخرة من أيام سابقة`);
        }
        const summaryBody = `${parts.join(' و ')}.`;
        showDesktopNotification(
          'Touzani — ملخص مهام اليوم',
          summaryBody,
          `touzani-daily-${dateKey}`,
          false,
        );
        if (missed.length === 0) {
          showToast(`ملخص اليوم: ${summaryBody}`, 'info', openTimelineAction, 6500);
        }
      }, 2500);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [dismissToast, showToast]);

  // Pomodoro timer countdown
  useEffect(() => {
    if (!pomodoroRunning) {
      return;
    }

    const timerId = window.setInterval(() => {
      setPomodoroSecondsLeft((prev) => {
        if (prev <= 1) {
          setPomodoroRunning(false);
          playFocusCompleteChime();

          if (pomodoroMode === 'focus') {
            const addedMinutes = POMODORO_PRESETS.focus.minutes;
            const today = getDateKey();
            setFocusStats((curr) =>
              curr.dateKey === today
                ? {
                    dateKey: today,
                    sessions: curr.sessions + 1,
                    totalMinutes: curr.totalMinutes + addedMinutes,
                  }
                : { dateKey: today, sessions: 1, totalMinutes: addedMinutes },
            );
            showDesktopNotification(
              'Touzani — انتهت جلسة التركيز',
              `أحسنت! أكملت ${addedMinutes} دقيقة من التركيز.`,
            );
            showToast(`أحسنت! اكتملت جلسة التركيز (${addedMinutes} دقيقة)`, 'success');
            setPomodoroMode('short_break');
            return POMODORO_PRESETS.short_break.minutes * 60;
          }

          showDesktopNotification('Touzani — انتهت الاستراحة', 'حان وقت العودة إلى التركيز.');
          showToast('انتهت الاستراحة — جاهز لجلسة تركيز جديدة؟', 'info');
          setPomodoroMode('focus');
          return POMODORO_PRESETS.focus.minutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [pomodoroRunning, pomodoroMode, showToast]);

  const activeAlarmTask = useMemo(() => {
    if (alarmQueue.length === 0) {
      return null;
    }
    return tasks.find((t) => t.id === alarmQueue[0]) ?? null;
  }, [alarmQueue, tasks]);

  // Repeat alarm chime up to 2 extra times while modal stays open
  const activeAlarmId = activeAlarmTask?.id ?? null;
  useEffect(() => {
    if (!activeAlarmId) {
      return;
    }
    let repeats = 0;
    const repeatTimer = window.setInterval(() => {
      repeats += 1;
      if (repeats > 2) {
        window.clearInterval(repeatTimer);
        return;
      }
      playAlarmChime(alarmSoundRef.current);
    }, 8000);
    return () => window.clearInterval(repeatTimer);
  }, [activeAlarmId]);

  const clock = useMemo(() => getClockInfo(now), [now]);

  const smartCounts = useMemo<Record<SmartView, number>>(() => {
    const today = clock.dateKey;
    return {
      today: tasks.filter((t) => !t.done && (!t.date || t.date <= today)).length,
      scheduled: tasks.filter((t) => !t.done && (Boolean(t.time) || Boolean(t.date))).length,
      starred: tasks.filter((t) => !t.done && t.starred).length,
      completed: tasks.filter((t) => t.done).length,
      all: tasks.length,
    };
  }, [tasks, clock.dateKey]);

  const categoryCounts = useMemo<Record<TaskCategory, number>>(() => {
    const counts: Record<TaskCategory, number> = {
      work: 0,
      personal: 0,
      study: 0,
      health: 0,
      finance: 0,
    };
    tasks.forEach((t) => {
      if (!t.done) {
        counts[t.category] += 1;
      }
    });
    return counts;
  }, [tasks]);

  const doneCount = smartCounts.completed;
  const activeTasks = useMemo(() => tasks.filter((t) => !t.done), [tasks]);

  const filteredTasks = useMemo(() => {
    const today = clock.dateKey;
    const q = searchQuery.trim().toLowerCase();

    const matches = tasks.filter((task) => {
      if (selectedCategory) {
        if (task.category !== selectedCategory) {
          return false;
        }
      } else if (smartView === 'today') {
        if (task.done || (task.date && task.date > today)) {
          return false;
        }
      } else if (smartView === 'scheduled') {
        if (task.done || (!task.time && !task.date)) {
          return false;
        }
      } else if (smartView === 'starred') {
        if (task.done || !task.starred) {
          return false;
        }
      } else if (smartView === 'completed') {
        if (!task.done) {
          return false;
        }
      }

      if (q) {
        const hay = `${task.text} ${task.notes} ${task.time}`.toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }

      return true;
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'priority') {
        const diff = PRIORITY_META[b.priority].rank - PRIORITY_META[a.priority].rank;
        if (diff !== 0) {
          return diff;
        }
      } else if (sortBy === 'time') {
        const aTime = a.time || '99:99';
        const bTime = b.time || '99:99';
        if (aTime !== bTime) {
          return aTime.localeCompare(bTime);
        }
      }
      return b.createdAt - a.createdAt;
    });
  }, [tasks, smartView, selectedCategory, searchQuery, sortBy, clock.dateKey]);

  const selectedTask = useMemo(
    () => (selectedTaskId ? tasks.find((t) => t.id === selectedTaskId) ?? null : null),
    [selectedTaskId, tasks],
  );

  // Handlers
  const handleAddTask = (payload: {
    text: string;
    time: string;
    date: string;
    priority: TaskPriority;
    category: TaskCategory;
    starred: boolean;
  }) => {
    const newTask = createTask(payload);
    setTasks((prev) => [newTask, ...prev]);
    if (cloudUidRef.current) {
      void createCloudTask(cloudUidRef.current, newTask).catch(() => {
        showToast('تم الحفظ محلياً — تعذّرت المزامنة مع السحابة', 'error');
      });
    }
    if (smartView === 'completed') {
      setSmartView('today');
    }
    showToast(
      newTask.time ? `تمت الإضافة مع تنبيه الساعة ${newTask.time}` : 'تمت إضافة المهمة بنجاح',
      'success',
    );
  };

  const handleQuickAddFromPalette = (text: string) => {
    handleAddTask({
      text,
      time: '',
      date: getDateKey(),
      priority: 'low',
      category: selectedCategory ?? 'personal',
      starred: smartView === 'starred',
    });
  };

  const handleSelectTask = (id: string) => {
    setSelectedTaskId(id);
    setDockTab('inspector');
    setDockOpen(true);
  };

  const handleUpdateTask = (id: string, patch: Partial<Task>) => {
    const existing = tasksRef.current.find((t) => t.id === id);
    const updated = existing ? { ...existing, ...patch } : null;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) {
          return t;
        }
        return { ...t, ...patch };
      }),
    );
    if (updated) {
      const isTextEdit = 'text' in patch || 'notes' in patch;
      syncTaskUpdate(updated, isTextEdit ? 600 : 0);
    }
  };

  const handleToggleDone = (id: string) => {
    const existing = tasksRef.current.find((t) => t.id === id);
    const updated = existing
      ? {
          ...existing,
          done: !existing.done,
          status: (!existing.done ? 'done' : 'todo') as TaskStatus,
        }
      : null;
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) {
          return t;
        }
        const nextDone = !t.done;
        return {
          ...t,
          done: nextDone,
          status: nextDone ? 'done' : 'todo',
        };
      }),
    );
    if (updated) {
      syncTaskUpdate(updated, 0);
    }
    setAlarmQueue((prev) => prev.filter((item) => item !== id));
  };

  const handleChangeStatus = (id: string, status: TaskStatus) => {
    const existing = tasksRef.current.find((t) => t.id === id);
    const updated = existing ? { ...existing, status, done: status === 'done' } : null;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status, done: status === 'done' } : t,
      ),
    );
    if (updated) {
      syncTaskUpdate(updated, 0);
    }
    if (status === 'done') {
      setAlarmQueue((prev) => prev.filter((item) => item !== id));
    }
  };

  const handleToggleStar = (id: string) => {
    const existing = tasksRef.current.find((t) => t.id === id);
    const updated = existing ? { ...existing, starred: !existing.starred } : null;
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, starred: !t.starred } : t)),
    );
    if (updated) {
      syncTaskUpdate(updated, 0);
    }
  };

  const handleAddSubtask = (taskId: string, text: string) => {
    const newSub = { id: generateId(), text, done: false };
    const existing = tasksRef.current.find((t) => t.id === taskId);
    const updated = existing ? { ...existing, subtasks: [...existing.subtasks, newSub] } : null;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: [...t.subtasks, newSub],
            }
          : t,
      ),
    );
    if (updated) {
      syncTaskUpdate(updated, 0);
    }
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    const existing = tasksRef.current.find((t) => t.id === taskId);
    const updated = existing
      ? {
          ...existing,
          subtasks: existing.subtasks.map((s) =>
            s.id === subtaskId ? { ...s, done: !s.done } : s,
          ),
        }
      : null;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, done: !s.done } : s,
              ),
            }
          : t,
      ),
    );
    if (updated) {
      syncTaskUpdate(updated, 0);
    }
  };

  const handleDeleteSubtask = (taskId: string, subtaskId: string) => {
    const existing = tasksRef.current.find((t) => t.id === taskId);
    const updated = existing
      ? { ...existing, subtasks: existing.subtasks.filter((s) => s.id !== subtaskId) }
      : null;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
          : t,
      ),
    );
    if (updated) {
      syncTaskUpdate(updated, 0);
    }
  };

  const handleDuplicateTask = (id: string) => {
    const source = tasks.find((t) => t.id === id);
    if (!source) {
      return;
    }
    const copy: Task = {
      ...source,
      id: generateId(),
      text: `${source.text} (نسخة)`,
      done: false,
      status: 'todo',
      lastAlertedKey: undefined,
      subtasks: source.subtasks.map((s) => ({ ...s, id: generateId(), done: false })),
      createdAt: Date.now(),
    };
    setTasks((prev) => [copy, ...prev]);
    if (cloudUidRef.current) {
      void createCloudTask(cloudUidRef.current, copy).catch(() => {
        showToast('تعذّرت مزامنة النسخة مع السحابة', 'error');
      });
    }
    setSelectedTaskId(copy.id);
    showToast('تم نسخ المهمة بنجاح', 'success');
  };

  const mergedTrashItems = useMemo(() => {
    const byTaskId = new Map<string, TrashBinItem>();
    for (const item of cloudTrash) {
      if (!item.restored) {
        byTaskId.set(item.taskId || item.id, item);
      }
    }
    for (const item of localTrash) {
      const key = item.taskId || item.id;
      if (!byTaskId.has(key) && !item.restored) {
        byTaskId.set(key, item);
      }
    }
    return Array.from(byTaskId.values()).sort((a, b) => b.deletedAt - a.deletedAt);
  }, [cloudTrash, localTrash]);

  const handleDeleteTask = (id: string) => {
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) {
      return;
    }
    const removed = tasks[index];
    const pendingTimer = taskSyncTimersRef.current.get(id);
    if (pendingTimer !== undefined) {
      window.clearTimeout(pendingTimer);
      taskSyncTimersRef.current.delete(id);
    }
    setTasks((prev) => prev.filter((t) => t.id !== id));

    // Archive deleted task into 30-day Trash Bin (local + cloud when signed in)
    const archivedLocal = addLocalTrashItem(removed);
    setLocalTrash((prev) => [archivedLocal, ...prev.filter((i) => i.id !== archivedLocal.id)]);

    if (cloudUidRef.current) {
      void deleteCloudTask(cloudUidRef.current, id).catch(() => {
        showToast('تعذّر حذف المهمة من السحابة', 'error');
      });
      if (cloudUser) {
        void archiveDeletedTaskToCloud(
          {
            uid: cloudUser.uid,
            email: cloudUser.email,
            displayName: cloudUser.displayName,
          },
          removed,
        );
      }
    }
    setAlarmQueue((prev) => prev.filter((item) => item !== id));
    if (selectedTaskId === id) {
      setSelectedTaskId(null);
    }
    if (focusTaskId === id) {
      setFocusTaskId(null);
    }

    showToast(
      'تم نقل المهمة إلى سلة المحذوفات (30 يوماً)',
      'info',
      {
        label: 'تراجع',
        onAction: () => {
          setTasks((prev) => {
            if (prev.some((t) => t.id === removed.id)) {
              return prev;
            }
            const copy = [...prev];
            copy.splice(Math.min(index, copy.length), 0, removed);
            return copy;
          });
          removeLocalTrashItem(archivedLocal.id);
          setLocalTrash((prev) => prev.filter((i) => i.id !== archivedLocal.id));
          if (cloudUidRef.current) {
            void createCloudTask(cloudUidRef.current, removed).catch(() => {
              showToast('تعذّرت استعادة المهمة في السحابة', 'error');
            });
          }
          dismissToast();
        },
      },
      6000,
    );
  };

  const handleRestoreFromTrash = (item: TrashBinItem) => {
    const restoredTask: Task = {
      id: item.taskId || generateId(),
      text: item.text,
      time: item.time || '',
      date: item.date || getDateKey(new Date()),
      done: item.status === 'done',
      status: item.status,
      priority: item.priority,
      category: item.category,
      starred: Boolean(item.starred),
      notes: item.notes || '',
      subtasks: Array.isArray(item.subtasks) ? item.subtasks : [],
      createdAt: Date.now(),
    };
    setTasks((prev) => {
      if (prev.some((t) => t.id === restoredTask.id)) {
        return prev;
      }
      return [restoredTask, ...prev];
    });
    removeLocalTrashItem(item.id);
    setLocalTrash((prev) => prev.filter((i) => i.id !== item.id && i.taskId !== item.taskId));
    if (cloudUser && item.ownerId === cloudUser.uid && !item.id.startsWith('local-')) {
      void restoreTrashItem(item).catch(() => {
        void createCloudTask(cloudUser.uid, restoredTask).catch(() => {
          showToast('تعذّرت استعادة المهمة في السحابة', 'error');
        });
      });
    } else if (cloudUidRef.current) {
      void createCloudTask(cloudUidRef.current, restoredTask).catch(() => {
        showToast('تعذّرت استعادة المهمة في السحابة', 'error');
      });
    }
    showToast('تم استرجاع المهمة بنجاح', 'success');
  };

  const handleSendSupportRequest = async (message: string, trashItem?: TrashBinItem) => {
    if (!cloudUser) {
      showToast('سجّل الدخول بـ Google أولاً لإرسال طلب الدعم', 'info');
      return;
    }
    try {
      await submitSupportRequest(
        {
          uid: cloudUser.uid,
          email: cloudUser.email,
          displayName: cloudUser.displayName,
        },
        {
          message,
          trashItemId: trashItem && !trashItem.id.startsWith('local-') ? trashItem.id : undefined,
          taskText: trashItem?.text,
        },
      );
      showToast('تم إرسال طلب الدعم إلى الإدارة بنجاح', 'success');
    } catch {
      showToast('تعذّر إرسال طلب الدعم، حاول مرة أخرى', 'error');
    }
  };

  const handleFocusTask = (id: string) => {
    setFocusTaskId(id);
    setPomodoroMode('focus');
    setPomodoroSecondsLeft(POMODORO_PRESETS.focus.minutes * 60);
    setPomodoroRunning(true);
    setDockTab('focus');
    setDockOpen(true);
    showToast('بدأ مؤقت التركيز على المهمة المحددة', 'info');
  };

  const handleChangePomodoroMode = (mode: PomodoroMode) => {
    setPomodoroRunning(false);
    setPomodoroMode(mode);
    setPomodoroSecondsLeft(POMODORO_PRESETS[mode].minutes * 60);
  };

  const handleResetPomodoro = () => {
    setPomodoroRunning(false);
    setPomodoroSecondsLeft(POMODORO_PRESETS[pomodoroMode].minutes * 60);
  };

  const handleDismissAlarm = useCallback(() => {
    setAlarmQueue((prev) => prev.slice(1));
  }, []);

  const handleMarkAlarmDone = useCallback(
    (taskId: string) => {
      const existing = tasksRef.current.find((t) => t.id === taskId);
      const updated = existing
        ? { ...existing, done: true, status: 'done' as TaskStatus }
        : null;
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, done: true, status: 'done' } : t)),
      );
      if (updated) {
        syncTaskUpdate(updated, 0);
      }
      setAlarmQueue((prev) => prev.filter((id) => id !== taskId));
      showToast('تم إنجاز المهمة بنجاح', 'success');
    },
    [showToast, syncTaskUpdate],
  );

  const handleSnoozeAlarm = useCallback(
    (taskId: string) => {
      const next = getSnoozedTime(5);
      const existing = tasksRef.current.find((t) => t.id === taskId);
      const updated = existing
        ? { ...existing, time: next.time, date: next.date, lastAlertedKey: undefined }
        : null;
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, time: next.time, date: next.date, lastAlertedKey: undefined }
            : t,
        ),
      );
      if (updated) {
        syncTaskUpdate(updated, 0);
      }
      setAlarmQueue((prev) => prev.filter((id) => id !== taskId));
      showToast(`تم تأجيل التنبيه إلى الساعة ${next.time}`, 'info');
    },
    [showToast, syncTaskUpdate],
  );

  const handleToggleNotifications = async (next: boolean) => {
    if (!next) {
      setNotificationsEnabled(false);
      saveNotificationsEnabled(false);
      showToast('تم إيقاف الإشعارات', 'info');
      return;
    }

    const current = getNotificationState();
    setNotifState(current);

    if (current === 'unsupported') {
      showToast('المتصفح الحالي لا يدعم إشعارات سطح المكتب — سيعمل الصوت الداخلي', 'info');
      return;
    }

    if (current === 'denied') {
      showToast('الإشعارات محظورة من إعدادات المتصفح — اسمح بها من أيقونة القفل بجانب الرابط', 'error', undefined, 5500);
      return;
    }

    if (current === 'granted') {
      setNotificationsEnabled(true);
      saveNotificationsEnabled(true);
      void ensureWebPushSubscription();
      showToast('تم تشغيل الإشعارات بنجاح', 'success');
      return;
    }

    const permission = await requestDesktopNotificationPermission();
    setNotifState(permission);
    if (permission === 'granted') {
      setNotificationsEnabled(true);
      saveNotificationsEnabled(true);
      void ensureWebPushSubscription();
      playAlarmChime(alarmSound);
      showDesktopNotification(
        'Touzani',
        'تم تفعيل الإشعارات بنجاح لتنبيهات المهام والتحديثات.',
        'touzani-enabled',
        true,
      );
      showToast('تم تفعيل الإشعارات بنجاح', 'success');
    } else {
      setNotificationsEnabled(false);
      saveNotificationsEnabled(false);
      showToast('لم يتم منح إذن الإشعارات من المتصفح', 'info');
    }
  };

  const handleNotificationClick = async () => {
    if (notificationsEnabled && notifState === 'granted') {
      playAlarmChime(alarmSound);
      showDesktopNotification('Touzani', 'الإشعارات مفعّلة وتعمل بنجاح.', 'touzani-test', true);
      showToast('تم إرسال إشعار تجريبي', 'success');
      return;
    }
    await handleToggleNotifications(true);
  };

  const handleCheckUpdatesManual = async () => {
    const result = await checkForUpdates(true);
    if (result === 'update') {
      showToast('يوجد تحديث جديد جاهز — اضغط «تحديث الآن»', 'success');
    } else if (result === 'latest') {
      showToast('أنت تستخدم أحدث نسخة من التطبيق', 'info');
    } else {
      showToast('فحص التحديثات يعمل على النسخة المنشورة من الموقع', 'info');
    }
  };

  const handleExport = () => {
    if (tasks.length === 0 && !scratchpad.trim()) {
      showToast('لا توجد بيانات لحفظها بعد', 'info');
      return;
    }
    const filename = exportBackupToFile(tasks, scratchpad);
    showToast(`تم حفظ النسخة الاحتياطية: ${filename}`, 'success');
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const backup = parseBackupJson(parsed);

      if (!backup) {
        showToast('تنسيق الملف غير صالح. اختر ملف JSON صحيح.', 'error');
        return;
      }

      if (backup.tasks.length === 0 && !backup.scratchpad) {
        showToast('ملف النسخة الاحتياطية فارغ', 'info');
        return;
      }

      const prevTasks = tasks;
      const prevPad = scratchpad;

      if (backup.tasks.length > 0) {
        const existingIds = new Set(tasksRef.current.map((t) => t.id));
        setTasks((prev) => {
          const merged = new Map<string, Task>();
          prev.forEach((t) => merged.set(t.id, t));
          backup.tasks.forEach((t) => merged.set(t.id, t));
          return Array.from(merged.values()).sort((a, b) => b.createdAt - a.createdAt);
        });
        if (cloudUidRef.current) {
          void uploadLocalTasksBatch(cloudUidRef.current, backup.tasks, existingIds).catch(() => {
            showToast('تم الاسترجاع محلياً — تعذّر رفع المهام إلى السحابة', 'error');
          });
        }
      }

      if (typeof backup.scratchpad === 'string' && backup.scratchpad.length > 0) {
        setScratchpad(backup.scratchpad);
      }

      showToast(
        `تم استرجاع ${backup.tasks.length} ${backup.tasks.length === 1 ? 'مهمة' : 'مهام'} بنجاح`,
        'success',
        {
          label: 'تراجع',
          onAction: () => {
            setTasks(prevTasks);
            setScratchpad(prevPad);
            dismissToast();
          },
        },
        6000,
      );
    } catch {
      showToast('تعذّر قراءة ملف النسخة الاحتياطية', 'error');
    }
  };

  const handleInstallDesktop = async () => {
    const installed = await install();
    if (installed) {
      showToast('تم التثبيت بنجاح! 🎉', 'success');
    }
  };

  const handleInstallClick = () => {
    if (isInstalled) {
      setShowInstallModal(true);
      return;
    }
    if (platform === 'ios') {
      setShowInstallModal(true);
      return;
    }
    if (canInstall) {
      void handleInstallDesktop();
    } else {
      setShowInstallModal(true);
    }
  };

  const handleAllowBgNotifications = async () => {
    setShowBgNotifModal(false);
    setNotifBannerDismissed(true);
    try {
      window.localStorage.setItem('Touzani_BgNotifPromptDismissed_v1', '1');
      window.localStorage.setItem('Touzani_NotifBannerDismissed_v1', '1');
    } catch {
      // Ignore safely.
    }
    await handleToggleNotifications(true);
  };

  const handleDismissBgNotifications = () => {
    setShowBgNotifModal(false);
    try {
      window.localStorage.setItem('Touzani_BgNotifPromptDismissed_v1', '1');
    } catch {
      // Ignore safely.
    }
  };

  const activeUserProfile = cloudUser
    ? {
        displayName: cloudUser.displayName || cloudUser.email || 'مستخدم Google',
        photoURL: cloudUser.photoURL ?? null,
        email: cloudUser.email ?? null,
      }
    : savedUserProfile;

  const activeTitle =
    viewMode === 'install'
      ? 'تثبيت التطبيق'
      : viewMode === 'analytics'
        ? 'التحليلات'
        : selectedCategory
          ? CATEGORY_META[selectedCategory].label
          : SMART_VIEW_META[smartView].label;
  const activeSubtitle =
    viewMode === 'install'
      ? 'ثبّت Touzani على هاتفك أو حاسوبك ليعمل كتطبيق مستقل'
      : viewMode === 'analytics'
        ? selectedCategory
          ? `معدلات إنجاز واتجاهات إنتاجية تصنيف ${CATEGORY_META[selectedCategory].label}`
          : 'معدلات الإنجاز الأسبوعية واتجاهات الإنتاجية'
        : selectedCategory
          ? `جميع مهام تصنيف ${CATEGORY_META[selectedCategory].label}`
          : SMART_VIEW_META[smartView].description;

  const NotifIcon =
    notifState === 'granted' ? BellRing : notifState === 'denied' ? BellOff : Bell;

  if (isAdminRoute) {
    return (
      <>
        <AdminPage
          user={cloudUser}
          authReady={authReady}
          siteConfig={siteConfig}
          onUpdateLocalSiteConfig={setSiteConfig}
          onSignIn={() => void handleSignInCloud()}
          onSignOut={() => void handleSignOutCloud()}
          onBackToApp={() => navigateTo('/')}
          onToast={(text, tone) => showToast(text, tone)}
        />
        <ToastBanner toast={toast} onClose={dismissToast} />
      </>
    );
  }

  if (!primarySiteStatus.enabled && !isAdminEmail(cloudUser?.email)) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#05080f] p-6 text-right text-slate-100">
        <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-[#0b111d] p-7 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
            <Clock className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-white">{siteConfig.siteTitle || 'Touzani'}</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            {primarySiteStatus.maintenanceMessage ||
              'الموقع متوقف مؤقتاً للصيانة والتحديث، يرجى المحاولة لاحقاً.'}
          </p>
          <p className="mt-5 font-mono text-xs text-slate-500" dir="ltr">
            Support: {SUPPORT_PHONE}
          </p>
        </div>
        <ToastBanner toast={toast} onClose={dismissToast} />
      </div>
    );
  }

  return (
    <div className="print-expand flex h-[100dvh] overflow-hidden bg-[#f4f6f8] text-slate-900 dark:bg-[#0b1120] dark:text-slate-100 lg:h-screen">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Right Sidebar (RTL start) */}
      <Sidebar
        isOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        smartView={smartView}
        selectedCategory={selectedCategory}
        onSelectSmartView={(view) => {
          setSmartView(view);
          if (viewMode === 'install') setViewMode('table');
        }}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          if (viewMode === 'install') setViewMode('table');
        }}
        smartCounts={smartCounts}
        categoryCounts={categoryCounts}
        clockTime={clock.timeFull}
        clockDateLabel={clock.dateLabel}
        totalCount={tasks.length}
        doneCount={doneCount}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onExport={handleExport}
        onTriggerImport={() => fileInputRef.current?.click()}
        onPrint={() => window.print()}
        cloudUserName={
          cloudUser ? cloudUser.displayName || cloudUser.email || 'متصل بالسحابة' : null
        }
        cloudLoading={cloudLoading}
        onSignInCloud={handleSignInCloud}
        onSignOutCloud={handleSignOutCloud}
        isInstalled={isInstalled}
        onOpenInstallPage={() => setViewMode('install')}
        onCopySupport={() => {
          if (navigator.clipboard?.writeText) {
            void navigator.clipboard.writeText(SUPPORT_PHONE).then(
              () => showToast(`تم نسخ رقم الدعم: ${SUPPORT_PHONE}`, 'success'),
              () => showToast(`رقم الدعم والاستفسار: ${SUPPORT_PHONE}`, 'info'),
            );
          } else {
            showToast(`رقم الدعم والاستفسار: ${SUPPORT_PHONE}`, 'info');
          }
        }}
      />

      {/* Center Desktop Workspace */}
      <div className="print-expand flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="no-print flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="فتح القائمة"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {siteConfig.logoUrl && (
                  <img
                    src={siteConfig.logoUrl}
                    alt={siteConfig.siteTitle}
                    className="h-7 w-7 shrink-0 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                  />
                )}
                <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Touzani · {activeTitle}
                </h1>
              </div>
              <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
                {activeSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Smart Always-Visible Download/Install Button */}
            <button
              type="button"
              onClick={handleInstallClick}
              title={
                isInstalled
                  ? 'التطبيق مثبت بالفعل ويعمل كتطبيق مستقل'
                  : 'تحميل التطبيق وتثبيته على جهازك'
              }
              style={
                isInstalled
                  ? undefined
                  : {
                      background: `linear-gradient(to left, ${siteConfig.secondaryColor}, ${siteConfig.primaryColor})`,
                    }
              }
              className={
                isInstalled
                  ? 'inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-sm transition-colors hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25 whitespace-nowrap'
                  : 'group inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 sm:px-4 py-1.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 ring-1 ring-white/25 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 whitespace-nowrap'
              }
            >
              {isInstalled ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span className="sm:hidden">مثبت</span>
                  <span className="hidden sm:inline">التطبيق مثبت</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-y-0.5" />
                  <span className="sm:hidden">تحميل</span>
                  <span className="hidden sm:inline">تحميل التطبيق</span>
                </>
              )}
            </button>

            {/* Google Auth Sign-In / User Profile & Sign-Out */}
            {activeUserProfile ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-1.5 py-1 dark:border-slate-700 dark:bg-slate-800">
                {activeUserProfile.photoURL && !avatarBroken ? (
                  <img
                    src={activeUserProfile.photoURL}
                    alt={activeUserProfile.displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarBroken(true)}
                    className="h-6.5 w-6.5 shrink-0 rounded-full object-cover ring-1 ring-emerald-500/30"
                  />
                ) : (
                  <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
                    {activeUserProfile.displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[110px] truncate text-xs font-semibold text-slate-800 dark:text-slate-100 xl:inline">
                  {activeUserProfile.displayName}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOutCloud()}
                  disabled={cloudLoading}
                  title="تسجيل الخروج"
                  aria-label="تسجيل الخروج"
                  className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-red-500/15 dark:hover:text-red-400 whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden md:inline">تسجيل الخروج</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignInCloud()}
                disabled={cloudLoading}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                <span className="hidden lg:inline">
                  {cloudLoading ? 'جارٍ الدخول...' : 'تسجيل الدخول بـ Google'}
                </span>
                <span className="lg:hidden">{cloudLoading ? '...' : 'Google'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNotificationClick}
              title={
                notificationsEnabled && notifState === 'granted'
                  ? 'الإشعارات مفعّلة (اضغط لتجربة التنبيه)'
                  : 'تفعيل الإشعارات'
              }
              aria-label="إشعارات سطح المكتب"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                notificationsEnabled && notifState === 'granted'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <NotifIcon className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span className="hidden md:inline">
                {notificationsEnabled && notifState === 'granted'
                  ? 'الإشعارات مفعّلة'
                  : 'تفعيل الإشعارات'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="الإعدادات"
              aria-label="الإعدادات"
              className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Settings className="h-4 w-4 shrink-0" strokeWidth={2} />
              {hasPendingUpdate && (
                <span className="absolute -top-1 -left-1 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setDockOpen((open) => !open)}
              title={dockOpen ? 'إخفاء اللوحة الجانبية' : 'إظهار مؤقت التركيز والملاحظات'}
              aria-label="اللوحة الجانبية"
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                dockOpen
                  ? 'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <PanelLeft className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span className="hidden md:inline">
                {pomodoroRunning ? 'تركيز نشط' : 'الأدوات'}
              </span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="print-expand flex-1 overflow-y-auto px-4 pt-4 pb-20 sm:px-6 sm:py-5 lg:pb-6">
          {/* Print Header */}
          <div className="print-only-header mb-6 hidden items-end justify-between border-b border-slate-300 pb-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900" dir="ltr">
                Touzani Desktop
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {activeTitle} · {clock.dateLabel}
              </p>
            </div>
            <div className="text-left text-sm text-slate-700 tabular-nums">
              <div>
                المعروضة: {filteredTasks.length} · المكتملة: {doneCount}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                للدعم والاستفسار:{' '}
                <span className="font-mono" dir="ltr">
                  {SUPPORT_PHONE}
                </span>
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-[1080px] space-y-4">
            {/* Live Admin-Published Remote Banner */}
            {siteConfig.bannerUrl && viewMode !== 'install' && (
              <div className="no-print relative overflow-hidden rounded-2xl border border-slate-200 shadow-sm dark:border-slate-800">
                <img
                  src={siteConfig.bannerUrl}
                  alt={siteConfig.siteTitle}
                  className="h-32 w-full object-cover sm:h-40"
                />
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent p-4 text-white">
                  <p className="text-base font-bold">{siteConfig.siteTitle}</p>
                  {siteConfig.siteDescription && (
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-200">
                      {siteConfig.siteDescription}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Admin-Published Remote Update Banner */}
            {remoteUpdateBanner && (
              <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-300 bg-indigo-50 px-4 py-3 shadow-sm dark:border-indigo-500/40 dark:bg-indigo-500/15">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                    <RefreshCw className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                      يوجد تحديث جديد ({remoteUpdateBanner.version})، هل تريد التحديث؟
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {remoteUpdateBanner.notes}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        window.localStorage.setItem(
                          'Touzani_SeenRemoteVersion_v1',
                          remoteUpdateBanner.version,
                        );
                      } catch {
                        // Ignore.
                      }
                      setRemoteUpdateBanner(null);
                      void applyUpdate();
                    }}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
                  >
                    تحديث الآن
                  </button>
                  <button
                    type="button"
                    onClick={() => setRemoteUpdateBanner(null)}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap"
                  >
                    لاحقاً
                  </button>
                </div>
              </div>
            )}

            {/* Automatic Update Banner */}
            {updateAvailable && (
              <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 shadow-sm dark:border-emerald-500/40 dark:bg-emerald-500/15">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <RefreshCw className="h-4.5 w-4.5" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                      يوجد تحديث جديد، هل تريد التحديث؟
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      اضغط على «تحديث الآن» لتحميل أحدث نسخة من Touzani تلقائياً.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void applyUpdate()}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
                  >
                    تحديث الآن
                  </button>
                  <button
                    type="button"
                    onClick={dismissUpdate}
                    className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap"
                  >
                    لاحقاً
                  </button>
                </div>
              </div>
            )}

            {/* Inline Notification Permission Prompt (Browser / PWA) */}
            {notifState === 'default' && !notifBannerDismissed && (
                <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 dark:bg-slate-900 dark:text-emerald-400">
                      <Bell className="h-4.5 w-4.5" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                        تفعيل إشعارات المهام
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        اسمح للتطبيق بإرسال تنبيه عند حلول وقت كل مهمة (يعمل طالما التطبيق مفتوح أو مصغّر في شريط المهام).
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleNotificationClick}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
                    >
                      تفعيل الآن
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifBannerDismissed(true);
                        try {
                          window.localStorage.setItem('Touzani_NotifBannerDismissed_v1', '1');
                        } catch {
                          // Ignore safely.
                        }
                      }}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap"
                    >
                      لاحقاً
                    </button>
                  </div>
                </div>
              )}

            {/* Prominent One-Click PWA Install Card (hidden once installed or on install page) */}
            {!isInstalled && viewMode !== 'install' && (
              <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-gradient-to-l from-blue-50 via-indigo-50 to-violet-50 px-4 py-3.5 shadow-sm dark:border-indigo-500/30 dark:from-blue-500/10 dark:via-indigo-500/10 dark:to-violet-500/10">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25">
                    <Smartphone className="h-5 w-5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-slate-900 dark:text-slate-100">
                      استخدم Touzani كتطبيق مستقل على جهازك
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      يعمل بضغطة واحدة على Android و Windows و Mac و iPhone — كتطبيق مستقل وحتى بدون إنترنت.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="group inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 via-indigo-600 to-violet-600 px-5 py-2 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/40 active:translate-y-0 whitespace-nowrap"
                  >
                    <Download className="h-4 w-4 shrink-0 motion-safe:animate-bounce" />
                    تحميل التطبيق
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('install')}
                    className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-indigo-200 bg-white/90 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-white dark:border-indigo-500/30 dark:bg-slate-900/70 dark:text-indigo-300 dark:hover:bg-slate-900 whitespace-nowrap"
                  >
                    طريقة التثبيت
                  </button>
                </div>
              </div>
            )}

            {/* Smart Quick Add Bar & View Switcher (hidden on install guide page) */}
            {viewMode !== 'install' && (
              <>
                <QuickAddBar
                  ref={quickAddRef}
                  defaultCategory={selectedCategory}
                  defaultStarred={smartView === 'starred'}
                  onAdd={handleAddTask}
                  onEmptySubmit={() => {
                    showToast('اكتب نص المهمة أولاً', 'error');
                    quickAddRef.current?.focus();
                  }}
                />

                {/* View Switcher + Filter Controls */}
                <div className="no-print flex flex-wrap items-center justify-between gap-3">
                  <div
                    className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-200/75 p-1 dark:bg-slate-800/80"
                    role="tablist"
                    aria-label="طريقة العرض"
                  >
                    {(
                      [
                        { id: 'table', label: 'جدول', icon: Table2 },
                        { id: 'kanban', label: 'لوحة كانبان', icon: Columns3 },
                        { id: 'timeline', label: 'الجدول الزمني', icon: Clock },
                        { id: 'analytics', label: 'التحليلات', icon: BarChart3 },
                      ] as const
                    ).map((mode) => {
                      const Icon = mode.icon;
                      const active = viewMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setViewMode(mode.id)}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>

                  {viewMode !== 'analytics' && (
                    <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:flex-none">
                      <div className="relative flex-1 sm:w-52 sm:flex-none">
                        <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="تصفية سريعة..."
                          aria-label="تصفية المهام"
                          className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white pr-8 pl-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="مسح البحث"
                            className="absolute top-1/2 left-1.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>

                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        aria-label="ترتيب المهام"
                        className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <option value="created">الأحدث أولاً</option>
                        <option value="priority">حسب الأولوية</option>
                        <option value="time">حسب وقت المنبه</option>
                      </select>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Active Workspace View */}
            {viewMode === 'install' ? (
              <InstallPageView
                isInstalled={isInstalled}
                canInstall={canInstall}
                platform={platform}
                onInstall={handleInstallClick}
                onBack={() => setViewMode('table')}
              />
            ) : viewMode === 'analytics' ? (
              <AnalyticsView
                tasks={tasks}
                selectedCategory={selectedCategory}
                focusStats={focusStats}
                theme={theme}
                onAddFirstTask={() => quickAddRef.current?.focus()}
              />
            ) : filteredTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center dark:border-slate-700 dark:bg-slate-900">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                  <ClipboardList className="h-6 w-6" strokeWidth={1.7} />
                </div>

                {tasks.length === 0 ? (
                  <>
                    <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
                      مساحة العمل جاهزة — لا توجد مهام بعد
                    </p>
                    <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                      أضف أول مهمة من الشريط العلوي، وحدد وقت التنبيه أو التصنيف أو الأولوية، وجرّب لوحة كانبان ومؤقت التركيز.
                    </p>
                    <button
                      type="button"
                      onClick={() => quickAddRef.current?.focus()}
                      className="no-print mt-5 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.5} />
                      إضافة أول مهمة
                    </button>
                  </>
                ) : (
                  <>
                    <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
                      لا توجد مهام في هذا العرض حالياً
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSmartView('all');
                        setSelectedCategory(null);
                        setSearchQuery('');
                      }}
                      className="no-print mt-4 inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      عرض جميع المهام
                    </button>
                  </>
                )}
              </div>
            ) : viewMode === 'table' ? (
              <TaskTableView
                tasks={filteredTasks}
                selectedTaskId={selectedTaskId}
                onSelectTask={handleSelectTask}
                onToggleDone={handleToggleDone}
                onToggleStar={handleToggleStar}
                onDelete={handleDeleteTask}
                onFocusTask={handleFocusTask}
              />
            ) : viewMode === 'kanban' ? (
              <KanbanView
                tasks={filteredTasks}
                selectedTaskId={selectedTaskId}
                onSelectTask={handleSelectTask}
                onChangeStatus={handleChangeStatus}
                onToggleStar={handleToggleStar}
              />
            ) : (
              <TimelineView
                tasks={filteredTasks}
                currentHHMM={clock.hhmm}
                selectedTaskId={selectedTaskId}
                onSelectTask={handleSelectTask}
                onToggleDone={handleToggleDone}
              />
            )}

            {/* About Touzani Footer Section */}
            <footer className="no-print mt-4 rounded-2xl border border-slate-200/80 bg-white/80 px-5 py-4 text-right text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Touzani — توزاني | الموقع الرسمي
              </h2>
              <p className="mt-1.5">
                <strong>Touzani (توزاني)</strong> هو موقع وتطبيق عربي مجاني لتنظيم المهام اليومية وإدارة الوقت مع منبّه التنبيهات، مؤقت التركيز، لوحة كانبان، والتحليلات. يمكنك تحميل تطبيق <strong>Touzani</strong> مجاناً كتطبيق مستقل على جميع الهواتف والحواسيب (Android و iPhone و Windows و Mac) والعمل بدون إنترنت مع إمكانية المزامنة السحابية بحساب Google.
              </p>
            </footer>
          </div>
        </main>
      </div>

      {/* Left Companion Dock (RTL end) */}
      <RightDock
        isOpen={dockOpen}
        onClose={() => setDockOpen(false)}
        activeTab={dockTab}
        onTabChange={setDockTab}
        selectedTask={selectedTask}
        onUpdateTask={handleUpdateTask}
        onAddSubtask={handleAddSubtask}
        onToggleSubtask={handleToggleSubtask}
        onDeleteSubtask={handleDeleteSubtask}
        onDuplicateTask={handleDuplicateTask}
        onDeleteTask={handleDeleteTask}
        onFocusTask={handleFocusTask}
        scratchpad={scratchpad}
        onScratchpadChange={setScratchpad}
        pomodoroMode={pomodoroMode}
        pomodoroSecondsLeft={pomodoroSecondsLeft}
        pomodoroRunning={pomodoroRunning}
        focusTaskId={focusTaskId}
        activeTasks={activeTasks}
        focusStats={focusStats}
        onChangePomodoroMode={handleChangePomodoroMode}
        onTogglePomodoro={() => setPomodoroRunning((r) => !r)}
        onResetPomodoro={handleResetPomodoro}
        onSelectFocusTask={setFocusTaskId}
        alarmSound={alarmSound}
        onChangeAlarmSound={handleChangeAlarmSound}
        onPreviewSound={(sound) => playAlarmChime(sound)}
      />

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        tasks={tasks}
        theme={theme}
        pomodoroRunning={pomodoroRunning}
        onQuickAdd={handleQuickAddFromPalette}
        onSelectTask={handleSelectTask}
        onSelectSmartView={(view) => {
          setSmartView(view);
          setSelectedCategory(null);
          if (viewMode === 'install') setViewMode('table');
        }}
        onSelectViewMode={setViewMode}
        onToggleTheme={handleToggleTheme}
        onTogglePomodoro={() => {
          setDockTab('focus');
          setDockOpen(true);
          setPomodoroRunning((r) => !r);
        }}
        onExport={handleExport}
        onPrint={() => window.print()}
      />

      {/* Alarm Modal */}
      <AlarmModal
        task={activeAlarmTask}
        queueCount={Math.max(0, alarmQueue.length - 1)}
        onDismiss={handleDismissAlarm}
        onMarkDone={handleMarkAlarmDone}
        onSnooze={handleSnoozeAlarm}
      />

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="تنقل الهاتف"
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
      >
        <button
          type="button"
          onClick={() => {
            setSmartView('today');
            setSelectedCategory(null);
            if (viewMode === 'install') setViewMode('table');
          }}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            smartView === 'today' && !selectedCategory && viewMode !== 'install'
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <SunMedium className="h-4.5 w-4.5" strokeWidth={2} />
          اليوم
        </button>
        <button
          type="button"
          onClick={() => {
            setSmartView('scheduled');
            setSelectedCategory(null);
            if (viewMode === 'install') setViewMode('table');
          }}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            smartView === 'scheduled' && !selectedCategory && viewMode !== 'install'
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <CalendarClock className="h-4.5 w-4.5" strokeWidth={2} />
          المجدولة
        </button>
        <button
          type="button"
          onClick={() => {
            setDockTab('focus');
            setDockOpen(true);
          }}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            dockOpen && dockTab === 'focus'
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Timer className="h-4.5 w-4.5" strokeWidth={2} />
          تركيز
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-slate-500 transition-colors dark:text-slate-400"
        >
          <Menu className="h-4.5 w-4.5" strokeWidth={2} />
          القائمة
        </button>
      </nav>

      {/* Multi-Platform Install Guide Modal (Android, iPhone, Windows, Mac) */}
      <InstallModal
        isOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
        defaultPlatform={platform}
        canInstallNative={canInstall}
        isInstalled={isInstalled}
        onNativeInstall={() => void handleInstallDesktop()}
        notificationsEnabled={notificationsEnabled}
        notifState={notifState}
        onEnableNotifications={() => void handleToggleNotifications(true)}
      />

      {/* First-Visit Notification & Background Permission Modal (3s delay) */}
      <NotificationPermissionModal
        isOpen={showBgNotifModal}
        onAllow={() => void handleAllowBgNotifications()}
        onLater={handleDismissBgNotifications}
      />

      {/* App Settings Modal (Notifications Toggle, Sound, Updates, Install) */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        notificationsEnabled={notificationsEnabled}
        notifState={notifState}
        onToggleNotifications={(next) => void handleToggleNotifications(next)}
        onTestNotification={() => {
          playAlarmChime(alarmSound);
          showDesktopNotification(
            'Touzani',
            'إشعار تجريبي — التنبيهات تعمل بنجاح.',
            'touzani-test',
            true,
          );
          showToast('تم إرسال إشعار تجريبي', 'success');
        }}
        alarmSound={alarmSound}
        onChangeAlarmSound={handleChangeAlarmSound}
        onPreviewSound={(sound) => playAlarmChime(sound)}
        checkingUpdate={checkingUpdate}
        hasPendingUpdate={hasPendingUpdate}
        onCheckUpdate={() => void handleCheckUpdatesManual()}
        onApplyUpdate={() => void applyUpdate()}
        showInstallAction={shouldShowInstallButton}
        onOpenInstall={handleInstallClick}
        trashCount={mergedTrashItems.length}
        onOpenTrashSupport={() => setShowTrashSupportModal(true)}
        onCopySupport={() => {
          if (navigator.clipboard?.writeText) {
            void navigator.clipboard.writeText(SUPPORT_PHONE).then(
              () => showToast(`تم نسخ رقم الدعم: ${SUPPORT_PHONE}`, 'success'),
              () => showToast(`رقم الدعم والاستفسار: ${SUPPORT_PHONE}`, 'info'),
            );
          } else {
            showToast(`رقم الدعم والاستفسار: ${SUPPORT_PHONE}`, 'info');
          }
        }}
      />

      {/* 30-Day Trash Bin & Support Recovery Modal */}
      <TrashSupportModal
        isOpen={showTrashSupportModal}
        onClose={() => setShowTrashSupportModal(false)}
        trashItems={mergedTrashItems}
        supportRequests={userSupportRequests}
        isSignedIn={Boolean(cloudUser)}
        onRestoreTask={handleRestoreFromTrash}
        onSendSupportRequest={handleSendSupportRequest}
        onSignIn={() => void handleSignInCloud()}
      />

      {/* Offline Connectivity Indicator */}
      {!isOnline && (
        <div
          role="status"
          className="no-print fixed bottom-[72px] left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg lg:bottom-5"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          وضع عدم الاتصال — بياناتك محفوظة محلياً
        </div>
      )}

      {/* Toast Notifications */}
      <ToastBanner toast={toast} onClose={dismissToast} />
    </div>
  );
}
