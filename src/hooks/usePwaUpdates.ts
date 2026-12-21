import { useCallback, useEffect, useState } from 'react';
import { APP_VERSION, CHANGELOG_RELEASES } from '@/domain/constants';
import { crmApi } from '@/data/apiClient';
import { base64UrlDecode } from '@/domain/vapidCrypto';
import type { ChangelogRelease } from '@/types/crm';

const LS_SEEN_VERSION = 'kcrm_seen_version';
const LS_INSTALL_BANNER_DISMISSED = 'kcrm_install_banner_dismissed';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const mq =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return Boolean(mq || nav.standalone);
}

function detectIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function detectMobile(): boolean {
  if (typeof navigator === 'undefined') return false;
  return detectIos() || /android|mobile/i.test(navigator.userAgent || '');
}

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePwaUpdates(vapidPublicKey: string) {
  const [whatsNewRelease, setWhatsNewRelease] = useState<ChangelogRelease | null>(null);
  const [updateReady, setUpdateReady] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => detectStandalone());
  const [installBannerDismissed, setInstallBannerDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LS_INSTALL_BANNER_DISMISSED) === '1';
    } catch {
      return false;
    }
  });
  const isIos = detectIos();
  const isMobile = detectMobile();
  const [pushState, setPushState] = useState<'unsupported' | 'default' | 'granted' | 'denied'>(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );

  useEffect(() => {
    const seen = localStorage.getItem(LS_SEEN_VERSION);
    if (seen !== APP_VERSION) {
      setWhatsNewRelease(CHANGELOG_RELEASES[0] ?? null);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    let regRef: ServiceWorkerRegistration | null = null;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((reg) => {
          regRef = reg;
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                setUpdateReady(true);
              }
            });
          });
        })
        .catch(() => undefined);
    }

    const checkRemoteVersion = async () => {
      try {
        const res = await fetch(`./version.json?ts=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const remote = (await res.json()) as ChangelogRelease;
        if (remote.version && remote.version !== APP_VERSION) {
          setUpdateReady(true);
          setWhatsNewRelease(remote);
          if (regRef) void regRef.update();
        }
      } catch {
        // Offline or local dev server
      }
    };

    const onFocus = () => {
      void checkRemoteVersion();
    };
    void checkRemoteVersion();
    window.addEventListener('focus', onFocus);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const dismissInstallBanner = useCallback(() => {
    try {
      localStorage.setItem(LS_INSTALL_BANNER_DISMISSED, '1');
    } catch {
      // Ignore storage quota errors
    }
    setInstallBannerDismissed(true);
  }, []);

  const dismissWhatsNew = useCallback(() => {
    localStorage.setItem(LS_SEEN_VERSION, whatsNewRelease?.version ?? APP_VERSION);
    setWhatsNewRelease(null);
  }, [whatsNewRelease]);

  const applyUpdateNow = useCallback(async () => {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      await reg?.update().catch(() => undefined);
    }
    if ('caches' in window && navigator.onLine !== false) {
      const keys = await caches.keys().catch(() => [] as string[]);
      await Promise.all(
        keys
          .filter((key) => key.startsWith('k-crm-'))
          .map((key) => caches.delete(key).catch(() => false)),
      );
    }
    window.location.reload();
  }, []);

  const triggerInstallPrompt = useCallback(async () => {
    if (!installPrompt) return false;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
      return true;
    }
    return false;
  }, [installPrompt]);

  const enablePushNotifications = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (typeof Notification === 'undefined' || !('serviceWorker' in navigator)) {
      return {
        ok: false,
        message: 'Bu tarayıcı Push bildirimlerini desteklemiyor. iPhone için uygulamayı Ana Ekrana Ekleyin.',
      };
    }
    const permission = await Notification.requestPermission();
    setPushState(permission);
    if (permission !== 'granted') {
      return { ok: false, message: 'Bildirim izni verilmedi.' };
    }

    if (!vapidPublicKey) {
      return {
        ok: true,
        message: 'Tarayıcı bildirimleri açıldı (kapalı ekran Push için Google Drive Apps Script bağlantısı gereklidir).',
      };
    }

    try {
      const reg = await navigator.serviceWorker.ready;
      const appServerKey = base64UrlDecode(vapidPublicKey);
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey.buffer as ArrayBuffer,
      });
      const json = sub.toJSON();
      await crmApi.savePushSubscription({
        endpoint: sub.endpoint,
        p256dh: json.keys?.p256dh ?? '',
        auth: json.keys?.auth ?? '',
      });
      return { ok: true, message: 'Kapalı ekran telefon Push bildirimleri etkinleştirildi.' };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Push aboneliği oluşturulamadı.',
      };
    }
  }, [vapidPublicKey]);

  const canShowInstallBanner =
    !isStandalone && !installBannerDismissed && (Boolean(installPrompt) || isIos || isMobile);

  return {
    whatsNewRelease,
    updateReady,
    installPrompt,
    isStandalone,
    isIos,
    canShowInstallBanner,
    pushState,
    dismissWhatsNew,
    dismissInstallBanner,
    applyUpdateNow,
    triggerInstallPrompt,
    enablePushNotifications,
  };
}
