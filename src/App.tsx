import { useEffect, useState } from 'react';
import { CustomerQuickModal } from '@/components/ui/CustomerQuickModal/CustomerQuickModal';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary/ErrorBoundary';
import { InboundEmailInboxModal } from '@/components/ui/InboundEmailInboxModal/InboundEmailInboxModal';
import { InstallAppBanner } from '@/components/ui/InstallAppBanner/InstallAppBanner';
import { NotificationsDrawer } from '@/components/ui/NotificationsDrawer/NotificationsDrawer';
import { QuickSearchModal } from '@/components/ui/QuickSearchModal/QuickSearchModal';
import { ToastStack } from '@/components/ui/ToastStack/ToastStack';
import { WhatsNewModal } from '@/components/ui/WhatsNewModal/WhatsNewModal';
import { getConfiguredApiUrl } from '@/data/apiClient';
import { LoginScreen } from '@/features/auth/LoginScreen';
import { CalendarView } from '@/features/calendar/CalendarView';
import { CustomerDetailView } from '@/features/customers/CustomerDetailView';
import { CustomersListView } from '@/features/customers/CustomersListView';
import { ExcelImportModal } from '@/features/customers/ExcelImportModal';
import { NewCustomerModal } from '@/features/customers/NewCustomerModal';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { JournalView } from '@/features/journal/JournalView';
import { AppShell } from '@/features/layout/AppShell';
import { AdminSettingsView } from '@/features/settings/AdminSettingsView';
import { useAppBackNavigation } from '@/hooks/useAppBackNavigation';
import { usePwaUpdates } from '@/hooks/usePwaUpdates';
import { useCrmStore } from '@/store/useCrmStore';

export function App() {
  const initialized = useCrmStore((s) => s.initialized);
  const loading = useCrmStore((s) => s.loading);
  const darkMode = useCrmStore((s) => s.darkMode);
  const user = useCrmStore((s) => s.user);
  const activeTab = useCrmStore((s) => s.activeTab);
  const selectedCustomerId = useCrmStore((s) => s.selectedCustomerId);
  const customerViewMode = useCrmStore((s) => s.customerViewMode);
  const customers = useCrmStore((s) => s.customers);
  const newCustomerModalOpen = useCrmStore((s) => s.newCustomerModalOpen);
  const setNewCustomerModalOpen = useCrmStore((s) => s.setNewCustomerModalOpen);
  const openCustomer = useCrmStore((s) => s.openCustomer);
  const expandCustomerToPage = useCrmStore((s) => s.expandCustomerToPage);
  const closeCustomer = useCrmStore((s) => s.closeCustomer);
  const setActiveTab = useCrmStore((s) => s.setActiveTab);
  const setQuickSearchOpen = useCrmStore((s) => s.setQuickSearchOpen);
  const setOnlineStatus = useCrmStore((s) => s.setOnlineStatus);
  const flushPendingQueue = useCrmStore((s) => s.flushPendingQueue);
  const vapidPublicKey = useCrmStore((s) => s.vapidPublicKey);
  const hydrate = useCrmStore((s) => s.hydrate);

  const [excelImportOpen, setExcelImportOpen] = useState(false);

  const pwa = usePwaUpdates(vapidPublicKey);

  useAppBackNavigation({
    enabled: Boolean(user),
    excelImportOpen,
    closeExcelImport: () => setExcelImportOpen(false),
    whatsNewOpen: Boolean(pwa.whatsNewRelease),
    dismissWhatsNew: pwa.dismissWhatsNew,
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Global Cmd/Ctrl + K Quick Search shortcut
  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen(!useCrmStore.getState().quickSearchOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user, setQuickSearchOpen]);

  // Online / Offline listeners for automatic background queue flushing
  useEffect(() => {
    const handleOnline = () => setOnlineStatus(true);
    const handleOffline = () => setOnlineStatus(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setOnlineStatus]);

  // Visibility-aware smart delta polling: pauses completely when tab is hidden, syncs instantly on return
  useEffect(() => {
    if (!user || !getConfiguredApiUrl()) return;
    let timer: number | null = null;

    const startPolling = () => {
      if (timer !== null) return;
      timer = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void hydrate(true);
        }
      }, 20000);
    };

    const stopPolling = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void flushPendingQueue().then(() => hydrate(true));
        startPolling();
      } else {
        stopPolling();
      }
    };

    if (document.visibilityState === 'visible') {
      startPolling();
    }
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [user, hydrate, flushPendingQueue]);

  // Handle Service Worker deep-link navigation when user taps a phone Push notification
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onSwMsg = (event: MessageEvent) => {
      const route = event.data?.route as string | undefined;
      if (event.data?.type !== 'NAVIGATE' || !route) return;
      if (route.startsWith('/customer/')) {
        const [p, q] = route.split('?');
        openCustomer(
          p.replace('/customer/', ''),
          q?.includes('chat=1'),
          q?.includes('tab=tasks')
            ? 'tasks'
            : q?.includes('tab=emails')
              ? 'emails'
              : q?.includes('tab=client_files')
                ? 'client_files'
                : 'notes',
        );
      } else if (route === '/inbound-inbox') {
        useCrmStore.getState().setInboundInboxOpen(true);
      } else if (route === '/tasks') {
        setActiveTab('tasks');
      } else if (route === '/calendar') {
        setActiveTab('calendar');
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMsg);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMsg);
  }, [openCustomer, setActiveTab]);

  if (!initialized || (loading && !user)) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#1D1D1D] text-white">
        <img src="./icon-192.png" alt="K CRM" className="h-16 w-16 rounded-2xl animate-pulse" />
        <p className="mt-3 text-xs font-semibold tracking-wider text-[#F39211]">
          K CRM Yükleniyor...
        </p>
      </div>
    );
  }

  const installBanner = (
    <InstallAppBanner
      visible={pwa.canShowInstallBanner}
      canNativeInstall={Boolean(pwa.installPrompt)}
      isIos={pwa.isIos}
      onInstall={pwa.triggerInstallPrompt}
      onDismiss={pwa.dismissInstallBanner}
    />
  );

  if (!user) {
    return (
      <ErrorBoundary>
        {installBanner}
        <LoginScreen />
        <ToastStack />
      </ErrorBoundary>
    );
  }

  const activeCustomer = selectedCustomerId
    ? customers.find((c) => c.id === selectedCustomerId) ?? null
    : null;

  return (
    <ErrorBoundary>
      {installBanner}
      <WhatsNewModal
        release={pwa.whatsNewRelease}
        updateReady={pwa.updateReady}
        onDismiss={pwa.dismissWhatsNew}
        onDismissBanner={pwa.dismissUpdateBanner}
        onApplyUpdate={() => void pwa.applyUpdateNow()}
      />

      <AppShell>
        {activeCustomer && customerViewMode === 'page' ? (
          <CustomerDetailView customer={activeCustomer} mode="page" />
        ) : activeTab === 'dashboard' ? (
          <DashboardView onOpenExcelImport={() => setExcelImportOpen(true)} />
        ) : activeTab === 'customers' ? (
          <CustomersListView onOpenExcelImport={() => setExcelImportOpen(true)} />
        ) : activeTab === 'tasks' ? (
          <CalendarView initialSection="tasks" />
        ) : activeTab === 'calendar' ? (
          <CalendarView initialSection="calendar" />
        ) : activeTab === 'journal' ? (
          <JournalView />
        ) : (
          <AdminSettingsView
            pushState={pwa.pushState}
            canInstallPwa={Boolean(pwa.installPrompt)}
            onEnablePush={pwa.enablePushNotifications}
            onInstallPwa={pwa.triggerInstallPrompt}
          />
        )}
      </AppShell>

      <CustomerQuickModal
        customer={activeCustomer}
        open={Boolean(activeCustomer && customerViewMode === 'modal')}
        onClose={closeCustomer}
        onExpandToPage={expandCustomerToPage}
      />
      <NewCustomerModal
        open={newCustomerModalOpen}
        onClose={() => setNewCustomerModalOpen(false)}
      />
      <ExcelImportModal open={excelImportOpen} onClose={() => setExcelImportOpen(false)} />
      <InboundEmailInboxModal />
      <QuickSearchModal />
      <NotificationsDrawer />
      <ToastStack />
    </ErrorBoundary>
  );
}
export default App;
