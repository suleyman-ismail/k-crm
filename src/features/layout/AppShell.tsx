import type { ReactNode } from 'react';
import {
  Bell,
  BookOpenText,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { useCrmStore, type ActiveTab } from '@/store/useCrmStore';

interface AppShellProps {
  children: ReactNode;
}

const DESKTOP_NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Pano', icon: LayoutDashboard },
  { id: 'customers', label: 'Müşteriler', icon: Users },
  { id: 'tasks', label: 'Görevler', icon: CheckSquare },
  { id: 'calendar', label: 'Takvim', icon: CalendarDays },
  { id: 'journal', label: 'Günlük', icon: BookOpenText },
];

const MOBILE_NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Pano', icon: LayoutDashboard },
  { id: 'customers', label: 'Müşteriler', icon: Users },
  { id: 'calendar', label: 'Takvim', icon: CalendarDays },
  { id: 'journal', label: 'Günlük', icon: BookOpenText },
];

export function AppShell({ children }: AppShellProps) {
  const activeTab = useCrmStore((s) => s.activeTab);
  const setActiveTab = useCrmStore((s) => s.setActiveTab);
  const setNewCustomerModalOpen = useCrmStore((s) => s.setNewCustomerModalOpen);
  const setNotificationsDrawerOpen = useCrmStore((s) => s.setNotificationsDrawerOpen);
  const darkMode = useCrmStore((s) => s.darkMode);
  const toggleDarkMode = useCrmStore((s) => s.toggleDarkMode);
  const syncing = useCrmStore((s) => s.syncing);
  const hydrate = useCrmStore((s) => s.hydrate);
  const user = useCrmStore((s) => s.user);
  const notifications = useCrmStore((s) => s.notifications);
  const tasks = useCrmStore((s) => s.tasks);

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const myOpenTasks = tasks.filter((t) => !t.completed && t.assignedTo === user?.id).length;

  return (
    <div className="min-h-dvh bg-[#F5F6F8] text-zinc-900 dark:bg-[#0D0E10] dark:text-zinc-100">
      {/* Compact Top App Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-[#1D1D1D] text-white dark:border-zinc-800">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            aria-label="K CRM Ana Panoya Dön"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-[#F39211]"
          >
            <img
              src="./icon-192.png"
              alt="K CRM"
              className="h-9 w-9 rounded-lg ring-1 ring-[#F39211]/60"
            />
            <div className="text-start leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-extrabold tracking-tight text-white">K CRM</span>
                <span className="rounded bg-[#F39211] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#1D1D1D]">
                  B2B
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">Kadnar Group</p>
            </div>
          </button>

          {/* Desktop Navigation Bar */}
          <nav aria-label="Masaüstü ana menü" className="hidden items-center gap-1 lg:flex">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-label={`Masaüstü menü: ${item.label}`}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#F39211] text-[#1D1D1D]'
                      : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                  {item.id === 'tasks' && myOpenTasks > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                        isActive ? 'bg-[#1D1D1D] text-[#F39211]' : 'bg-[#F39211] text-[#1D1D1D]'
                      }`}
                    >
                      {myOpenTasks}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setNewCustomerModalOpen(true)}
              aria-label="Masaüstü yeni müşteri ekle"
              className="ms-2 inline-flex items-center gap-1.5 rounded-xl border border-[#F39211] px-3.5 py-2 text-sm font-semibold text-[#F39211] transition hover:bg-[#F39211] hover:text-[#1D1D1D]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Yeni Müşteri
            </button>
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void hydrate(true)}
              aria-label="Verileri yenile"
              title="Verileri yenile"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800 hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin text-[#F39211]' : ''}`} />
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Açık temaya geç' : 'Koyu temaya geç'}
              title={darkMode ? 'Açık tema' : 'Koyu tema'}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800 hover:text-white"
            >
              {darkMode ? <Sun className="h-4 w-4 text-[#F39211]" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setNotificationsDrawerOpen(true)}
              aria-label={`Bildirimler (${unreadNotifs} okunmamış)`}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800 hover:text-white"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifs > 0 && (
                <span className="absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F39211] px-1 text-[10px] font-extrabold text-[#1D1D1D]">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              aria-label="Ayarlar ve Ekip Yönetimi"
              title={user ? `${user.fullName} · Ayarlar` : 'Ayarlar'}
              className={`flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-semibold transition ${
                activeTab === 'settings'
                  ? 'bg-[#F39211] text-[#1D1D1D]'
                  : 'text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline max-w-28 truncate">
                {user?.fullName?.split(' ')[0] ?? 'Ayarlar'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area (generous bottom clearance for mobile bottom bar + centered FAB) */}
      <main className="mx-auto w-full max-w-7xl px-3 pt-4 pb-32 sm:px-6 lg:pb-10">
        {children}
      </main>

      {/* Fixed Bottom Quick-Access Bar (Mobile & Tablet, centered + FAB) */}
      <nav
        aria-label="Mobil alt hızlı erişim menüsü"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 backdrop-blur pb-safe dark:border-zinc-800 dark:bg-[#16171A]/95 lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-2 pt-1.5 pb-1">
          {MOBILE_NAV_ITEMS.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-label={`Alt menü: ${item.label}`}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'kcrm-orange-text'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {/* Centered Prominent + Add New Customer Button */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setNewCustomerModalOpen(true)}
              aria-label="Hızlı Yeni Müşteri Ekle"
              className="kcrm-orange-btn -mt-6 flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg ring-4 ring-white transition active:scale-95 dark:ring-[#16171A]"
            >
              <Plus className="h-7 w-7 stroke-[2.75]" />
            </button>
          </div>

          {MOBILE_NAV_ITEMS.slice(2).map((item) => {
            const Icon = item.icon;
            const active =
              activeTab === item.id || (item.id === 'calendar' && activeTab === 'tasks');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-label={`Alt menü: ${item.label}`}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'kcrm-orange-text'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
