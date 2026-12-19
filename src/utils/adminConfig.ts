import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export const ADMIN_EMAIL = 'touzanirifi51@gmail.com';

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL);
}

export interface SiteConfig {
  siteTitle: string;
  siteDescription: string;
  logoUrl: string;
  bannerUrl: string;
  primaryColor: string;
  secondaryColor: string;
  latestVersion: string;
  updateNotes: string;
  updatedAt?: number;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  siteTitle: 'Touzani - توزاني | الموقع الرسمي',
  siteDescription:
    'Touzani - الموقع الرسمي لتوزاني. حمّل تطبيق توزاني مجاناً لجميع الهواتف والحواسيب',
  logoUrl: '',
  bannerUrl: '',
  primaryColor: '#059669',
  secondaryColor: '#4f46e5',
  latestVersion: '1.0.0',
  updateNotes: '',
};

export interface SiteCounters {
  visitsCount: number;
  registeredCount: number;
  installsCount: number;
}

export interface BroadcastMessage {
  id: string;
  title: string;
  body: string;
  type: 'info' | 'update' | 'alert';
  active: boolean;
  createdAt: number;
}

export interface DirectoryUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  createdAt: number;
  lastSeenAt: number;
}

const SITE_CONFIG_CACHE_KEY = 'Touzani_SiteConfig_v1';

export function loadCachedSiteConfig(): SiteConfig {
  if (typeof window === 'undefined') {
    return DEFAULT_SITE_CONFIG;
  }
  try {
    const raw = window.localStorage.getItem(SITE_CONFIG_CACHE_KEY);
    if (!raw) return DEFAULT_SITE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SiteConfig>;
    return {
      siteTitle: parsed.siteTitle || DEFAULT_SITE_CONFIG.siteTitle,
      siteDescription:
        typeof parsed.siteDescription === 'string'
          ? parsed.siteDescription
          : DEFAULT_SITE_CONFIG.siteDescription,
      logoUrl: typeof parsed.logoUrl === 'string' ? parsed.logoUrl : '',
      bannerUrl: typeof parsed.bannerUrl === 'string' ? parsed.bannerUrl : '',
      primaryColor:
        parsed.primaryColor && /^#[0-9a-fA-F]{6}$/.test(parsed.primaryColor)
          ? parsed.primaryColor
          : DEFAULT_SITE_CONFIG.primaryColor,
      secondaryColor:
        parsed.secondaryColor && /^#[0-9a-fA-F]{6}$/.test(parsed.secondaryColor)
          ? parsed.secondaryColor
          : DEFAULT_SITE_CONFIG.secondaryColor,
      latestVersion:
        typeof parsed.latestVersion === 'string' && parsed.latestVersion
          ? parsed.latestVersion
          : DEFAULT_SITE_CONFIG.latestVersion,
      updateNotes: typeof parsed.updateNotes === 'string' ? parsed.updateNotes : '',
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export function saveCachedSiteConfig(config: SiteConfig): void {
  try {
    window.localStorage.setItem(SITE_CONFIG_CACHE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors.
  }
}

export function applySiteConfigToDocument(config: SiteConfig): void {
  if (typeof document === 'undefined') {
    return;
  }
  const effectiveTitle =
    config.siteTitle && config.siteTitle !== 'Touzani'
      ? config.siteTitle
      : DEFAULT_SITE_CONFIG.siteTitle;
  const effectiveDescription = config.siteDescription || DEFAULT_SITE_CONFIG.siteDescription;

  document.title = effectiveTitle;
  document.documentElement.style.setProperty('--touzani-primary', config.primaryColor);
  document.documentElement.style.setProperty('--touzani-secondary', config.secondaryColor);

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.setAttribute('content', effectiveDescription);
  }
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) {
    ogTitle.setAttribute('content', effectiveTitle);
  }
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) {
    ogDesc.setAttribute('content', effectiveDescription);
  }
  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  if (twitterTitle) {
    twitterTitle.setAttribute('content', effectiveTitle);
  }
  const twitterDesc = document.querySelector('meta[name="twitter:description"]');
  if (twitterDesc) {
    twitterDesc.setAttribute('content', effectiveDescription);
  }
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta && config.primaryColor) {
    themeMeta.setAttribute('content', config.primaryColor);
  }
}

function docToSiteConfig(data: Record<string, unknown>): SiteConfig {
  const ts = data.updatedAt as Timestamp | undefined;
  return {
    siteTitle:
      typeof data.siteTitle === 'string' && data.siteTitle.trim()
        ? data.siteTitle.trim()
        : DEFAULT_SITE_CONFIG.siteTitle,
    siteDescription:
      typeof data.siteDescription === 'string'
        ? data.siteDescription
        : DEFAULT_SITE_CONFIG.siteDescription,
    logoUrl: typeof data.logoUrl === 'string' ? data.logoUrl : '',
    bannerUrl: typeof data.bannerUrl === 'string' ? data.bannerUrl : '',
    primaryColor:
      typeof data.primaryColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.primaryColor)
        ? data.primaryColor
        : DEFAULT_SITE_CONFIG.primaryColor,
    secondaryColor:
      typeof data.secondaryColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.secondaryColor)
        ? data.secondaryColor
        : DEFAULT_SITE_CONFIG.secondaryColor,
    latestVersion:
      typeof data.latestVersion === 'string' && data.latestVersion
        ? data.latestVersion
        : DEFAULT_SITE_CONFIG.latestVersion,
    updateNotes: typeof data.updateNotes === 'string' ? data.updateNotes : '',
    updatedAt: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : undefined,
  };
}

export function subscribeToSiteConfig(onConfig: (config: SiteConfig) => void): Unsubscribe {
  const ref = doc(db, 'appConfig', 'site');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onConfig(DEFAULT_SITE_CONFIG);
        return;
      }
      const next = docToSiteConfig(snap.data());
      saveCachedSiteConfig(next);
      onConfig(next);
    },
    () => {
      // Keep cached/default config on transient errors or before first admin save.
    },
  );
}

export async function saveSiteConfig(uid: string, config: SiteConfig): Promise<void> {
  const path = 'appConfig/site';
  const sanitizeUrl = (raw: string) => {
    const trimmed = raw.trim().slice(0, 500);
    if (!trimmed) return '';
    return /^(https?:\/\/|\/)/.test(trimmed) ? trimmed : '';
  };
  try {
    await setDoc(doc(db, 'appConfig', 'site'), {
      siteTitle: (config.siteTitle.trim() || 'Touzani').slice(0, 80),
      siteDescription: config.siteDescription.trim().slice(0, 300),
      logoUrl: sanitizeUrl(config.logoUrl),
      bannerUrl: sanitizeUrl(config.bannerUrl),
      primaryColor: /^#[0-9a-fA-F]{6}$/.test(config.primaryColor)
        ? config.primaryColor
        : DEFAULT_SITE_CONFIG.primaryColor,
      secondaryColor: /^#[0-9a-fA-F]{6}$/.test(config.secondaryColor)
        ? config.secondaryColor
        : DEFAULT_SITE_CONFIG.secondaryColor,
      latestVersion: (config.latestVersion.trim() || '1.0.0').slice(0, 64),
      updateNotes: config.updateNotes.trim().slice(0, 500),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureCountersInitialized(): Promise<void> {
  const ref = doc(db, 'appMeta', 'counters');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        visitsCount: 1,
        registeredCount: 1,
        installsCount: 0,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-admin or already exists — ignore silently.
  }
}

export function subscribeToCounters(onCounters: (counters: SiteCounters) => void): Unsubscribe {
  const ref = doc(db, 'appMeta', 'counters');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onCounters({ visitsCount: 0, registeredCount: 0, installsCount: 0 });
        return;
      }
      const data = snap.data();
      onCounters({
        visitsCount: typeof data.visitsCount === 'number' ? data.visitsCount : 0,
        registeredCount: typeof data.registeredCount === 'number' ? data.registeredCount : 0,
        installsCount: typeof data.installsCount === 'number' ? data.installsCount : 0,
      });
    },
    () => {
      // Ignore permission/offline errors softly for counter widget.
    },
  );
}

export async function trackSiteCounter(
  field: 'visitsCount' | 'registeredCount' | 'installsCount',
): Promise<void> {
  const ref = doc(db, 'appMeta', 'counters');
  try {
    await updateDoc(ref, {
      [field]: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Counters doc may not be initialized by admin yet — fail silently without interrupting UX.
  }
}

export async function upsertUserDirectoryEntry(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}): Promise<boolean> {
  const ref = doc(db, 'userDirectory', user.uid);
  const safePhoto =
    user.photoURL && /^https?:\/\//.test(user.photoURL)
      ? user.photoURL.slice(0, 500)
      : '';
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: (user.displayName || user.email || 'مستخدم Google').slice(0, 120),
        email: (user.email || '').slice(0, 200),
        photoURL: safePhoto,
        lastSeenAt: serverTimestamp(),
      });
      return false;
    }
    await setDoc(ref, {
      uid: user.uid,
      displayName: (user.displayName || user.email || 'مستخدم Google').slice(0, 120),
      email: (user.email || '').slice(0, 200),
      photoURL: safePhoto,
      createdAt: serverTimestamp(),
      lastSeenAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export function subscribeToDirectoryUsers(
  onUsers: (users: DirectoryUser[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'userDirectory'), orderBy('lastSeenAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      onUsers(
        snapshot.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt as Timestamp | undefined;
          const seen = data.lastSeenAt as Timestamp | undefined;
          return {
            uid: d.id,
            displayName: typeof data.displayName === 'string' ? data.displayName : 'مستخدم',
            email: typeof data.email === 'string' ? data.email : '',
            photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
            createdAt: created && typeof created.toMillis === 'function' ? created.toMillis() : 0,
            lastSeenAt: seen && typeof seen.toMillis === 'function' ? seen.toMillis() : 0,
          };
        }),
      );
    },
    () => {
      // Fail softly if index pending or non-admin.
    },
  );
}

export function subscribeToBroadcasts(
  onMessages: (messages: BroadcastMessage[]) => void,
  maxItems = 20,
): Unsubscribe {
  const q = query(
    collection(db, 'broadcasts'),
    where('active', '==', true),
    limit(Math.max(maxItems, 50)),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          id: d.id,
          title: typeof data.title === 'string' ? data.title : 'إشعار',
          body: typeof data.body === 'string' ? data.body : '',
          type:
            data.type === 'update' || data.type === 'alert' || data.type === 'info'
              ? data.type
              : 'info',
          active: Boolean(data.active),
          createdAt: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      });
      items.sort((a, b) => b.createdAt - a.createdAt);
      onMessages(items.slice(0, maxItems));
    },
    () => {
      // Fail softly when offline.
    },
  );
}

export async function sendBroadcastMessage(
  authorUid: string,
  input: { title: string; body: string; type: 'info' | 'update' | 'alert' },
): Promise<void> {
  const path = 'broadcasts';
  try {
    await addDoc(collection(db, 'broadcasts'), {
      title: input.title.trim().slice(0, 120),
      body: input.body.trim().slice(0, 600),
      type: input.type,
      active: true,
      authorId: authorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBroadcastMessage(id: string): Promise<void> {
  const path = `broadcasts/${id}`;
  try {
    await deleteDoc(doc(db, 'broadcasts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
