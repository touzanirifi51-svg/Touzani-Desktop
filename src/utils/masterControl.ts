import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { Subtask, Task } from '../types';

export const PRIMARY_SITE_ID = 'touzani-desktop';
export const TRASH_RETENTION_DAYS = 30;
const TRASH_LOCAL_KEY = 'Touzani_Trash_v1';

// SHA-256 digest of the Master Control unlock code
export const CONTROL_PASSCODE_SHA256 =
  'c9aec524c40a75a595e387055131f0b373ebb4917e918b8f8ce18950c85cfc4b';

export async function verifyControlPasscode(input: string): Promise<boolean> {
  const clean = input.trim();
  if (!clean) return false;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(clean);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return hex === CONTROL_PASSCODE_SHA256;
  }
  return false;
}

export interface ManagedSite {
  id: string;
  name: string;
  domain: string;
  description: string;
  enabled: boolean;
  maintenanceMessage: string;
  primaryColor: string;
  createdAt: number;
  updatedAt: number;
}

export interface TrashBinItem {
  id: string;
  ownerId: string;
  ownerEmail: string;
  ownerName: string;
  taskId: string;
  text: string;
  time: string;
  date: string;
  status: Task['status'];
  priority: Task['priority'];
  category: Task['category'];
  starred: boolean;
  notes: string;
  subtasks: Subtask[];
  restored: boolean;
  deletedAt: number;
  expiresAt: number;
}

export interface SupportRequest {
  id: string;
  ownerId: string;
  ownerEmail: string;
  ownerName: string;
  message: string;
  trashItemId: string;
  taskText: string;
  status: 'pending' | 'resolved' | 'rejected';
  adminReply: string;
  createdAt: number;
  updatedAt: number;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `item-${Date.now()}`;
}

export function getDaysRemaining(expiresAtMs: number): number {
  const diff = expiresAtMs - Date.now();
  return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
}

/* ---------------- Local 30-day Trash Cache (works offline) ---------------- */

export function loadLocalTrash(): TrashBinItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TRASH_LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TrashBinItem[];
    const now = Date.now();
    return parsed
      .filter((item) => item && item.expiresAt > now && !item.restored)
      .sort((a, b) => b.deletedAt - a.deletedAt);
  } catch {
    return [];
  }
}

export function saveLocalTrash(items: TrashBinItem[]): void {
  try {
    window.localStorage.setItem(TRASH_LOCAL_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // Ignore storage errors.
  }
}

export function addLocalTrashItem(task: Task): TrashBinItem {
  const now = Date.now();
  const entry: TrashBinItem = {
    id: sanitizeId(`trash-${task.id}-${now}`),
    ownerId: 'local',
    ownerEmail: '',
    ownerName: '',
    taskId: sanitizeId(task.id),
    text: task.text.slice(0, 500),
    time: task.time || '',
    date: task.date || '',
    status: task.status,
    priority: task.priority,
    category: task.category,
    starred: Boolean(task.starred),
    notes: task.notes.slice(0, 4000),
    subtasks: task.subtasks.slice(0, 30),
    restored: false,
    deletedAt: now,
    expiresAt: now + TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000,
  };
  const next = [entry, ...loadLocalTrash()].slice(0, 100);
  saveLocalTrash(next);
  return entry;
}

export function removeLocalTrashItem(trashId: string): void {
  saveLocalTrash(loadLocalTrash().filter((item) => item.id !== trashId));
}

/* ---------------- Managed Sites Fleet ---------------- */

export async function ensurePrimaryManagedSite(adminUid: string): Promise<void> {
  const ref = doc(db, 'managedSites', PRIMARY_SITE_ID);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: adminUid,
        name: 'Touzani Desktop PWA',
        domain: 'touzani-desktop.vercel.app',
        description: 'منظم المهام اليومية العربي — التطبيق الرئيسي بنظام PWA.',
        enabled: true,
        maintenanceMessage: 'الموقع متوقف مؤقتاً للصيانة والتحديث، يرجى المحاولة لاحقاً.',
        primaryColor: '#059669',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Ignore silently when unauthorized or offline.
  }
}

export function subscribeToPrimarySiteStatus(
  onStatus: (status: { enabled: boolean; maintenanceMessage: string }) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'managedSites', PRIMARY_SITE_ID),
    (snap) => {
      if (!snap.exists()) {
        onStatus({ enabled: true, maintenanceMessage: '' });
        return;
      }
      const d = snap.data();
      onStatus({
        enabled: d.enabled !== false,
        maintenanceMessage:
          typeof d.maintenanceMessage === 'string' && d.maintenanceMessage
            ? d.maintenanceMessage
            : 'الموقع متوقف مؤقتاً للصيانة والتحديث، يرجى المحاولة لاحقاً.',
      });
    },
    () => {
      onStatus({ enabled: true, maintenanceMessage: '' });
    },
  );
}

export function subscribeToManagedSites(onSites: (sites: ManagedSite[]) => void): Unsubscribe {
  const q = query(collection(db, 'managedSites'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const data = d.data();
        const created = data.createdAt as Timestamp | undefined;
        const updated = data.updatedAt as Timestamp | undefined;
        return {
          id: d.id,
          name: typeof data.name === 'string' ? data.name : d.id,
          domain: typeof data.domain === 'string' ? data.domain : '',
          description: typeof data.description === 'string' ? data.description : '',
          enabled: data.enabled !== false,
          maintenanceMessage:
            typeof data.maintenanceMessage === 'string' ? data.maintenanceMessage : '',
          primaryColor:
            typeof data.primaryColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.primaryColor)
              ? data.primaryColor
              : '#00d4ff',
          createdAt: created && typeof created.toMillis === 'function' ? created.toMillis() : 0,
          updatedAt: updated && typeof updated.toMillis === 'function' ? updated.toMillis() : 0,
        };
      });
      items.sort((a, b) => (a.id === PRIMARY_SITE_ID ? -1 : b.id === PRIMARY_SITE_ID ? 1 : b.createdAt - a.createdAt));
      onSites(items);
    },
    () => {
      // Fail softly when unauthorized/offline.
    },
  );
}

export async function saveManagedSite(
  adminUid: string,
  siteId: string | null,
  input: {
    name: string;
    domain: string;
    description: string;
    enabled: boolean;
    maintenanceMessage: string;
    primaryColor: string;
  },
): Promise<void> {
  const id = siteId ? sanitizeId(siteId) : sanitizeId(`site-${Date.now()}`);
  const path = `managedSites/${id}`;
  const cleanDomain = input.domain.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '').slice(0, 200);
  try {
    const ref = doc(db, 'managedSites', id);
    const snap = await getDoc(ref);
    const payload = {
      ownerId: adminUid,
      name: (input.name.trim() || cleanDomain || 'موقع جديد').slice(0, 80),
      domain: cleanDomain || 'example.com',
      description: input.description.trim().slice(0, 300),
      enabled: Boolean(input.enabled),
      maintenanceMessage: (
        input.maintenanceMessage.trim() ||
        'الموقع متوقف مؤقتاً للصيانة والتحديث، يرجى المحاولة لاحقاً.'
      ).slice(0, 300),
      primaryColor: /^#[0-9a-fA-F]{6}$/.test(input.primaryColor) ? input.primaryColor : '#00d4ff',
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleManagedSite(adminUid: string, site: ManagedSite): Promise<void> {
  await saveManagedSite(adminUid, site.id, {
    name: site.name,
    domain: site.domain,
    description: site.description,
    enabled: !site.enabled,
    maintenanceMessage: site.maintenanceMessage,
    primaryColor: site.primaryColor,
  });
}

export async function deleteManagedSite(siteId: string): Promise<void> {
  const path = `managedSites/${siteId}`;
  try {
    await deleteDoc(doc(db, 'managedSites', siteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------------- 30-Day Trash Recovery System ---------------- */

export async function archiveDeletedTaskToCloud(
  user: { uid: string; email: string | null; displayName: string | null },
  task: Task,
): Promise<string | null> {
  const trashId = sanitizeId(`trash-${task.id}-${Date.now()}`);
  const expiresMs = Date.now() + TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  try {
    await setDoc(doc(db, 'trashBin', trashId), {
      ownerId: user.uid,
      ownerEmail: (user.email || '').slice(0, 200),
      ownerName: (user.displayName || user.email || 'مستخدم').slice(0, 120),
      taskId: sanitizeId(task.id),
      text: (task.text.trim() || 'مهمة').slice(0, 500),
      time: task.time || '',
      date: task.date || '',
      status: task.status,
      priority: task.priority,
      category: task.category,
      starred: Boolean(task.starred),
      notes: task.notes.slice(0, 4000),
      subtasks: task.subtasks.slice(0, 30).map((s) => ({
        id: sanitizeId(s.id),
        text: s.text.trim().slice(0, 300),
        done: Boolean(s.done),
      })).filter((s) => s.text.length > 0),
      restored: false,
      deletedAt: serverTimestamp(),
      expiresAt: Timestamp.fromMillis(expiresMs),
    });
    return trashId;
  } catch {
    return null;
  }
}

function docToTrashItem(id: string, data: Record<string, unknown>): TrashBinItem {
  const del = data.deletedAt as Timestamp | undefined;
  const exp = data.expiresAt as Timestamp | undefined;
  const deletedAt = del && typeof del.toMillis === 'function' ? del.toMillis() : Date.now();
  const expiresAt =
    exp && typeof exp.toMillis === 'function'
      ? exp.toMillis()
      : deletedAt + TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    ownerEmail: typeof data.ownerEmail === 'string' ? data.ownerEmail : '',
    ownerName: typeof data.ownerName === 'string' ? data.ownerName : 'مستخدم',
    taskId: typeof data.taskId === 'string' ? data.taskId : id,
    text: typeof data.text === 'string' ? data.text : '',
    time: typeof data.time === 'string' ? data.time : '',
    date: typeof data.date === 'string' ? data.date : '',
    status:
      data.status === 'todo' || data.status === 'in_progress' || data.status === 'done'
        ? data.status
        : 'todo',
    priority:
      data.priority === 'low' || data.priority === 'medium' || data.priority === 'high'
        ? data.priority
        : 'low',
    category:
      data.category === 'work' ||
      data.category === 'personal' ||
      data.category === 'study' ||
      data.category === 'health' ||
      data.category === 'finance'
        ? data.category
        : 'personal',
    starred: Boolean(data.starred),
    notes: typeof data.notes === 'string' ? data.notes : '',
    subtasks: Array.isArray(data.subtasks) ? (data.subtasks as Subtask[]) : [],
    restored: Boolean(data.restored),
    deletedAt,
    expiresAt,
  };
}

export function subscribeToAllTrash(onItems: (items: TrashBinItem[]) => void): Unsubscribe {
  const q = query(collection(db, 'trashBin'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const items = snapshot.docs
        .map((d) => docToTrashItem(d.id, d.data()))
        .filter((i) => i.expiresAt > now)
        .sort((a, b) => b.deletedAt - a.deletedAt);
      onItems(items);
    },
    () => {
      // Fail softly when offline/unauthorized.
    },
  );
}

export function subscribeToUserTrash(
  uid: string,
  onItems: (items: TrashBinItem[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'trashBin'), where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const items = snapshot.docs
        .map((d) => docToTrashItem(d.id, d.data()))
        .filter((i) => i.expiresAt > now && !i.restored)
        .sort((a, b) => b.deletedAt - a.deletedAt);
      onItems(items);
    },
    () => {
      // Fail softly when offline.
    },
  );
}

export async function restoreTrashItem(item: TrashBinItem): Promise<void> {
  const safeTaskId = sanitizeId(item.taskId);
  const taskPath = `users/${item.ownerId}/tasks/${safeTaskId}`;
  try {
    await setDoc(doc(db, 'users', item.ownerId, 'tasks', safeTaskId), {
      ownerId: item.ownerId,
      text: item.text.slice(0, 500),
      time: item.time || '',
      date: item.date || '',
      done: item.status === 'done',
      status: item.status,
      priority: item.priority,
      category: item.category,
      starred: Boolean(item.starred),
      notes: item.notes.slice(0, 4000),
      subtasks: item.subtasks.slice(0, 30),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'trashBin', item.id), {
      restored: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, taskPath);
  }
}

export async function permanentlyDeleteTrashItem(trashId: string): Promise<void> {
  const path = `trashBin/${trashId}`;
  try {
    await deleteDoc(doc(db, 'trashBin', trashId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------------- Support & Recovery Requests ---------------- */

function docToSupportRequest(id: string, data: Record<string, unknown>): SupportRequest {
  const created = data.createdAt as Timestamp | undefined;
  const updated = data.updatedAt as Timestamp | undefined;
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    ownerEmail: typeof data.ownerEmail === 'string' ? data.ownerEmail : '',
    ownerName: typeof data.ownerName === 'string' ? data.ownerName : 'مستخدم',
    message: typeof data.message === 'string' ? data.message : '',
    trashItemId: typeof data.trashItemId === 'string' ? data.trashItemId : '',
    taskText: typeof data.taskText === 'string' ? data.taskText : '',
    status:
      data.status === 'pending' || data.status === 'resolved' || data.status === 'rejected'
        ? data.status
        : 'pending',
    adminReply: typeof data.adminReply === 'string' ? data.adminReply : '',
    createdAt: created && typeof created.toMillis === 'function' ? created.toMillis() : Date.now(),
    updatedAt: updated && typeof updated.toMillis === 'function' ? updated.toMillis() : Date.now(),
  };
}

export async function submitSupportRequest(
  user: { uid: string; email: string | null; displayName: string | null },
  input: { message: string; trashItemId?: string; taskText?: string },
): Promise<void> {
  const path = 'supportRequests';
  try {
    await addDoc(collection(db, 'supportRequests'), {
      ownerId: user.uid,
      ownerEmail: (user.email || '').slice(0, 200),
      ownerName: (user.displayName || user.email || 'مستخدم').slice(0, 120),
      message: input.message.trim().slice(0, 600),
      trashItemId: input.trashItemId ? sanitizeId(input.trashItemId) : '',
      taskText: (input.taskText || '').slice(0, 500),
      status: 'pending',
      adminReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToAllSupportRequests(
  onRequests: (requests: SupportRequest[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'supportRequests'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => docToSupportRequest(d.id, d.data()))
        .sort((a, b) => b.createdAt - a.createdAt);
      onRequests(items);
    },
    () => {
      // Fail softly when unauthorized/offline.
    },
  );
}

export function subscribeToUserSupportRequests(
  uid: string,
  onRequests: (requests: SupportRequest[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'supportRequests'), where('ownerId', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => docToSupportRequest(d.id, d.data()))
        .sort((a, b) => b.createdAt - a.createdAt);
      onRequests(items);
    },
    () => {
      // Fail softly when offline.
    },
  );
}

export async function updateSupportRequestStatus(
  requestId: string,
  status: 'resolved' | 'rejected',
  adminReply: string,
): Promise<void> {
  const path = `supportRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'supportRequests', requestId), {
      status,
      adminReply: adminReply.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
