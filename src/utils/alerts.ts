import type { AlarmSound } from '../types';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function playAlarmChime(sound: AlarmSound = 'gentle'): void {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime;

    if (sound === 'classic') {
      // Crisp double-bell desktop ring
      [0, 0.16, 0.44, 0.6].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(980, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.24, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.15);
      });
      return;
    }

    if (sound === 'digital') {
      // Three clean ascending synth pings
      [587.33, 783.99, 1046.5].forEach((freq, i) => {
        const start = now + i * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.09, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.17);
      });
      return;
    }

    // Gentle warm two-note chime
    [880, 1174.66].forEach((freq, i) => {
      const start = now + i * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.22, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  } catch {
    // Audio playback may be blocked until user interaction.
  }
}

export function playFocusCompleteChime(): void {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  try {
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const start = now + i * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  } catch {
    // Ignore audio context issues.
  }
}

export type NotifState = 'granted' | 'denied' | 'default' | 'unsupported';

// Public VAPID key (client-safe applicationServerKey) for Web Push subscription
export const VAPID_PUBLIC_KEY =
  'BLryz8rZqLLz3eGEWY3ojMzUsy6QFDAca1ymiqilEmXy9DVhQivmvp0L1wgkYzDE977zEW0zByfABOM_AUJn2hk';

const NOTIF_ENABLED_KEY = 'Touzani_NotificationsEnabled_v1';
const PUSH_SUBSCRIPTION_KEY = 'Touzani_PushSubscription_v1';
const PUSH_VAPID_KEY_CACHE = 'Touzani_PushVapidKey_v1';

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function getStoredPushSubscription(): PushSubscriptionJSON | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const cachedKey = window.localStorage.getItem(PUSH_VAPID_KEY_CACHE);
    if (cachedKey && cachedKey !== VAPID_PUBLIC_KEY) {
      return null;
    }
    const raw = window.localStorage.getItem(PUSH_SUBSCRIPTION_KEY);
    return raw ? (JSON.parse(raw) as PushSubscriptionJSON) : null;
  } catch {
    return null;
  }
}

export async function ensureWebPushSubscription(): Promise<PushSubscriptionJSON | null> {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration || !registration.pushManager) {
      return null;
    }

    let subscription = await registration.pushManager.getSubscription();
    const cachedKey = window.localStorage.getItem(PUSH_VAPID_KEY_CACHE);
    if (subscription && cachedKey !== VAPID_PUBLIC_KEY) {
      await subscription.unsubscribe().catch(() => undefined);
      subscription = null;
    }

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
    }

    const json = subscription.toJSON();
    try {
      window.localStorage.setItem(PUSH_SUBSCRIPTION_KEY, JSON.stringify(json));
      window.localStorage.setItem(PUSH_VAPID_KEY_CACHE, VAPID_PUBLIC_KEY);
    } catch {
      // Ignore storage errors safely.
    }
    return json;
  } catch {
    // Gracefully fail in environments without an active SW or push service (e.g. dev/iframe)
    return null;
  }
}

export function loadNotificationsEnabled(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }
  try {
    const saved = window.localStorage.getItem(NOTIF_ENABLED_KEY);
    if (saved === '0') {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

export function saveNotificationsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(NOTIF_ENABLED_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors safely.
  }
}

export function getNotificationState(): NotifState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestDesktopNotificationPermission(): Promise<NotifState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function showDesktopNotification(
  title: string,
  body: string,
  tag?: string,
  ignoreToggle = false,
): void {
  if (typeof window === 'undefined') {
    return;
  }
  if (!ignoreToggle && !loadNotificationsEnabled()) {
    return;
  }
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }

  const finalTag = tag ?? `touzani-${Date.now()}`;
  const options: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
    body,
    dir: 'rtl',
    lang: 'ar',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    requireInteraction: true,
    tag: finalTag,
    renotify: true,
    vibrate: [200, 100, 200],
    data: { url: '/' },
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistration()
      .then((registration) => {
        if (registration && typeof registration.showNotification === 'function') {
          return registration.showNotification(title, options);
        }
        if (navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({
            type: 'SHOW_NOTIFICATION',
            title,
            body,
            tag: finalTag,
            url: '/',
          });
          return undefined;
        }
        const notification = new Notification(title, options);
        window.setTimeout(() => notification.close(), 15_000);
        return undefined;
      })
      .catch(() => {
        try {
          const notification = new Notification(title, options);
          window.setTimeout(() => notification.close(), 15_000);
        } catch {
          // Ignore restricted iframe errors.
        }
      });
    return;
  }

  try {
    const notification = new Notification(title, options);
    window.setTimeout(() => {
      notification.close();
    }, 15_000);
  } catch {
    // Ignore restricted iframe errors.
  }
}
