import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { AlarmSound, Subtask, Task, ThemeMode } from '../types';
import { isValidDateString, isValidTimeString } from './storage';

// Exact schema limits matching firebase-blueprint.json & firestore.rules
const MAX_TASK_TEXT = 500;
const MAX_TASK_NOTES = 4000;
const MAX_SUBTASKS = 30;
const MAX_SUBTASK_TEXT = 300;
const MAX_SCRATCHPAD = 10000;
const MAX_LAST_ALERTED = 20;
const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `item-${Date.now()}`;
}

function sanitizeSubtasks(subtasks: Subtask[]): Subtask[] {
  return subtasks
    .slice(0, MAX_SUBTASKS)
    .map((s) => ({
      id: sanitizeId(s.id),
      text: s.text.trim().slice(0, MAX_SUBTASK_TEXT),
      done: Boolean(s.done),
    }))
    .filter((s) => s.text.length > 0);
}

function taskToFirestorePayload(task: Task, uid: string, isCreate: boolean) {
  const cleanText = (task.text.trim() || 'مهمة').slice(0, MAX_TASK_TEXT);
  const cleanTime = isValidTimeString(task.time) ? task.time : '';
  const cleanDate = isValidDateString(task.date) ? task.date : '';
  const cleanStatus = task.status;
  const cleanDone = cleanStatus === 'done';

  const base: Record<string, unknown> = {
    ownerId: uid,
    text: cleanText,
    time: cleanTime,
    date: cleanDate,
    done: cleanDone,
    status: cleanStatus,
    priority: task.priority,
    category: task.category,
    starred: Boolean(task.starred),
    notes: task.notes.slice(0, MAX_TASK_NOTES),
    subtasks: sanitizeSubtasks(task.subtasks),
    updatedAt: serverTimestamp(),
  };

  if (task.lastAlertedKey) {
    base.lastAlertedKey = task.lastAlertedKey.slice(0, MAX_LAST_ALERTED);
  } else if (!isCreate) {
    base.lastAlertedKey = deleteField();
  }

  if (isCreate) {
    base.createdAt = serverTimestamp();
  }

  return base;
}

function docToTask(id: string, data: Record<string, unknown>): Task {
  const ts = data.createdAt as Timestamp | undefined;
  const createdAt =
    ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now();
  const status =
    data.status === 'todo' || data.status === 'in_progress' || data.status === 'done'
      ? data.status
      : data.done
        ? 'done'
        : 'todo';

  return {
    id,
    text: typeof data.text === 'string' ? data.text : '',
    time: typeof data.time === 'string' ? data.time : '',
    date: typeof data.date === 'string' ? data.date : '',
    done: status === 'done',
    status,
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
    createdAt,
    ...(typeof data.lastAlertedKey === 'string' && data.lastAlertedKey
      ? { lastAlertedKey: data.lastAlertedKey }
      : {}),
  };
}

export async function ensureUserWorkspace(
  uid: string,
  defaults: { scratchpad: string; theme: ThemeMode; alarmSound: AlarmSound },
): Promise<{ scratchpad: string; theme: ThemeMode; alarmSound: AlarmSound }> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        scratchpad: typeof data.scratchpad === 'string' ? data.scratchpad : defaults.scratchpad,
        theme: data.theme === 'dark' || data.theme === 'light' ? data.theme : defaults.theme,
        alarmSound:
          data.alarmSound === 'gentle' ||
          data.alarmSound === 'classic' ||
          data.alarmSound === 'digital'
            ? data.alarmSound
            : defaults.alarmSound,
      };
    }

    await setDoc(ref, {
      ownerId: uid,
      scratchpad: defaults.scratchpad.slice(0, MAX_SCRATCHPAD),
      theme: defaults.theme,
      alarmSound: defaults.alarmSound,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return defaults;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudWorkspacePrefs(
  uid: string,
  patch: { scratchpad?: string; theme?: ThemeMode; alarmSound?: AlarmSound },
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.scratchpad === 'string') {
    clean.scratchpad = patch.scratchpad.slice(0, MAX_SCRATCHPAD);
  }
  if (patch.theme) {
    clean.theme = patch.theme;
  }
  if (patch.alarmSound) {
    clean.alarmSound = patch.alarmSound;
  }
  try {
    await updateDoc(ref, clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCloudTask(uid: string, task: Task): Promise<void> {
  const safeId = VALID_ID_REGEX.test(task.id) && task.id.length <= 128 ? task.id : sanitizeId(task.id);
  const path = `users/${uid}/tasks/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'tasks', safeId), taskToFirestorePayload(task, uid, true));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudTask(uid: string, task: Task): Promise<void> {
  const safeId = VALID_ID_REGEX.test(task.id) && task.id.length <= 128 ? task.id : sanitizeId(task.id);
  const path = `users/${uid}/tasks/${safeId}`;
  try {
    await updateDoc(
      doc(db, 'users', uid, 'tasks', safeId),
      taskToFirestorePayload(task, uid, false),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudTask(uid: string, taskId: string): Promise<void> {
  const safeId = VALID_ID_REGEX.test(taskId) && taskId.length <= 128 ? taskId : sanitizeId(taskId);
  const path = `users/${uid}/tasks/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function uploadLocalTasksBatch(
  uid: string,
  tasks: Task[],
  existingIds?: Set<string>,
): Promise<number> {
  if (tasks.length === 0) {
    return 0;
  }
  const path = `users/${uid}/tasks`;
  try {
    const slice = tasks.slice(0, 100);
    const batch = writeBatch(db);
    for (const task of slice) {
      const safeId =
        VALID_ID_REGEX.test(task.id) && task.id.length <= 128 ? task.id : sanitizeId(task.id);
      const ref = doc(db, 'users', uid, 'tasks', safeId);
      if (existingIds?.has(safeId)) {
        batch.update(ref, taskToFirestorePayload(task, uid, false));
      } else {
        batch.set(ref, taskToFirestorePayload(task, uid, true));
      }
    }
    await batch.commit();
    return slice.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToCloudTasks(
  uid: string,
  onTasks: (tasks: Task[]) => void,
): Unsubscribe {
  const path = `users/${uid}/tasks`;
  const q = query(
    collection(db, 'users', uid, 'tasks'),
    where('ownerId', '==', uid),
    limit(200),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => docToTask(d.id, d.data()));
      items.sort((a, b) => b.createdAt - a.createdAt);
      onTasks(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}
