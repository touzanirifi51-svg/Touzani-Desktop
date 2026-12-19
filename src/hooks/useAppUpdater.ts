import { useCallback, useEffect, useRef, useState } from 'react';

const NOTIFIED_VERSION_KEY = 'Touzani_NotifiedUpdateVersion_v1';
const CHECK_INTERVAL_MS = 30 * 60 * 1000;

export const CURRENT_APP_VERSION =
  typeof __TOUZANI_APP_VERSION__ !== 'undefined' ? __TOUZANI_APP_VERSION__ : 'dev';

interface UseAppUpdaterOptions {
  onUpdateAvailable?: (versionLabel: string) => void;
}

export function useAppUpdater(options?: UseAppUpdaterOptions) {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const onUpdateAvailableRef = useRef(options?.onUpdateAvailable);

  useEffect(() => {
    onUpdateAvailableRef.current = options?.onUpdateAvailable;
  }, [options?.onUpdateAvailable]);

  const notifyOnce = useCallback((versionKey: string) => {
    setLatestVersion(versionKey);
    setUpdateAvailable(true);
    setDismissed(false);

    try {
      const prev = window.localStorage.getItem(NOTIFIED_VERSION_KEY);
      if (prev === versionKey) {
        return;
      }
      window.localStorage.setItem(NOTIFIED_VERSION_KEY, versionKey);
    } catch {
      // Ignore storage errors safely.
    }

    onUpdateAvailableRef.current?.(versionKey);
  }, []);

  const checkForUpdates = useCallback(
    async (manual = false): Promise<'update' | 'latest' | 'unsupported'> => {
      if (
        typeof window === 'undefined' ||
        !import.meta.env.PROD ||
        window.location.protocol === 'file:'
      ) {
        return 'unsupported';
      }

      if (manual) {
        setChecking(true);
      }

      try {
        // 1. Trigger Service Worker update check if registered
        if (registrationRef.current) {
          await registrationRef.current.update().catch(() => {});
          if (registrationRef.current.waiting) {
            waitingWorkerRef.current = registrationRef.current.waiting;
            notifyOnce(`sw-${Date.now()}`);
            return 'update';
          }
        }

        // 2. Compare deployed version.json against running bundle version
        const res = await fetch(`/version.json?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const data = (await res.json()) as { version?: string };
          if (data.version && data.version !== CURRENT_APP_VERSION) {
            notifyOnce(data.version);
            return 'update';
          }
        }

        return 'latest';
      } catch {
        return 'latest';
      } finally {
        if (manual) {
          setChecking(false);
        }
      }
    },
    [notifyOnce],
  );

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !import.meta.env.PROD ||
      window.location.protocol === 'file:' ||
      !('serviceWorker' in navigator)
    ) {
      return;
    }

    let cancelled = false;
    let reloadedForSw = false;

    const onControllerChange = () => {
      if (reloadedForSw) {
        return;
      }
      reloadedForSw = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const registerSw = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', {
          updateViaCache: 'none',
        });
        if (cancelled) {
          return;
        }
        registrationRef.current = reg;

        if (reg.waiting && navigator.serviceWorker.controller) {
          waitingWorkerRef.current = reg.waiting;
          notifyOnce('sw-waiting');
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) {
            return;
          }
          installing.addEventListener('statechange', () => {
            if (
              installing.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              waitingWorkerRef.current = installing;
              notifyOnce(`sw-${Date.now()}`);
            }
          });
        });

        await checkForUpdates(false);
      } catch {
        // Service worker registration may fail in restricted browser contexts.
      }
    };

    void registerSw();

    const intervalId = window.setInterval(() => {
      void checkForUpdates(false);
    }, CHECK_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdates(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, [checkForUpdates, notifyOnce]);

  const applyUpdate = useCallback(async () => {
    const waiting = waitingWorkerRef.current || registrationRef.current?.waiting;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
      // Fallback reload if controllerchange does not fire within 2s
      window.setTimeout(() => window.location.reload(), 2000);
      return;
    }

    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith('touzani-desktop-'))
            .map((k) => caches.delete(k)),
        );
      }
    } catch {
      // Ignore cache clear failures and reload directly.
    }
    window.location.reload();
  }, []);

  const dismissUpdate = useCallback(() => {
    setDismissed(true);
  }, []);

  return {
    updateAvailable: updateAvailable && !dismissed,
    hasPendingUpdate: updateAvailable,
    latestVersion,
    checking,
    applyUpdate,
    dismissUpdate,
    checkForUpdates,
  };
}
