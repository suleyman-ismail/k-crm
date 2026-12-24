import { useEffect, useMemo, useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  BookOpenText,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ClockAlert,
  FileX2,
  Globe2,
  Inbox,
  MessageCircle,
  Paperclip,
  Phone,
  Pin,
  Plus,
  TrendingUp,
  UserX,
  Users,
} from 'lucide-react';
import {
  CustomerTagChips,
  CustomerTagContextMenu,
} from '@/components/ui/CustomerTagPicker/CustomerTagPicker';
import { DashboardCharts } from '@/components/ui/DashboardCharts/DashboardCharts';
import { PinnedCustomerSquareGrid } from '@/components/ui/PinnedCustomerSquareGrid/PinnedCustomerSquareGrid';
import {
  CALENDAR_TYPE_META,
  getCustomerCardColorMeta,
  getStageDef,
  ROLE_LABELS,
} from '@/domain/constants';
import {
  computeLossAnalytics,
  getActivePipelineStages,
  isActiveListCustomer,
  isActivePipelineStage,
  isDeletedCustomer,
  isLostStage,
  isPassiveStage,
  isWonStage,
} from '@/domain/stages';
import { findStaleQuoteCustomers, STALE_QUOTE_DAYS } from '@/domain/staleQuotes';
import {
  classifyInboundEmail,
  countPendingInboundEmails,
  countUnreadPendingInboundEmails,
} from '@/domain/inboundEmail';
import { buildWhatsAppUrl, calculatePricingSummary, formatMoney } from '@/domain/pricing';
import { canViewCosts, canWrite } from '@/domain/permissions';
import { useCrmStore } from '@/store/useCrmStore';

export function DashboardView() {
  const user = useCrmStore((s) => s.user);
  const users = useCrmStore((s) => s.users);
  const allCustomers = useCrmStore((s) => s.customers);
  const customers = allCustomers.filter((c) => !isDeletedCustomer(c));
  const activeListCustomers = useMemo(
    () => customers.filter((c) => isActiveListCustomer(c)),
    [customers],
  );
  const customerTags = useCrmStore((s) => s.customerTags);
  const workspaceItems = useCrmStore((s) => s.workspaceItems);
  const customerMessages = useCrmStore((s) => s.customerMessages);
  const customerEmails = useCrmStore((s) => s.customerEmails);
  const emailReadAtByCustomer = useCrmStore((s) => s.emailReadAtByCustomer);
  const emailReadIds = useCrmStore((s) => s.emailReadIds);
  const emailUnreadIds = useCrmStore((s) => s.emailUnreadIds);
  const activityLogs = useCrmStore((s) => s.activityLogs);
  const pricingItems = useCrmStore((s) => s.pricingItems);
  const tasks = useCrmStore((s) => s.tasks);
  const calendarEvents = useCrmStore((s) => s.calendarEvents);
  const managementJournal = useCrmStore((s) => s.managementJournal);
  const inboundEmails = useCrmStore((s) => s.inboundEmails);
  const inboundReadIds = useCrmStore((s) => s.inboundReadIds);
  const setInboundInboxOpen = useCrmStore((s) => s.setInboundInboxOpen);
  const openCustomer = useCrmStore((s) => s.openCustomer);
  const updateCustomerTags = useCrmStore((s) => s.updateCustomerTags);
  const updateCustomerCardColor = useCrmStore((s) => s.updateCustomerCardColor);
  const toggleCustomerPin = useCrmStore((s) => s.toggleCustomerPin);
  const createCustomerTag = useCrmStore((s) => s.createCustomerTag);
  const deleteCustomerTag = useCrmStore((s) => s.deleteCustomerTag);
  const setActiveTab = useCrmStore((s) => s.setActiveTab);
  const setNewCustomerModalOpen = useCrmStore((s) => s.setNewCustomerModalOpen);

  const allowCosts = canViewCosts(user);
  const writable = canWrite(user);

  const [tagMenuTarget, setTagMenuTarget] = useState<{
    customerId: string;
    anchor: { x: number; y: number };
  } | null>(null);
  const [analyticsExpanded, setAnalyticsExpanded] = useState<boolean>(() => {
    try {
      return localStorage.getItem('kcrm_dashboard_analytics_open') === '1';
    } catch {
      return false;
    }
  });

  const toggleAnalytics = () => {
    setAnalyticsExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('kcrm_dashboard_analytics_open', next ? '1' : '0');
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };
  const longPressTimerRef = useRef<number | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickUntilRef = useRef<number>(0);

  const cancelLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressOriginRef.current = null;
  };

  useEffect(() => cancelLongPress, []);

  const handleRecentContextMenu = (e: MouseEvent, customerId: string) => {
    if (!writable) return;
    e.preventDefault();
    cancelLongPress();
    setTagMenuTarget({ customerId, anchor: { x: e.clientX, y: e.clientY } });
  };

  const handleRecentTouchStart = (e: TouchEvent, customerId: string) => {
    if (!writable || e.touches.length !== 1) return;
    cancelLongPress();
    const touch = e.touches[0];
    const x = touch.clientX;
    const y = touch.clientY;
    longPressOriginRef.current = { x, y };
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      longPressOriginRef.current = null;
      suppressClickUntilRef.current = Date.now() + 500;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(15);
      }
      setTagMenuTarget({ customerId, anchor: { x, y } });
    }, 450);
  };

  const handleRecentTouchMove = (e: TouchEvent) => {
    if (longPressTimerRef.current === null || !longPressOriginRef.current || e.touches.length !== 1) {
      return;
    }
    const touch = e.touches[0];
    if (Math.hypot(touch.clientX - longPressOriginRef.current.x, touch.clientY - longPressOriginRef.current.y) > 10) {
      cancelLongPress();
    }
  };

  const tagMenuCustomer = useMemo(
    () => (tagMenuTarget ? customers.find((c) => c.id === tagMenuTarget.customerId) ?? null : null),
    [customers, tagMenuTarget],
  );

  const pinnedCustomers = useMemo(
    () =>
      [...activeListCustomers.filter((c) => c.pinned)].sort((a, b) =>
        (b.pinnedAt || b.updatedAt).localeCompare(a.pinnedAt || a.updatedAt),
      ),
    [activeListCustomers],
  );

  const activeDeals = activeListCustomers.filter((c) => isActivePipelineStage(c.stage));
  const passiveCount = customers.filter((c) => isPassiveStage(c.stage)).length;
  const wonCustomerIds = new Set(
    customers.filter((c) => isWonStage(c.stage)).map((c) => c.id),
  );
  const lossAnalytics = computeLossAnalytics(customers);
  const wonSummary = calculatePricingSummary(
    pricingItems.filter((p) => wonCustomerIds.has(p.customerId)),
    allowCosts,
  );
  const openTasks = tasks.filter((t) => !t.completed);
  const todayIso = new Date().toISOString().slice(0, 10);
  const upcomingEvents = [...calendarEvents]
    .filter((e) => e.startAt >= todayIso)
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .slice(0, 5);

  const stageCounts = getActivePipelineStages(true).map((st) => ({
    ...st,
    count: activeListCustomers.filter((c) => c.stage === st.id).length,
  }));
  const maxStageCount = Math.max(1, ...stageCounts.map((s) => s.count));

  const countryMap = new Map<string, number>();
  for (const c of customers) {
    countryMap.set(c.country || 'Diğer', (countryMap.get(c.country || 'Diğer') ?? 0) + 1);
  }
  const topCountries = [...countryMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const openDecisions = managementJournal.flatMap((j) =>
    j.decisions.filter((d) => d.status !== 'done').map((d) => ({ ...d, journalTitle: j.title })),
  );

  const staleQuotes = useMemo(
    () =>
      findStaleQuoteCustomers({
        customers,
        activityLogs,
        customerMessages,
        workspaceItems,
      }),
    [customers, activityLogs, customerMessages, workspaceItems],
  );

  const pendingInboundCount = useMemo(
    () => countPendingInboundEmails(inboundEmails),
    [inboundEmails],
  );
  const unreadPendingInboundCount = useMemo(
    () => countUnreadPendingInboundEmails(inboundEmails, inboundReadIds),
    [inboundEmails, inboundReadIds],
  );
  const pendingInboundPreview = useMemo(
    () =>
      [...inboundEmails]
        .filter(
          (item) =>
            item.status === 'pending' &&
            !item.isSpam &&
            classifyInboundEmail(item) === 'customer',
        )
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
        .slice(0, 4),
    [inboundEmails],
  );

  return (
    <div className="space-y-5">
      {/* Compact Welcome & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white sm:text-2xl">
            Merhaba, {user?.fullName?.split(' ')[0] ?? 'Ekip'}
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Kadnar Group B2B İhracat Özeti · {customers.length} kayıtlı müşteri
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setInboundInboxOpen(true)}
            aria-label={
              unreadPendingInboundCount > 0
                ? `Genel Mailler (${unreadPendingInboundCount} okunmamış talep)`
                : `Genel Mailler (${pendingInboundCount} bekleyen talep)`
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 shadow-xs hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Inbox className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <span>Genel Mailler</span>
            {unreadPendingInboundCount > 0 ? (
              <span className="rounded-full bg-sky-600 px-1.5 py-0.2 text-[10px] font-extrabold text-white">
                {unreadPendingInboundCount}
              </span>
            ) : (
              pendingInboundCount > 0 && (
                <span className="rounded-full bg-zinc-200 px-1.5 py-0.2 text-[10px] font-extrabold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {pendingInboundCount}
                </span>
              )
            )}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="kcrm-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            <span>Aktif Süreçler</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F39211]/15 text-[#F39211]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            {activeDeals.length}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            Toplam {customers.length} firma{passiveCount > 0 ? ` · ${passiveCount} pasif` : ''}
          </p>
        </div>

        <div className="kcrm-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            <span>Onaylı Hacim</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white sm:text-2xl">
            {formatMoney(wonSummary.totalSellEur, 'EUR')}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            {allowCosts && wonSummary.marginPercent !== null
              ? `Ort. Net Marj: %${wonSummary.marginPercent}`
              : `${wonCustomerIds.size} onaylı proje`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('tasks')}
          className="kcrm-card-interactive rounded-2xl p-4 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F39211]/70"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            <span>Açık Görevler</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            {openTasks.length}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold kcrm-orange-text">
            Görevlere git &amp; ekip ataması yap →
          </p>
        </button>

        <div className="kcrm-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            <span>Yönetim Kararları</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/12 text-violet-600 dark:text-violet-400">
              <BookOpenText className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            {openDecisions.length}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            {managementJournal.length} günlük kaydı
          </p>
        </div>
      </div>

      {/* Pinned Customers Compact Square Grid on Home Dashboard */}
      {pinnedCustomers.length > 0 && (
        <PinnedCustomerSquareGrid
          customers={pinnedCustomers}
          customerTags={customerTags}
          users={users}
          currentUserId={user?.id}
          customerMessages={customerMessages}
          customerEmails={customerEmails}
          emailReadAtByCustomer={emailReadAtByCustomer}
          emailReadIds={emailReadIds}
          emailUnreadIds={emailUnreadIds}
          tasks={tasks}
          writable={writable}
          onOpenCustomer={(id, openChat, tab) => openCustomer(id, openChat, tab)}
          onTogglePin={(id) => void toggleCustomerPin(id)}
          onOpenCardMenu={(customerId, anchor) => setTagMenuTarget({ customerId, anchor })}
        />
      )}

      {/* Pending Inbound Emails Alert Card */}
      {pendingInboundPreview.length > 0 && (
        <section
          aria-label="Onay bekleyen gelen e-postalar"
          className="rounded-2xl border-2 border-sky-300 bg-sky-50/70 p-4 shadow-xs dark:border-sky-800/70 dark:bg-sky-950/25 sm:p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-600 text-white">
                <Inbox className="h-4 w-4 stroke-[2.25]" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-zinc-900 dark:text-white">
                  Onay Bekleyen Gelen E-postalar ({pendingInboundCount})
                </h2>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  Yeni e-posta taleplerini tek tıkla müşteri yapın; metin E-postalar sekmesine, ekler
                  Dosyalar&apos;a düşsün
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setInboundInboxOpen(true)}
              className="kcrm-orange-btn inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs"
            >
              <span>Genel Mailleri Aç</span>
            </button>
          </div>

          <div className="divide-y divide-sky-200/80 overflow-hidden rounded-xl border border-sky-200 bg-white dark:divide-sky-900/50 dark:border-sky-900/60 dark:bg-zinc-900">
            {pendingInboundPreview.map((mail) => {
              const isMailRead = inboundReadIds.includes(mail.id);
              return (
                <button
                  key={mail.id}
                  type="button"
                  onClick={() => setInboundInboxOpen(true)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-start transition hover:bg-sky-50/60 dark:hover:bg-sky-950/30 sm:px-4"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={`flex items-center gap-1.5 truncate text-xs sm:text-sm ${
                        isMailRead
                          ? 'font-semibold text-zinc-700 dark:text-zinc-300'
                          : 'font-extrabold text-zinc-900 dark:text-white'
                      }`}
                    >
                      {!isMailRead && (
                        <span
                          aria-label="Okunmadı"
                          className="inline-block h-2 w-2 shrink-0 rounded-full bg-sky-600 dark:bg-sky-400"
                        />
                      )}
                      <span className="truncate">{mail.subject || '(Konusuz E-posta)'}</span>
                    </p>
                    <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                      {mail.fromName ? `${mail.fromName} · ` : ''}
                      {mail.fromEmail}
                    </p>
                  </div>
                  {mail.attachments.length > 0 && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                      <Paperclip className="h-3 w-3" />
                      {mail.attachments.length} ek
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Stale Quotes Alert Card (3+ days without activity in quote_sent) */}
      {staleQuotes.length > 0 && (
        <section
          aria-label="Sessiz kalan teklifler"
          className="rounded-2xl border-2 border-amber-300 bg-amber-50/75 p-4 shadow-xs dark:border-amber-700/70 dark:bg-amber-950/25 sm:p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F39211] text-[#1D1D1D]">
                <ClockAlert className="h-4 w-4 stroke-[2.25]" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-zinc-900 dark:text-white">
                  {STALE_QUOTE_DAYS}+ Gündür Sessiz Kalan Teklifler ({staleQuotes.length})
                </h2>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  Teklif Gönderildi aşamasında {STALE_QUOTE_DAYS} günden fazla hareket görmeyen sıcak müşteriler
                </p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-amber-200/80 overflow-hidden rounded-xl border border-amber-200 bg-white dark:divide-amber-900/50 dark:border-amber-900/60 dark:bg-zinc-900">
            {staleQuotes.slice(0, 6).map(({ customer, daysSilent }) => {
              const owner = users.find((u) => u.id === customer.assignedTo);
              const followUpText = `Hello${customer.contactName ? ` ${customer.contactName}` : ''}, following up on our Kadnar Group quotation for ${customer.companyName}. Please let us know if you have any questions.`;
              return (
                <div
                  key={customer.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4"
                >
                  <button
                    type="button"
                    onClick={() => openCustomer(customer.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-start hover:opacity-85"
                  >
                    <span className="shrink-0 rounded-lg bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                      {daysSilent} gün
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-zinc-900 dark:text-white sm:text-sm">
                        {customer.companyName}
                      </p>
                      <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        {[customer.country, owner?.fullName].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {customer.phone && (
                      <a
                        href={buildWhatsAppUrl(customer.phone, followUpText)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${customer.companyName} için WhatsApp takip mesajı aç`}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Takip Et</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openCustomer(customer.id)}
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-800 hover:border-[#F39211] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      Aç
                    </button>
                  </div>
                </div>
              );
            })}
            {staleQuotes.length > 6 && (
              <div className="flex items-center justify-between bg-amber-50/50 px-3 py-2 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-200 sm:px-4">
                <span>+{staleQuotes.length - 6} sessiz teklif daha bekliyor</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('customers')}
                  className="kcrm-orange-text hover:underline"
                >
                  Tümünü Gör →
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Upcoming Calendar + Recent Customers (Daily Focus) */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 kcrm-card rounded-2xl p-4 shadow-xs  sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="inline-flex min-w-0 items-center gap-1.5 text-sm font-bold text-zinc-900 dark:text-white">
              <CalendarClock className="h-4 w-4 shrink-0 text-[#F39211]" />
              <span className="truncate">Yaklaşan Sevkiyat, Görüşme & Toplantılar</span>
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className="kcrm-orange-text shrink-0 whitespace-nowrap text-xs font-semibold hover:underline"
            >
              Takvimi Aç
            </button>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              Yaklaşan takvim kaydı yok. Takvimden yeni sevkiyat veya toplantı planlayabilirsiniz.
            </p>
          ) : (
            <div className="space-y-2">
              {upcomingEvents.map((ev) => {
                const meta = CALENDAR_TYPE_META[ev.type];
                return (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/80 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-800/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                        {ev.title}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {ev.startAt.replace('T', ' ')}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="min-w-0 kcrm-card rounded-2xl p-4 shadow-xs  sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Son Eklenen Müşteriler
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('customers')}
              className="kcrm-orange-text shrink-0 whitespace-nowrap text-xs font-semibold hover:underline"
            >
              Tümünü Gör
            </button>
          </div>
          {customers.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-xs text-zinc-500">Henüz müşteri kaydı eklenmedi.</p>
              {writable && (
                <button
                  type="button"
                  onClick={() => setNewCustomerModalOpen(true)}
                  className="kcrm-orange-btn mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                >
                  <Plus className="h-4 w-4" />
                  İlk Müşteriyi Ekle
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {customers.slice(0, 5).map((c) => {
                const st = getStageDef(c.stage);
                const colorMeta = getCustomerCardColorMeta(c.cardColor);
                const hasCustomColor = Boolean(c.cardColor && c.cardColor !== 'default');
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      if (Date.now() < suppressClickUntilRef.current) return;
                      openCustomer(c.id);
                    }}
                    onContextMenu={(e) => handleRecentContextMenu(e, c.id)}
                    onTouchStart={(e) => handleRecentTouchStart(e, c.id)}
                    onTouchMove={handleRecentTouchMove}
                    onTouchEnd={cancelLongPress}
                    onTouchCancel={cancelLongPress}
                    style={{
                      borderInlineStartColor: hasCustomColor
                        ? colorMeta.stripeColor
                        : isLostStage(c.stage)
                          ? '#E11D48'
                          : undefined,
                      WebkitTouchCallout: 'none',
                    }}
                    className={`flex w-full select-none items-center justify-between gap-2 rounded-xl border border-s-4 border-s-zinc-200 px-3 py-2.5 text-start transition hover:border-zinc-300 dark:border-s-zinc-700 dark:hover:border-zinc-600 ${
                      hasCustomColor
                        ? colorMeta.surfaceClass
                        : 'border-zinc-200/80 bg-zinc-50/50 hover:bg-white dark:border-[#2E3038] dark:bg-zinc-800/35 dark:hover:bg-zinc-800/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {hasCustomColor && (
                          <span
                            aria-hidden="true"
                            style={{ backgroundColor: colorMeta.stripeColor }}
                            className="h-2 w-2 shrink-0 rounded-full"
                          />
                        )}
                        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                          {c.companyName}
                        </p>
                        {c.pinned && (
                          <Pin
                            aria-label="Başa tutturuldu"
                            className="h-3 w-3 shrink-0 fill-[#F39211] text-[#F39211]"
                          />
                        )}
                      </div>
                      <p className="truncate text-[11px] text-zinc-600 dark:text-zinc-300">
                        {[c.contactName, c.city, c.country].filter(Boolean).join(' · ')}
                      </p>
                      {(c.tags?.length ?? 0) > 0 && (
                        <div className="mt-1">
                          <CustomerTagChips
                            tagIds={c.tags}
                            catalog={customerTags}
                            maxVisible={3}
                          />
                        </div>
                      )}
                    </div>
                    <span className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold ${st.badgeClass}`}>
                      {st.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Recharts Pipeline & Country Analytics */}
      <div data-tour="dashboard-charts">
        <DashboardCharts
          stageData={stageCounts.map((s) => ({
            id: s.id,
            label: s.shortLabel,
            count: s.count,
            color: s.dotColor,
          }))}
          countryData={topCountries.map(([country, count]) => ({ country, count }))}
          onSelectStage={() => setActiveTab('customers')}
          onSelectCountry={() => setActiveTab('customers')}
        />
      </div>

      {/* Collapsible Secondary Analytics & Team Directory */}
      <div className="space-y-3">
        <button
          type="button"
          aria-expanded={analyticsExpanded}
          onClick={toggleAnalytics}
          className="flex w-full items-center justify-between gap-3 kcrm-card-interactive rounded-2xl px-4 py-3 text-start  "
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-[#F39211] dark:bg-zinc-800">
              <BarChart3 className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-extrabold text-zinc-900 dark:text-white sm:text-sm">
                Daha Fazla Analiz &amp; Ekip Rehberi
              </span>
              <span className="block truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                Süreç dağılımı · {countryMap.size} ülke · {passiveCount} pasif · {lossAnalytics.totalLost} kayıp özeti · Ekip WhatsApp
              </span>
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
            <span>{analyticsExpanded ? 'Gizle' : 'Göster'}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${analyticsExpanded ? 'rotate-180' : ''}`}
            />
          </span>
        </button>

        {analyticsExpanded && (
          <div className="space-y-4">
            {/* Pipeline Funnel + Country Distribution */}
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="min-w-0 kcrm-card rounded-2xl p-4 shadow-xs  sm:p-5 lg:col-span-2">
                <div className="mb-3.5 flex items-center justify-between gap-2 sm:mb-4">
                  <h2 className="min-w-0 text-sm font-bold text-zinc-900 dark:text-white">
                    Satış &amp; Üretim Süreci Dağılımı
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('customers')}
                    className="kcrm-orange-text inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold hover:underline"
                  >
                    Tüm Müşteriler <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </button>
                </div>
                <div className="space-y-2 sm:space-y-2.5">
                  {stageCounts.map((st) => (
                    <div key={st.id} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-5 truncate font-medium text-zinc-700 dark:text-zinc-300 sm:col-span-4">
                        {st.label}
                      </span>
                      <div className="col-span-5 h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800 sm:col-span-6">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${st.count === 0 ? 0 : Math.max(8, (st.count / maxStageCount) * 100)}%`,
                            backgroundColor: st.dotColor,
                          }}
                        />
                      </div>
                      <span className="col-span-2 text-end font-bold text-zinc-900 dark:text-white">
                        {st.count}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Loss Summary Strip */}
                <div className="mt-4 border-t border-zinc-100 pt-3.5 dark:border-zinc-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                      Kayıp Özeti ({lossAnalytics.totalLost})
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2 py-0.5 text-rose-900 dark:bg-rose-950 dark:text-rose-200">
                        <UserX className="h-3 w-3" />
                        Kaybedilen Müşteri: {lossAnalytics.lostCustomerCount}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2 py-0.5 text-red-900 dark:bg-red-950 dark:text-red-200">
                        <FileX2 className="h-3 w-3" />
                        Kaybedilen Teklif: {lossAnalytics.lostQuoteCount}
                      </span>
                      {lossAnalytics.legacyRejectedCount > 0 && (
                        <span className="rounded-lg bg-zinc-100 px-2 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          Eski Kayıt: {lossAnalytics.legacyRejectedCount}
                        </span>
                      )}
                    </div>
                  </div>

                  {lossAnalytics.topReasons.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {lossAnalytics.topReasons.map((r) => (
                        <span
                          key={r.reason}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200/80 bg-rose-50/70 px-2 py-0.5 text-[11px] font-medium text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200"
                        >
                          <span className="max-w-44 truncate">{r.reason}</span>
                          <span className="rounded bg-rose-200/80 px-1 text-[10px] font-extrabold text-rose-950 dark:bg-rose-900 dark:text-rose-100">
                            {r.count}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="min-w-0 kcrm-card rounded-2xl p-5 shadow-xs ">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-zinc-900 dark:text-white">
                    <Globe2 className="h-4 w-4 text-[#F39211]" />
                    Ülke Dağılımı
                  </h2>
                  <span className="text-xs text-zinc-500">{countryMap.size} ülke</span>
                </div>
                {topCountries.length === 0 ? (
                  <p className="py-8 text-center text-xs text-zinc-500">
                    İlk müşterinizi eklediğinizde ülke dağılımı burada görünür.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {topCountries.map(([country, count]) => (
                      <div
                        key={country}
                        className="flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2 text-xs dark:bg-zinc-800/60"
                      >
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">{country}</span>
                        <span className="rounded-full bg-[#1D1D1D] px-2.5 py-0.5 font-bold text-[#F39211]">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Team Quick WhatsApp Directory */}
            {(() => {
              const activeTeammates = users.filter((u) => u.active && u.id !== user?.id);
              if (activeTeammates.length === 0) return null;
              return (
                <section
                  aria-label="Ekip hızlı WhatsApp iletişimi"
                  className="kcrm-card rounded-2xl p-4 shadow-xs  sm:p-5"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-emerald-600" />
                      <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                        Ekip Hızlı İletişim (WhatsApp)
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="kcrm-orange-text text-xs font-semibold hover:underline"
                    >
                      Numaramı Güncelle →
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {activeTeammates.map((member) => {
                      const telHref = member.phone ? member.phone.replace(/[^\d+*#]/g, '') : '';
                      return (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/90 bg-zinc-50/70 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/60"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-zinc-900 dark:text-white">
                              {member.fullName}
                            </p>
                            <p className="truncate text-[11px] text-zinc-500">
                              {ROLE_LABELS[member.role]}
                              {member.phone ? ` · ${member.phone}` : ''}
                            </p>
                          </div>
                          {member.phone ? (
                            <div className="flex shrink-0 items-center gap-1.5">
                              {telHref && (
                                <a
                                  href={`tel:${telHref}`}
                                  aria-label={`${member.fullName} telefonla ara`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:border-[#F39211] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                </a>
                              )}
                              <a
                                href={buildWhatsAppUrl(
                                  member.phone,
                                  `Merhaba ${member.fullName.split(' ')[0]}, K CRM üzerinden yazıyorum:`,
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${member.fullName} ile WhatsApp sohbeti aç`}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-emerald-700"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                <span>WhatsApp</span>
                              </a>
                            </div>
                          ) : (
                            <span className="shrink-0 rounded-lg bg-zinc-200/80 px-2 py-1 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                              Numara yok
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })()}
          </div>
        )}
      </div>

      {tagMenuTarget && tagMenuCustomer && (
        <CustomerTagContextMenu
          customerName={tagMenuCustomer.companyName}
          anchor={tagMenuTarget.anchor}
          selectedTagIds={tagMenuCustomer.tags}
          catalog={customerTags}
          cardColor={tagMenuCustomer.cardColor}
          pinned={Boolean(tagMenuCustomer.pinned)}
          onChangeTags={(next) => void updateCustomerTags(tagMenuCustomer.id, next)}
          onChangeCardColor={(color) => void updateCustomerCardColor(tagMenuCustomer.id, color)}
          onTogglePin={() => void toggleCustomerPin(tagMenuCustomer.id)}
          onCreateTag={createCustomerTag}
          onDeleteTag={deleteCustomerTag}
          onClose={() => setTagMenuTarget(null)}
        />
      )}
    </div>
  );
}
