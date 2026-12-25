import { useEffect, useMemo, useRef, useState, type MouseEvent, type TouchEvent } from 'react';
import {
  Archive,
  Globe,
  Inbox,
  Kanban,
  List,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  MoreHorizontal,
  Palette,
  Phone,
  Pin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Table2,
  UserRound,
  Wrench,
} from 'lucide-react';
import { ArchiveCustomerModal } from '@/components/ui/ArchiveCustomerModal/ArchiveCustomerModal';
import { CustomersDataTable } from '@/components/ui/CustomersDataTable/CustomersDataTable';
import {
  CustomerTagChips,
  CustomerTagContextMenu,
} from '@/components/ui/CustomerTagPicker/CustomerTagPicker';
import { LossReasonModal } from '@/components/ui/LossReasonModal/LossReasonModal';
import { PassiveCustomerModal } from '@/components/ui/PassiveCustomerModal/PassiveCustomerModal';
import { PinnedCustomerSquareGrid } from '@/components/ui/PinnedCustomerSquareGrid/PinnedCustomerSquareGrid';
import { QuickStageMenu } from '@/components/ui/QuickStageMenu/QuickStageMenu';
import {
  STAGE_DEFINITIONS,
  getCustomerCardColorMeta,
} from '@/domain/constants';
import {
  getReopenStageForPassive,
  isActiveListCustomer,
  isArchivedCustomer,
  isLostStage,
  isPassiveStage,
} from '@/domain/stages';
import { getCustomerSourceLanguage, getCustomerSourceSite } from '@/domain/customerSource';
import { getUnreadInboundEmailSummary } from '@/domain/customerEmails';
import {
  countPendingInboundEmails,
  countUnreadPendingInboundEmails,
} from '@/domain/inboundEmail';
import { buildWhatsAppUrl } from '@/domain/pricing';
import { canWrite, getUnreadCustomerChatCount } from '@/domain/permissions';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer, CustomerStage, LostCustomerStage } from '@/types/crm';
import { CustomersBoardView } from './CustomersBoardView';

type CustomersViewMode = 'list' | 'board' | 'table';
type StatusTab = 'active' | 'passive' | 'lost' | 'all';
type StageFilterValue = CustomerStage | 'all' | 'active_all' | 'lost_all';

function readInitialViewMode(): CustomersViewMode {
  try {
    const saved = localStorage.getItem('kcrm_customers_view');
    if (saved === 'board' || saved === 'table') return saved;
    return 'list';
  } catch {
    return 'list';
  }
}

function formatCompactLastContact(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 1) return 'şimdi';
  if (diffMin < 60) return `${diffMin} dk`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} sa`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} gün`;
  return new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function getStageStripeColor(stage: CustomerStage): string {
  if (isLostStage(stage)) return '#E11D48';
  if (isPassiveStage(stage)) return '#64748B';
  switch (stage) {
    case 'new_lead':
      return '#0EA5E9';
    case 'quote_preparing':
    case 'quote_sent':
      return '#F39211';
    case 'accepted':
    case 'completed':
      return '#10B981';
    case 'in_production':
      return '#8B5CF6';
    case 'delivered':
    case 'in_installation':
      return '#14B8A6';
    default:
      return '#D4D4D8';
  }
}

export function CustomersListView() {
  const allCustomers = useCrmStore((s) => s.customers);
  const customers = useMemo(() => allCustomers.filter(isActiveListCustomer), [allCustomers]);
  const archivedCount = useMemo(
    () => allCustomers.filter(isArchivedCustomer).length,
    [allCustomers],
  );
  const setActiveTab = useCrmStore((s) => s.setActiveTab);
  const archiveCustomer = useCrmStore((s) => s.archiveCustomer);
  const customerTags = useCrmStore((s) => s.customerTags);
  const users = useCrmStore((s) => s.users);
  const currentUser = useCrmStore((s) => s.user);
  const customerMessages = useCrmStore((s) => s.customerMessages);
  const customerEmails = useCrmStore((s) => s.customerEmails);
  const emailReadAtByCustomer = useCrmStore((s) => s.emailReadAtByCustomer);
  const emailReadIds = useCrmStore((s) => s.emailReadIds);
  const emailUnreadIds = useCrmStore((s) => s.emailUnreadIds);
  const tasks = useCrmStore((s) => s.tasks);
  const inboundEmails = useCrmStore((s) => s.inboundEmails);
  const inboundReadIds = useCrmStore((s) => s.inboundReadIds);
  const setInboundInboxOpen = useCrmStore((s) => s.setInboundInboxOpen);
  const openCustomer = useCrmStore((s) => s.openCustomer);
  const updateCustomerStage = useCrmStore((s) => s.updateCustomerStage);
  const updateCustomerTags = useCrmStore((s) => s.updateCustomerTags);
  const updateCustomerCardColor = useCrmStore((s) => s.updateCustomerCardColor);
  const toggleCustomerPin = useCrmStore((s) => s.toggleCustomerPin);
  const createCustomerTag = useCrmStore((s) => s.createCustomerTag);
  const deleteCustomerTag = useCrmStore((s) => s.deleteCustomerTag);
  const saveTask = useCrmStore((s) => s.saveTask);

  const [viewMode, setViewMode] = useState<CustomersViewMode>(readInitialViewMode);
  const [statusTab] = useState<StatusTab>('active');
  const [archiveTarget, setArchiveTarget] = useState<Customer | null>(null);
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<StageFilterValue>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [onlyInstallation, setOnlyInstallation] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [passiveTarget, setPassiveTarget] = useState<Customer | null>(null);
  const [lossTarget, setLossTarget] = useState<{
    customer: Customer;
    lossType?: LostCustomerStage;
  } | null>(null);
  const [tagMenuTarget, setTagMenuTarget] = useState<{
    customerId: string;
    anchor: { x: number; y: number };
  } | null>(null);
  const [rowMenuId, setRowMenuId] = useState<string | null>(null);
  const rowMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rowMenuId) return;
    const handlePointerDown = (e: globalThis.MouseEvent) => {
      if (rowMenuRef.current && !rowMenuRef.current.contains(e.target as Node)) {
        setRowMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRowMenuId(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [rowMenuId]);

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

  const writable = canWrite(currentUser);
  const pendingInboundCount = useMemo(
    () => countPendingInboundEmails(inboundEmails),
    [inboundEmails],
  );
  const unreadPendingInboundCount = useMemo(
    () => countUnreadPendingInboundEmails(inboundEmails, inboundReadIds),
    [inboundEmails, inboundReadIds],
  );

  const openTagContextMenu = (customerId: string, anchor: { x: number; y: number }) => {
    if (!writable) return;
    setTagMenuTarget({ customerId, anchor });
  };

  const handleRowContextMenu = (e: MouseEvent, customerId: string) => {
    if (!writable) return;
    e.preventDefault();
    cancelLongPress();
    openTagContextMenu(customerId, { x: e.clientX, y: e.clientY });
  };

  const handleRowTouchStart = (e: TouchEvent, customerId: string) => {
    if (!writable || e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('a, input, textarea, select, [role="dialog"], [data-no-longpress]')) {
      return;
    }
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
      openTagContextMenu(customerId, { x, y });
    }, 450);
  };

  const handleRowTouchMove = (e: TouchEvent) => {
    if (longPressTimerRef.current === null || !longPressOriginRef.current || e.touches.length !== 1) {
      return;
    }
    const touch = e.touches[0];
    const dx = touch.clientX - longPressOriginRef.current.x;
    const dy = touch.clientY - longPressOriginRef.current.y;
    if (Math.hypot(dx, dy) > 10) {
      cancelLongPress();
    }
  };

  const handleRowOpenCustomer = (customerId: string, openChat?: boolean) => {
    if (Date.now() < suppressClickUntilRef.current) return;
    openCustomer(customerId, openChat);
  };

  const tagMenuCustomer = useMemo(
    () => (tagMenuTarget ? customers.find((c) => c.id === tagMenuTarget.customerId) ?? null : null),
    [customers, tagMenuTarget],
  );

  const handleSetViewMode = (mode: CustomersViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('kcrm_customers_view', mode);
    } catch {
      // Ignore storage quota errors in restricted modes
    }
  };

  const handleQuickStageChange = (customerId: string, stage: CustomerStage) => {
    if (!writable) return;
    void updateCustomerStage(customerId, stage, '', { suggestFollowUpToast: true });
  };

  const handleLossConfirm = async (lossType: LostCustomerStage, reason: string) => {
    if (!writable || !lossTarget) return;
    await updateCustomerStage(lossTarget.customer.id, lossType, reason);
  };

  const handlePassiveConfirm = async (note: string, reminderDueAt: string | null) => {
    if (!writable || !passiveTarget) return;
    const target = passiveTarget;
    await updateCustomerStage(target.id, 'passive', note);
    if (reminderDueAt) {
      const assignee = target.assignedTo || currentUser?.id || '';
      await saveTask({
        customerId: target.id,
        title: `Pasif Müşteri Takibi — ${target.companyName}`,
        notes: note || 'Pasif durumdaki potansiyel müşteriyle tekrar iletişim.',
        dueAt: reminderDueAt,
        assignedTo: assignee,
        notifyUsers: assignee ? [assignee] : [],
      });
    }
  };

  const statusCounts = useMemo(() => {
    let active = 0;
    let passive = 0;
    let lost = 0;
    for (const c of allCustomers) {
      if (isLostStage(c.stage)) lost += 1;
      else if (isPassiveStage(c.stage)) passive += 1;
      else if (isActiveListCustomer(c)) active += 1;
    }
    return { active, passive, lost, all: allCustomers.length };
  }, [allCustomers]);

  const countries = useMemo(() => {
    const set = new Set(customers.map((c) => c.country).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b, 'tr'));
  }, [customers]);

  const filterStageOptions = useMemo(
    () =>
      STAGE_DEFINITIONS.filter((st) => {
        if (st.legacy && !customers.some((c) => c.stage === 'rejected')) return false;
        if (statusTab === 'active') return !st.isLost && !st.isPassive;
        if (statusTab === 'lost') return Boolean(st.isLost);
        if (statusTab === 'passive') return Boolean(st.isPassive);
        return true;
      }),
    [customers, statusTab],
  );

  const effectiveTagFilter = useMemo(
    () => (tagFilter === 'all' || customerTags.some((t) => t.id === tagFilter) ? tagFilter : 'all'),
    [tagFilter, customerTags],
  );

  const isStageFilterHidden = viewMode === 'list' && statusTab === 'passive';
  const activeFilterCount =
    (!isStageFilterHidden && stageFilter !== 'all' ? 1 : 0) +
    (countryFilter !== 'all' ? 1 : 0) +
    (effectiveTagFilter !== 'all' ? 1 : 0) +
    (onlyInstallation ? 1 : 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      if (viewMode === 'list') {
        if (statusTab === 'active' && (isLostStage(c.stage) || isPassiveStage(c.stage))) {
          return false;
        }
        if (statusTab === 'passive' && !isPassiveStage(c.stage)) {
          return false;
        }
        if (statusTab === 'lost' && !isLostStage(c.stage)) {
          return false;
        }
      }
      if (!isStageFilterHidden && stageFilter === 'active_all' && (isLostStage(c.stage) || isPassiveStage(c.stage) || c.stage === 'completed')) {
        return false;
      }
      if (!isStageFilterHidden && stageFilter === 'lost_all' && !isLostStage(c.stage)) {
        return false;
      }
      if (
        !isStageFilterHidden &&
        stageFilter !== 'all' &&
        stageFilter !== 'active_all' &&
        stageFilter !== 'lost_all' &&
        c.stage !== stageFilter
      ) {
        return false;
      }
      if (countryFilter !== 'all' && c.country !== countryFilter) return false;
      if (effectiveTagFilter !== 'all' && !(c.tags ?? []).includes(effectiveTagFilter)) return false;
      if (onlyInstallation && !c.includesInstallation) return false;
      if (!q) return true;
      const customerTagLabels = (c.tags ?? [])
        .map((id) => customerTags.find((t) => t.id === id)?.label ?? '')
        .join(' ');
      return [
        c.companyName,
        c.contactName,
        c.phone,
        c.email,
        c.country,
        c.city,
        c.rejectionReason,
        getCustomerSourceSite(c),
        getCustomerSourceLanguage(c),
        customerTagLabels,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [customers, customerTags, query, viewMode, statusTab, isStageFilterHidden, stageFilter, countryFilter, effectiveTagFilter, onlyInstallation]);

  const pinnedCustomers = useMemo(
    () =>
      [...filtered.filter((c) => c.pinned)].sort((a, b) =>
        (b.pinnedAt || b.updatedAt).localeCompare(a.pinnedAt || a.updatedAt),
      ),
    [filtered],
  );

  const regularCustomers = useMemo(
    () => filtered.filter((c) => !c.pinned),
    [filtered],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">Müşteriler</h1>
          <p className="text-xs text-zinc-500">
            {filtered.length} / {customers.length} müşteri gösteriliyor
            {writable && (
              <span className="hidden sm:inline"> · Sağ tıkla: renk, sabitleme &amp; etiket</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* List / Board Switcher */}
          <div
            data-tour="customers-view-modes"
            role="group"
            aria-label="Müşteri görünüm modu"
            className="inline-flex rounded-xl border border-zinc-200 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => handleSetViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                viewMode === 'list'
                  ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Liste
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'board'}
              onClick={() => handleSetViewMode('board')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                viewMode === 'board'
                  ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Pano
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'table'}
              onClick={() => handleSetViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                viewMode === 'table'
                  ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Tablo
            </button>
          </div>

          <button
            type="button"
            onClick={() => setInboundInboxOpen(true)}
            aria-label={
              unreadPendingInboundCount > 0
                ? `Genel Mailler (${unreadPendingInboundCount} okunmamış talep)`
                : `Genel Mailler (${pendingInboundCount} bekleyen talep)`
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 lg:hidden"
          >
            <Inbox className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <span className="hidden sm:inline">Genel Mailler</span>
            {unreadPendingInboundCount > 0 ? (
              <span className="rounded-full bg-sky-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                {unreadPendingInboundCount}
              </span>
            ) : (
              pendingInboundCount > 0 && (
                <span className="rounded-full bg-zinc-200 px-1.5 py-0.5 text-[10px] font-extrabold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {pendingInboundCount}
                </span>
              )
            )}
          </button>
        </div>
      </div>

      {/* Active list summary + quick jump to unified Arşiv */}
      {viewMode === 'list' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
            <span>Aktif Müşteriler</span>
            <span className="rounded-full bg-[#1D1D1D] px-2 py-0.5 text-[10px] font-extrabold text-[#F39211] dark:bg-[#F39211] dark:text-[#1D1D1D]">
              {statusCounts.active}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('archive')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 transition hover:border-[#F39211] hover:text-[#9A5200] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-[#F39211] dark:hover:text-[#F39211]"
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Arşiv</span>
            {archivedCount > 0 && (
              <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                {archivedCount}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Search & Filters (single row on mobile with collapsible filter drawer) */}
      <div className="space-y-2 kcrm-card rounded-2xl p-2.5 shadow-xs sm:space-y-2.5 sm:p-3">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Firma, yetkili, telefon, ülke..."
              aria-label="Müşteri ara"
              className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 ps-9 pe-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#F39211] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white sm:h-10"
            />
          </div>
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-label={
              activeFilterCount > 0 ? `Filtreler (${activeFilterCount} aktif)` : 'Filtreleri aç'
            }
            onClick={() => setFiltersOpen((prev) => !prev)}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition sm:hidden ${
              filtersOpen || activeFilterCount > 0
                ? 'border-[#F39211] bg-amber-50 text-[#9A5200] dark:bg-amber-950/40 dark:text-[#F39211]'
                : 'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#F39211] px-1.5 text-[10px] font-extrabold text-[#1D1D1D]">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        <div className={`${filtersOpen ? 'flex' : 'hidden'} flex-wrap items-center gap-2 sm:flex`}>
          {!(viewMode === 'list' && statusTab === 'passive') && (
            <select
              aria-label="Aşamaya göre filtrele"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as StageFilterValue)}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
            >
              <option value="all">Tüm Aşamalar</option>
              {statusTab === 'all' && <option value="active_all">Tüm Aktif Süreçler</option>}
              {statusTab === 'all' && <option value="lost_all">Tüm Kaybedilenler</option>}
              {filterStageOptions.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Ülkeye göre filtrele"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
          >
            <option value="all">Tüm Ülkeler</option>
            {countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>

          <select
            aria-label="Etikete göre filtrele"
            value={effectiveTagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
          >
            <option value="all">Tüm Etiketler</option>
            {customerTags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyInstallation((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              onlyInstallation
                ? 'border-[#F39211] bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            Montaj Dahil
          </button>
        </div>
      </div>

      {/* Pinned Customers Compact Square Showcase */}
      {pinnedCustomers.length > 0 && (
        <PinnedCustomerSquareGrid
          customers={pinnedCustomers}
          customerTags={customerTags}
          users={users}
          currentUserId={currentUser?.id}
          customerMessages={customerMessages}
          customerEmails={customerEmails}
          emailReadAtByCustomer={emailReadAtByCustomer}
          emailReadIds={emailReadIds}
          emailUnreadIds={emailUnreadIds}
          tasks={tasks}
          writable={writable}
          onOpenCustomer={(id, openChat, tab) => openCustomer(id, openChat, tab)}
          onTogglePin={(id) => void toggleCustomerPin(id)}
          onOpenCardMenu={openTagContextMenu}
          onChangeStage={handleQuickStageChange}
          onRequestPassive={(customer) => setPassiveTarget(customer)}
          onRequestLost={(customer, lossType) => setLossTarget({ customer, lossType })}
        />
      )}

      {/* Customers Content: Empty / Board / List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-14 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            Eşleşen müşteri kaydı bulunamadı.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {writable ? (
              <>
                Alttaki <strong>+</strong> butonundan yeni müşteri ekleyebilir veya Ayarlar → Sistem bölümünden Excel listesi yükleyebilirsiniz.
              </>
            ) : (
              'Farklı bir arama veya filtre deneyebilirsiniz.'
            )}
          </p>
          {(viewMode === 'list' || viewMode === 'table') && archivedCount > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('archive')}
              className="mt-3 rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-1.5 text-xs font-bold text-zinc-800 hover:border-[#F39211] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              Arşiv&apos;i aç ({archivedCount})
            </button>
          )}
        </div>
      ) : viewMode === 'table' ? (
        <CustomersDataTable
          customers={filtered}
          onOpenCustomer={(id) => openCustomer(id)}
        />
      ) : viewMode === 'board' ? (
        <CustomersBoardView
          customers={filtered}
          customerTags={customerTags}
          users={users}
          currentUserId={currentUser?.id}
          customerMessages={customerMessages}
          customerEmails={customerEmails}
          emailReadAtByCustomer={emailReadAtByCustomer}
          emailReadIds={emailReadIds}
          emailUnreadIds={emailUnreadIds}
          tasks={tasks}
          writable={writable}
          onOpenCustomer={(id, openChat, tab) => openCustomer(id, openChat, tab)}
          onChangeStage={handleQuickStageChange}
          onRequestPassive={(customer) => setPassiveTarget(customer)}
          onRequestLost={(customer, lossType) => setLossTarget({ customer, lossType })}
          onOpenTagMenu={openTagContextMenu}
          onTogglePin={(id) => void toggleCustomerPin(id)}
        />
      ) : regularCustomers.length > 0 ? (
        <div className="space-y-1.5">
          {pinnedCustomers.length > 0 && (
            <h2 className="px-0.5 text-xs font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Diğer Müşteriler ({regularCustomers.length})
            </h2>
          )}
          <div className="rounded-2xl border border-zinc-200/90 bg-white shadow-xs dark:border-[#2E3038] dark:bg-[#16171A]">
            {/* Fixed-aligned desktop column header */}
            <div
              aria-hidden="true"
              className="hidden items-center gap-3 rounded-t-2xl border-b border-zinc-200/90 bg-zinc-50/90 px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:border-[#2E3038] dark:bg-zinc-900/70 dark:text-zinc-400 sm:flex"
            >
              <span className="min-w-0 flex-1">Firma</span>
              <span className="hidden w-44 shrink-0 md:block">Ülke</span>
              <span className="w-36 shrink-0">Aşama</span>
              <span className="hidden w-24 shrink-0 lg:block">Son Temas</span>
              <span className="w-40 shrink-0 text-end">Eylem</span>
            </div>

            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
          {regularCustomers.map((c, idx) => {
            const unread = getUnreadCustomerChatCount(customerMessages, c.id, currentUser?.id);
            const mailUnread = getUnreadInboundEmailSummary(
              customerEmails,
              c.id,
              emailReadAtByCustomer,
              emailReadIds,
              emailUnreadIds,
            );
            const openTaskCount = tasks.filter((t) => t.customerId === c.id && !t.completed).length;
            const owner = users.find((u) => u.id === c.assignedTo);
            const lost = isLostStage(c.stage);
            const passive = isPassiveStage(c.stage);
            const colorMeta = getCustomerCardColorMeta(c.cardColor);
            const hasCustomColor = Boolean(c.cardColor && c.cardColor !== 'default');
            const locationText = [c.city, c.country].filter(Boolean).join(', ');
            const stripeColor = hasCustomColor
              ? colorMeta.stripeColor
              : getStageStripeColor(c.stage);
            const lastContactLabel = formatCompactLastContact(c.updatedAt);
            const sourceSiteLabel = getCustomerSourceSite(c);
            const sourceLangLabel = getCustomerSourceLanguage(c);
            const telHref = c.phone.trim()
              ? `tel:${c.phone.replace(/[^\d+*#]/g, '') || c.phone.trim()}`
              : '';

            const rowToneClass = hasCustomColor
              ? colorMeta.surfaceClass
              : idx % 2 === 0
                ? 'bg-white hover:bg-[#F39211]/[0.05] dark:bg-[#16171A] dark:hover:bg-zinc-800/60'
                : 'bg-zinc-50/70 hover:bg-[#F39211]/[0.07] dark:bg-[#1B1D22]/85 dark:hover:bg-zinc-800/70';
            const isFirst = idx === 0;
            const isLast = idx === regularCustomers.length - 1;

            return (
              <div
                key={c.id}
                onContextMenu={(e) => handleRowContextMenu(e, c.id)}
                onTouchStart={(e) => handleRowTouchStart(e, c.id)}
                onTouchMove={handleRowTouchMove}
                onTouchEnd={cancelLongPress}
                onTouchCancel={cancelLongPress}
                style={{
                  borderInlineStartColor: stripeColor,
                  WebkitTouchCallout: 'none',
                }}
                className={`group flex select-none flex-col gap-1.5 border-s-[3px] px-3 py-1.5 transition-colors sm:flex-row sm:items-center sm:gap-3 sm:px-3.5 sm:py-1.5 ${
                  isFirst ? 'rounded-t-2xl sm:rounded-t-none' : ''
                } ${isLast ? 'rounded-b-2xl' : ''} ${rowToneClass}`}
              >
                {/* Fixed column 1 & 2: Firma + Ülke */}
                <button
                  type="button"
                  onClick={() => handleRowOpenCustomer(c.id)}
                  className="flex min-w-0 flex-1 flex-col gap-0.5 text-start focus-visible:outline-2 focus-visible:outline-[#F39211] sm:flex-row sm:items-center sm:gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {mailUnread.count > 0 && (
                        <>
                          <span
                            aria-hidden="true"
                            title={
                              mailUnread.hasSpam
                                ? `${mailUnread.count} okunmamış e-posta (Spam dahil)`
                                : `${mailUnread.count} okunmamış e-posta`
                            }
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              mailUnread.hasSpam ? 'bg-rose-500' : 'bg-sky-500'
                            }`}
                          />
                          <span className="sr-only">
                            {mailUnread.hasSpam
                              ? `${mailUnread.count} okunmamış e-posta (Spam dahil)`
                              : `${mailUnread.count} okunmamış e-posta`}
                          </span>
                        </>
                      )}
                      {hasCustomColor && (
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: colorMeta.stripeColor }}
                          className="h-2 w-2 shrink-0 rounded-full"
                        />
                      )}
                      <h2 className="truncate text-[13px] font-bold leading-tight text-zinc-900 group-hover:text-[#9A5200] dark:text-white dark:group-hover:text-[#F39211]">
                        {c.companyName}
                      </h2>
                      {c.includesInstallation && (
                        <span
                          title="Montaj Dahil"
                          className="hidden shrink-0 items-center rounded bg-indigo-50 px-1 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200 sm:inline-flex"
                        >
                          <Wrench className="h-2.5 w-2.5" aria-hidden="true" />
                          <span className="sr-only">Montaj dahil</span>
                        </span>
                      )}
                      {openTaskCount > 0 && (
                        <span className="hidden shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 sm:inline-flex">
                          {openTaskCount} görev
                        </span>
                      )}
                      {(c.tags?.length ?? 0) > 0 && (
                        <span className="hidden shrink-0 xl:inline-flex">
                          <CustomerTagChips
                            tagIds={c.tags}
                            catalog={customerTags}
                            maxVisible={2}
                          />
                        </span>
                      )}
                    </div>

                    <div className="hidden items-center gap-x-1.5 text-[11px] leading-tight text-zinc-500 dark:text-zinc-400 sm:flex">
                      {c.contactName && <span className="truncate">{c.contactName}</span>}
                      {owner && (
                        <span className="truncate text-zinc-400 dark:text-zinc-500">
                          {c.contactName ? '· ' : ''}
                          {owner.fullName.split(' ')[0]}
                        </span>
                      )}
                      {sourceSiteLabel && (
                        <span
                          title={
                            sourceLangLabel
                              ? `${sourceSiteLabel} · ${sourceLangLabel}`
                              : sourceSiteLabel
                          }
                          className="inline-flex max-w-[180px] shrink-0 items-center gap-0.5 rounded bg-sky-50 px-1.5 py-px text-[10px] font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                        >
                          <Globe className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{sourceSiteLabel}</span>
                          {sourceLangLabel && (
                            <span className="shrink-0 opacity-75">· {sourceLangLabel}</span>
                          )}
                        </span>
                      )}
                      {lost && c.rejectionReason && (
                        <span className="truncate font-medium text-rose-700 dark:text-rose-300">
                          · {c.rejectionReason}
                        </span>
                      )}
                      {passive && c.rejectionReason && (
                        <span className="truncate font-medium text-slate-600 dark:text-slate-300">
                          · {c.rejectionReason}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Fixed column 2: Ülke */}
                  <div className="hidden w-44 shrink-0 items-center gap-1 text-[11px] text-zinc-600 md:flex dark:text-zinc-400">
                    {locationText ? (
                      <span className="inline-flex items-center gap-1 truncate font-medium text-zinc-700 dark:text-zinc-300">
                        <MapPin className="h-3 w-3 shrink-0 text-[#F39211]/80" aria-hidden="true" />
                        <span className="truncate">{locationText}</span>
                      </span>
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </div>
                </button>

                {/* Fixed columns 3, 4 & 5: Aşama + Son Temas + Eylem */}
                <div
                  data-no-longpress="true"
                  className="flex items-center justify-between gap-2 sm:shrink-0 sm:justify-end sm:gap-3"
                >
                  {/* Column 3: Aşama */}
                  <div className="flex min-w-0 items-center gap-1.5 sm:w-36 sm:shrink-0">
                    <span className="sm:hidden">
                      <QuickStageMenu
                        customer={c}
                        writable={writable}
                        labelVariant="short"
                        onSelectStage={(stage) => handleQuickStageChange(c.id, stage)}
                        onSelectPassive={() => setPassiveTarget(c)}
                        onSelectLost={(lossType) => setLossTarget({ customer: c, lossType })}
                      />
                    </span>
                    {lastContactLabel && (
                      <span className="whitespace-nowrap text-[11px] font-medium text-zinc-500 dark:text-zinc-400 sm:hidden">
                        · {lastContactLabel}
                      </span>
                    )}
                    {sourceSiteLabel && (
                      <span
                        title={sourceSiteLabel}
                        className="inline-flex min-w-0 max-w-[115px] items-center gap-0.5 rounded bg-sky-50 px-1.5 py-px text-[10px] font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-200 sm:hidden"
                      >
                        <Globe className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{sourceSiteLabel}</span>
                      </span>
                    )}
                    <span className="hidden sm:inline-flex">
                      <QuickStageMenu
                        customer={c}
                        writable={writable}
                        labelVariant="short"
                        onSelectStage={(stage) => handleQuickStageChange(c.id, stage)}
                        onSelectPassive={() => setPassiveTarget(c)}
                        onSelectLost={(lossType) => setLossTarget({ customer: c, lossType })}
                      />
                    </span>

                    {writable && passive && (
                      <button
                        type="button"
                        onClick={() => handleQuickStageChange(c.id, getReopenStageForPassive())}
                        aria-label={`${c.companyName} kaydını aktifleştir`}
                        title="Aktifleştir"
                        className="hidden shrink-0 items-center rounded-md bg-[#1D1D1D] p-1 text-[#F39211] transition hover:bg-zinc-800 dark:bg-[#F39211] dark:text-[#1D1D1D] sm:inline-flex"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Column 4: Son Temas */}
                  <div className="hidden w-24 shrink-0 whitespace-nowrap text-[11px] font-medium text-zinc-500 dark:text-zinc-400 lg:block">
                    {lastContactLabel || '—'}
                  </div>

                  {/* Column 5: Eylem (Mail rozeti + WhatsApp + Ara + Menü — fixed slots) */}
                  <div className="flex shrink-0 items-center justify-end gap-1 sm:w-40">
                    {mailUnread.count > 0 && (
                      <button
                        type="button"
                        onClick={() => openCustomer(c.id, false, 'emails')}
                        aria-label={`${c.companyName} yeni gelen e-postaları aç (${mailUnread.count}${mailUnread.hasSpam ? ', Spam dahil' : ''})`}
                        title={
                          mailUnread.hasSpam
                            ? `${mailUnread.count} yeni e-posta (Spam dahil)`
                            : `${mailUnread.count} yeni e-posta`
                        }
                        className={`inline-flex h-7 shrink-0 items-center gap-0.5 rounded-lg px-1.5 text-[10px] font-extrabold transition ${
                          mailUnread.hasSpam
                            ? 'bg-rose-100 text-rose-800 hover:bg-rose-200 dark:bg-rose-950/70 dark:text-rose-200'
                            : 'bg-sky-100 text-sky-900 hover:bg-sky-200 dark:bg-sky-950/70 dark:text-sky-200'
                        }`}
                      >
                        <Mail className="h-3 w-3" aria-hidden="true" />
                        <span>{mailUnread.count > 9 ? '9+' : mailUnread.count}</span>
                      </button>
                    )}

                    {c.phone.trim() ? (
                      <a
                        href={buildWhatsAppUrl(c.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${c.companyName} ile WhatsApp üzerinden yazış`}
                        title="WhatsApp"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50/70 text-emerald-700 transition hover:border-emerald-600 hover:bg-emerald-600 hover:text-white dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span aria-hidden="true" className="hidden h-7 w-7 shrink-0 sm:inline-block" />
                    )}

                    {telHref ? (
                      <a
                        href={telHref}
                        aria-label={`${c.companyName} telefonunu ara (${c.phone})`}
                        title={`Ara: ${c.phone}`}
                        className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition hover:border-[#F39211] hover:text-[#9A5200] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-[#F39211] dark:hover:text-[#F39211] sm:inline-flex"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span aria-hidden="true" className="hidden h-7 w-7 shrink-0 sm:inline-block" />
                    )}

                    <div ref={rowMenuId === c.id ? rowMenuRef : undefined} className="relative">
                      <button
                        type="button"
                        aria-expanded={rowMenuId === c.id}
                        aria-haspopup="menu"
                        aria-label={
                          unread > 0
                            ? `${c.companyName} diğer işlemler (${unread} okunmamış mesaj)`
                            : `${c.companyName} diğer işlemler`
                        }
                        title="Diğer işlemler"
                        onClick={() => setRowMenuId((prev) => (prev === c.id ? null : c.id))}
                        className={`relative inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                          rowMenuId === c.id
                            ? 'border-[#F39211] bg-amber-50 text-[#D97706] dark:bg-amber-950/60 dark:text-[#F39211]'
                            : 'border-zinc-200 bg-white text-zinc-600 hover:border-[#F39211] hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-white'
                        }`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                        {unread > 0 && (
                          <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F39211] px-1 text-[9px] font-extrabold text-[#1D1D1D]">
                            {unread > 9 ? '9+' : unread}
                          </span>
                        )}
                      </button>

                      {rowMenuId === c.id && (
                        <div
                          role="menu"
                          aria-label={`${c.companyName} işlem menüsü`}
                          className="absolute end-0 top-full z-40 mt-1.5 w-52 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-[#16171A]"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setRowMenuId(null);
                              openCustomer(c.id, true);
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
                          >
                            <span className="inline-flex items-center gap-2">
                              <MessageSquare className="h-3.5 w-3.5 text-[#F39211]" />
                              Ekip Sohbeti
                            </span>
                            {unread > 0 && (
                              <span className="rounded-full bg-[#F39211] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1D1D1D]">
                                {unread}
                              </span>
                            )}
                          </button>

                          {writable && (
                            <>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setRowMenuId(null);
                                  void toggleCustomerPin(c.id);
                                }}
                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
                              >
                                <Pin
                                  className={`h-3.5 w-3.5 text-[#F39211] ${c.pinned ? 'fill-current' : ''}`}
                                />
                                <span>{c.pinned ? 'Sabitlemeyi Kaldır' : 'Başa Tuttur'}</span>
                              </button>

                              <button
                                type="button"
                                role="menuitem"
                                onClick={(e) => {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  setRowMenuId(null);
                                  openTagContextMenu(c.id, { x: rect.left, y: rect.bottom + 4 });
                                }}
                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
                              >
                                <Palette className="h-3.5 w-3.5 text-[#F39211]" />
                                <span>Etiketler &amp; Kart Rengi</span>
                              </button>

                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setRowMenuId(null);
                                  setArchiveTarget(c);
                                }}
                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-800"
                              >
                                <Archive className="h-3.5 w-3.5 text-[#F39211]" />
                                <span>Arşive Taşı</span>
                              </button>
                            </>
                          )}

                          <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setRowMenuId(null);
                              openCustomer(c.id);
                            }}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-start text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                          >
                            <UserRound className="h-3.5 w-3.5" />
                            <span>Profili Aç</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
            </div>
          </div>
        </div>
      ) : null}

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

      {archiveTarget && (
        <ArchiveCustomerModal
          open
          companyName={archiveTarget.companyName}
          initialNote={archiveTarget.rejectionReason}
          onClose={() => setArchiveTarget(null)}
          onConfirm={(reason, note) => archiveCustomer(archiveTarget.id, reason, note)}
        />
      )}

      {passiveTarget && (
        <PassiveCustomerModal
          open
          companyName={passiveTarget.companyName}
          initialReason={passiveTarget.stage === 'passive' ? passiveTarget.rejectionReason : ''}
          onClose={() => setPassiveTarget(null)}
          onConfirm={handlePassiveConfirm}
        />
      )}

      {lossTarget && (
        <LossReasonModal
          open
          companyName={lossTarget.customer.companyName}
          currentStage={lossTarget.customer.stage}
          initialLossType={lossTarget.lossType}
          initialReason={lossTarget.customer.rejectionReason}
          onClose={() => setLossTarget(null)}
          onConfirm={handleLossConfirm}
        />
      )}
    </div>
  );
}
