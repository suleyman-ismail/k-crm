import {
  Archive,
  Bell,
  BookOpenText,
  CalendarDays,
  CloudOff,
  CloudUpload,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import { GENERAL_CHAT_ID } from '@/domain/constants';
import { countTotalUnreadCustomerEmails } from '@/domain/customerEmails';
import { countUnreadPendingInboundEmails } from '@/domain/inboundEmail';
import { canWrite, getUnreadCustomerChatCount } from '@/domain/permissions';
import { isArchivedCustomer, isDeletedCustomer } from '@/domain/stages';
import type { WorkspaceSectionId } from '@/domain/workspaceTabs';
import { useCrmStore } from '@/store/useCrmStore';

const PRIMARY_NAV_ITEMS: Array<{
  id: Exclude<WorkspaceSectionId, 'settings'>;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Pano', icon: LayoutDashboard },
  { id: 'customers', label: 'Müşteriler', icon: Users },
  { id: 'inbox', label: 'Genel Mailler', icon: Inbox },
  { id: 'calendar', label: 'Takvim & Görevler', icon: CalendarDays },
  { id: 'journal', label: 'Yönetim Günlüğü', icon: BookOpenText },
  { id: 'archive', label: 'Arşiv', icon: Archive },
  { id: 'trash', label: 'Silinenler', icon: Trash2 },
];

export function DesktopSidebar() {
  const sidebarCollapsed = useCrmStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useCrmStore((s) => s.toggleSidebarCollapsed);
  const activeWorkspaceTabId = useCrmStore((s) => s.activeWorkspaceTabId);
  const setActiveTab = useCrmStore((s) => s.setActiveTab);
  const setNewCustomerModalOpen = useCrmStore((s) => s.setNewCustomerModalOpen);
  const setGeneralChatOpen = useCrmStore((s) => s.setGeneralChatOpen);
  const generalChatOpen = useCrmStore((s) => s.generalChatOpen);
  const setNotificationsDrawerOpen = useCrmStore((s) => s.setNotificationsDrawerOpen);
  const setQuickSearchOpen = useCrmStore((s) => s.setQuickSearchOpen);
  const darkMode = useCrmStore((s) => s.darkMode);
  const toggleDarkMode = useCrmStore((s) => s.toggleDarkMode);
  const syncing = useCrmStore((s) => s.syncing);
  const isOnline = useCrmStore((s) => s.isOnline);
  const pendingSyncCount = useCrmStore((s) => s.pendingSyncCount);
  const hydrate = useCrmStore((s) => s.hydrate);
  const flushPendingQueue = useCrmStore((s) => s.flushPendingQueue);
  const user = useCrmStore((s) => s.user);
  const customerMessages = useCrmStore((s) => s.customerMessages);
  const notifications = useCrmStore((s) => s.notifications);
  const tasks = useCrmStore((s) => s.tasks);
  const inboundEmails = useCrmStore((s) => s.inboundEmails);
  const inboundReadIds = useCrmStore((s) => s.inboundReadIds);
  const customers = useCrmStore((s) => s.customers);
  const customerEmails = useCrmStore((s) => s.customerEmails);
  const emailReadAtByCustomer = useCrmStore((s) => s.emailReadAtByCustomer);
  const emailReadIds = useCrmStore((s) => s.emailReadIds);
  const emailUnreadIds = useCrmStore((s) => s.emailUnreadIds);

  const writable = canWrite(user);
  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const unreadGeneralChat = getUnreadCustomerChatCount(customerMessages, GENERAL_CHAT_ID, user?.id);
  const myOpenTasks = tasks.filter((t) => !t.completed && t.assignedTo === user?.id).length;
  const unreadInboxCount = countUnreadPendingInboundEmails(inboundEmails, inboundReadIds);
  const archivedCount = customers.filter((c) => isArchivedCustomer(c)).length;
  const trashCount = customers.filter((c) => isDeletedCustomer(c)).length;
  const activeCustomersForMail = customers.filter((c) => !isDeletedCustomer(c));
  const unreadCustomerEmailsCount = countTotalUnreadCustomerEmails(
    activeCustomersForMail,
    customerEmails,
    emailReadAtByCustomer,
    emailReadIds,
    emailUnreadIds,
  );
  const settingsActive = activeWorkspaceTabId === 'section:settings';

  return (
    <aside
      aria-label="Sol araç çubuğu"
      className={`sticky top-0 z-30 hidden h-dvh shrink-0 flex-col border-e border-zinc-800 bg-[#1D1D1D] text-white transition-[width] duration-150 lg:flex ${
        sidebarCollapsed ? 'w-16' : 'w-56'
      }`}
    >
      {/* Brand + Collapse Toggle */}
      <div
        className={`flex shrink-0 border-b border-zinc-800 ${
          sidebarCollapsed
            ? 'flex-col items-center gap-2 py-2.5'
            : 'h-14 items-center justify-between gap-2 px-3'
        }`}
      >
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          aria-label="K CRM Ana Panoya Dön"
          title="K CRM"
          className="flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-[#F39211]"
        >
          <img
            src="./icon-192.png"
            alt="K CRM"
            className="h-8 w-8 shrink-0 rounded-lg ring-1 ring-[#F39211]/60"
          />
          {!sidebarCollapsed && (
            <div className="min-w-0 text-start leading-tight">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-sm font-extrabold tracking-tight text-white">K CRM</span>
                <span className="rounded bg-[#F39211] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#1D1D1D]">
                  B2B
                </span>
              </div>
              <p className="truncate text-[11px] text-zinc-400">Kadnar Group</p>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          aria-expanded={!sidebarCollapsed}
          aria-label={sidebarCollapsed ? 'Sol menüyü genişlet' : 'Sol menüyü daralt'}
          title={sidebarCollapsed ? 'Sol menüyü genişlet' : 'Sol menüyü daralt'}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-2 focus-visible:outline-[#F39211]"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Primary CTA */}
      {writable && (
        <div className={`shrink-0 p-2.5 ${sidebarCollapsed ? 'flex justify-center' : ''}`}>
          <button
            type="button"
            onClick={() => setNewCustomerModalOpen(true)}
            aria-label="Yeni müşteri ekle"
            title="Yeni Müşteri"
            className={`kcrm-orange-btn inline-flex h-10 items-center justify-center gap-1.5 rounded-xl text-sm shadow-xs transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F39211] ${
              sidebarCollapsed ? 'w-10 px-0' : 'w-full px-3'
            }`}
          >
            <Plus className="h-4 w-4 shrink-0 stroke-[2.6]" aria-hidden="true" />
            {!sidebarCollapsed && <span className="truncate">Yeni Müşteri</span>}
          </button>
        </div>
      )}

      {/* Main Navigation */}
      <nav
        aria-label="Masaüstü ana menü"
        className={`kcrm-no-scrollbar flex-1 space-y-1 overflow-y-auto px-2 pb-2 ${
          writable ? '' : 'pt-2'
        }`}
      >
        {PRIMARY_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeWorkspaceTabId === `section:${item.id}`;
          const badgeCount =
            item.id === 'inbox'
              ? unreadInboxCount
              : item.id === 'customers'
                ? unreadCustomerEmailsCount
                : item.id === 'calendar'
                  ? myOpenTasks
                  : item.id === 'archive'
                    ? archivedCount
                    : item.id === 'trash'
                      ? trashCount
                      : 0;
          const isUnreadMailItem =
            (item.id === 'inbox' || item.id === 'customers') && badgeCount > 0;
          const badgeClass = isUnreadMailItem
            ? 'bg-sky-600 text-white'
            : 'bg-zinc-700 text-zinc-100';

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={`Masaüstü menü: ${item.label}${badgeCount > 0 ? ` (${badgeCount}${isUnreadMailItem ? ' okunmamış e-posta' : ''})` : ''}`}
              title={
                isUnreadMailItem ? `${item.label} · ${badgeCount} okunmamış e-posta` : item.label
              }
              className={`relative flex h-10 w-full items-center rounded-xl text-sm transition focus-visible:outline-2 focus-visible:outline-[#F39211] ${
                sidebarCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
              } ${
                isActive
                  ? 'bg-zinc-800/95 font-semibold text-white before:absolute before:inset-y-1.5 before:start-0 before:w-1 before:rounded-e-full before:bg-[#F39211]'
                  : isUnreadMailItem
                    ? 'font-bold text-white hover:bg-zinc-800/80 hover:text-white'
                    : 'font-semibold text-zinc-300 hover:bg-zinc-800/70 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-[#F39211]' : isUnreadMailItem ? 'text-sky-400' : ''
                }`}
                aria-hidden="true"
              />
              {!sidebarCollapsed && (
                <span className="min-w-0 flex-1 truncate text-start">{item.label}</span>
              )}
              {badgeCount > 0 && !sidebarCollapsed && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${badgeClass}`}
                >
                  {badgeCount > 99 ? '99+' : badgeCount}
                </span>
              )}
              {badgeCount > 0 && sidebarCollapsed && (
                <span
                  aria-hidden="true"
                  className={`absolute end-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[9px] font-extrabold leading-none ring-2 ring-[#1D1D1D] ${badgeClass}`}
                >
                  {badgeCount > 9 ? '9+' : badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Utilities */}
      <div className="mt-auto shrink-0 space-y-1 border-t border-zinc-800 p-2">
        {(!isOnline || pendingSyncCount > 0) && (
          <button
            type="button"
            onClick={() => void flushPendingQueue()}
            aria-label={
              !isOnline
                ? `Çevrimdışı (${pendingSyncCount} bekleyen kayıt)`
                : `${pendingSyncCount} değişiklik Drive'a kaydediliyor`
            }
            title={
              !isOnline
                ? 'İnternet gelince değişiklikler otomatik gönderilir'
                : 'Değişiklikler Google Drive’a kaydediliyor'
            }
            className={`flex h-9 w-full items-center rounded-xl text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-[#F39211] ${
              sidebarCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
            } ${
              !isOnline
                ? 'bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                : 'bg-[#F39211]/20 text-[#F5A336] hover:bg-[#F39211]/30'
            }`}
          >
            {!isOnline ? (
              <CloudOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CloudUpload className="h-4 w-4 shrink-0 animate-pulse" aria-hidden="true" />
            )}
            {!sidebarCollapsed && (
              <span className="truncate">
                {!isOnline ? 'Çevrimdışı' : 'Kaydediliyor'}
                {pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => setQuickSearchOpen(true)}
          aria-label="Hızlı arama aç (Ctrl+F)"
          title="Hızlı arama (Ctrl+F / ⌘F)"
          className={`flex h-9 w-full items-center rounded-xl text-xs font-semibold text-zinc-300 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-2 focus-visible:outline-[#F39211] ${
            sidebarCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
          }`}
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!sidebarCollapsed && (
            <>
              <span className="flex-1 truncate text-start">Hızlı Arama</span>
              <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1 py-0.5 text-[10px] font-semibold text-zinc-400">
                ⌘F
              </kbd>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setGeneralChatOpen(true)}
          aria-label={`Genel Ekip Sohbeti (${unreadGeneralChat} okunmamış)`}
          title="Genel Ekip Sohbeti"
          className={`relative flex h-9 w-full items-center rounded-xl text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#F39211] ${
            sidebarCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
          } ${
            generalChatOpen
              ? 'bg-zinc-800 text-white ring-1 ring-[#F39211]/70'
              : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
          }`}
        >
          <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!sidebarCollapsed && <span className="flex-1 truncate text-start">Ekip Sohbeti</span>}
          {unreadGeneralChat > 0 && !sidebarCollapsed && (
            <span className="rounded-full bg-[#F39211] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#1D1D1D]">
              {unreadGeneralChat > 9 ? '9+' : unreadGeneralChat}
            </span>
          )}
          {unreadGeneralChat > 0 && sidebarCollapsed && (
            <span
              aria-hidden="true"
              className="absolute end-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#F39211] px-1 text-[9px] font-extrabold leading-none text-[#1D1D1D]"
            >
              {unreadGeneralChat > 9 ? '9+' : unreadGeneralChat}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setNotificationsDrawerOpen(true)}
          aria-label={`Bildirimler (${unreadNotifs} okunmamış)`}
          title="Bildirimler"
          className={`relative flex h-9 w-full items-center rounded-xl text-xs font-semibold text-zinc-300 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-2 focus-visible:outline-[#F39211] ${
            sidebarCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
          }`}
        >
          <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!sidebarCollapsed && <span className="flex-1 truncate text-start">Bildirimler</span>}
          {unreadNotifs > 0 && !sidebarCollapsed && (
            <span className="rounded-full bg-[#F39211] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#1D1D1D]">
              {unreadNotifs > 9 ? '9+' : unreadNotifs}
            </span>
          )}
          {unreadNotifs > 0 && sidebarCollapsed && (
            <span
              aria-hidden="true"
              className="absolute end-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#F39211] px-1 text-[9px] font-extrabold leading-none text-[#1D1D1D]"
            >
              {unreadNotifs > 9 ? '9+' : unreadNotifs}
            </span>
          )}
        </button>

        <div
          className={
            sidebarCollapsed
              ? 'flex flex-col items-center gap-1.5 pt-1'
              : 'flex flex-row gap-1.5 pt-0.5'
          }
        >
          <button
            type="button"
            onClick={() => void hydrate(true)}
            aria-label="Verileri yenile"
            title="Verileri Yenile"
            className={`flex h-9 items-center justify-center gap-1.5 rounded-xl bg-zinc-800/50 text-xs font-semibold text-zinc-300 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-2 focus-visible:outline-[#F39211] ${
              sidebarCollapsed ? 'w-9' : 'flex-1'
            }`}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 text-[#F39211] ${syncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {!sidebarCollapsed && <span className="truncate">{syncing ? 'Yenileniyor' : 'Yenile'}</span>}
          </button>

          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? 'Açık temaya geç' : 'Koyu temaya geç'}
            title={darkMode ? 'Açık Tema' : 'Koyu Tema'}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-xl bg-zinc-800/50 text-xs font-semibold text-zinc-300 transition hover:bg-zinc-800 hover:text-white focus-visible:outline-2 focus-visible:outline-[#F39211] ${
              sidebarCollapsed ? 'w-9' : 'flex-1'
            }`}
          >
            {darkMode ? (
              <Sun className="h-3.5 w-3.5 shrink-0 text-[#F39211]" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5 shrink-0 text-zinc-300" aria-hidden="true" />
            )}
            {!sidebarCollapsed && <span className="truncate">{darkMode ? 'Açık' : 'Koyu'}</span>}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          aria-current={settingsActive ? 'page' : undefined}
          aria-label="Ayarlar ve Ekip Yönetimi"
          title={user ? `${user.fullName} · Ayarlar & Ekip` : 'Ayarlar & Ekip Yönetimi'}
          className={`relative mt-1 flex w-full items-center rounded-xl py-2 text-start transition focus-visible:outline-2 focus-visible:outline-[#F39211] ${
            sidebarCollapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
          } ${
            settingsActive
              ? 'bg-zinc-800/95 text-white before:absolute before:inset-y-1.5 before:start-0 before:w-1 before:rounded-e-full before:bg-[#F39211]'
              : 'text-zinc-200 hover:bg-zinc-800/70'
          }`}
        >
          <span
            aria-hidden="true"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
              settingsActive ? 'bg-[#F39211] text-[#1D1D1D]' : 'bg-zinc-700 text-white'
            }`}
          >
            {(user?.fullName?.trim()?.[0] ?? 'A').toUpperCase()}
          </span>
          {!sidebarCollapsed && (
            <>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-xs font-bold text-white">
                  {user?.fullName?.split(' ')[0] ?? 'Profil'}
                </p>
                <p className="truncate text-[10px] text-zinc-400">Ayarlar &amp; Ekip</p>
              </div>
              <Settings className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
