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

const NOTIF_ENABLED_KEY = 'Touzani_NotificationsEnabled_v1';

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
  if (typeof window === 'undefined') {
    return 'unsupported';
  }
  if (window.touzaniDesktop?.isDesktop) {
    return 'granted';
  }
  if (!('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestDesktopNotificationPermission(): Promise<NotifState> {
  if (typeof window === 'undefined') {
    return 'unsupported';
  }
  if (window.touzaniDesktop?.isDesktop) {
    return 'granted';
  }
  if (!('Notification' in window)) {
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
  if (window.touzaniDesktop?.isDesktop) {
    void window.touzaniDesktop.showNotification(title, body);
    return;
  }
  if (!('Notification' in window)) {
    return;
  }
  if (Notification.permission !== 'granted') {
    return;
  }

  const options: NotificationOptions & { renotify?: boolean } = {
    body,
    dir: 'rtl',
    lang: 'ar',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    requireInteraction: true,
    tag: tag ?? `touzani-${Date.now()}`,
    renotify: true,
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistration()
      .then((registration) => {
        if (registration && typeof registration.showNotification === 'function') {
          return registration.showNotification(title, options);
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
