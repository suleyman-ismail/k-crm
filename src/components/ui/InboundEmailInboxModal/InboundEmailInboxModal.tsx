import { useMemo, useState, type FormEvent } from 'react';
import {
  Archive,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Factory,
  Inbox,
  Link2,
  Loader2,
  Mail,
  MailOpen,
  Paperclip,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal/Modal';
import { PRODUCT_GROUP_LABELS } from '@/domain/constants';
import { formatEmailDateTime } from '@/domain/customerEmails';
import {
  classifyInboundEmail,
  countUnreadInboundItems,
  findSuggestedCustomerForInbound,
  guessCompanyFromEmail,
  guessCountryFromEmail,
} from '@/domain/inboundEmail';
import { canWrite } from '@/domain/permissions';
import { isDeletedCustomer } from '@/domain/stages';
import { formatFileSize } from '@/domain/pricing';
import {
  approveInboundEmailInputSchema,
  linkInboundEmailInputSchema,
} from '@/schemas/crmSchemas';
import { useCrmStore } from '@/store/useCrmStore';
import type { InboundEmailItem, ProductGroup } from '@/types/crm';

type InboxSection = 'pending' | 'supplier' | 'spam' | 'history';

function matchesCustomerLinkQuery(
  c: {
    companyName: string;
    contactName: string;
    email: string;
    country: string;
    city: string;
  },
  rawQuery: string,
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  return [c.companyName, c.contactName, c.email, c.country, c.city]
    .join(' ')
    .toLowerCase()
    .includes(q);
}

function InboundEmailInboxShell({ mode }: { mode: 'modal' | 'page' }) {
  const open = useCrmStore((s) => s.inboundInboxOpen);
  const setOpen = useCrmStore((s) => s.setInboundInboxOpen);
  const user = useCrmStore((s) => s.user);
  const users = useCrmStore((s) => s.users);
  const allCustomers = useCrmStore((s) => s.customers);
  const customers = useMemo(
    () => allCustomers.filter((c) => !isDeletedCustomer(c)),
    [allCustomers],
  );
  const customerEmails = useCrmStore((s) => s.customerEmails);
  const inboundEmails = useCrmStore((s) => s.inboundEmails);
  const inboundSyncing = useCrmStore((s) => s.inboundSyncing);
  const syncInboundEmailsNow = useCrmStore((s) => s.syncInboundEmailsNow);
  const rematchInboundEmails = useCrmStore((s) => s.rematchInboundEmails);
  const inboundReadIds = useCrmStore((s) => s.inboundReadIds);
  const setInboundEmailRead = useCrmStore((s) => s.setInboundEmailRead);
  const setInboundEmailsRead = useCrmStore((s) => s.setInboundEmailsRead);
  const markInboundEmailsRead = useCrmStore((s) => s.markInboundEmailsRead);
  const approveInboundEmail = useCrmStore((s) => s.approveInboundEmail);
  const linkInboundEmail = useCrmStore((s) => s.linkInboundEmail);
  const dismissInboundEmail = useCrmStore((s) => s.dismissInboundEmail);
  const deleteInboundEmails = useCrmStore((s) => s.deleteInboundEmails);
  const markEmailNotSpam = useCrmStore((s) => s.markEmailNotSpam);
  const openCustomer = useCrmStore((s) => s.openCustomer);
  const pushToast = useCrmStore((s) => s.pushToast);

  const writable = canWrite(user);
  const tabId = (s: InboxSection) => `${mode}-inbound-tab-${s}`;
  const panelId = `${mode}-inbound-panel`;

  const [section, setSection] = useState<InboxSection>('pending');
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<{
    id: string;
    mode: 'approve' | 'link';
  } | null>(null);

  // Inline Approve Form State
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Belirtilmedi');
  const [city, setCity] = useState('');
  const [productGroup, setProductGroup] = useState<ProductGroup>('prefab_materials');
  const [assignedTo, setAssignedTo] = useState('');

  // Inline Link Form State
  const [customerQuery, setCustomerQuery] = useState('');
  const [targetCustomerId, setTargetCustomerId] = useState('');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<
    { mode: 'bulk' } | { mode: 'single'; id: string } | null
  >(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const pendingItems = useMemo(
    () =>
      [...inboundEmails]
        .filter(
          (item) =>
            item.status === 'pending' &&
            !item.isSpam &&
            classifyInboundEmail(item) === 'customer',
        )
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)),
    [inboundEmails],
  );

  const supplierItems = useMemo(
    () =>
      [...inboundEmails]
        .filter(
          (item) =>
            item.status === 'pending' &&
            !item.isSpam &&
            classifyInboundEmail(item) === 'supplier',
        )
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)),
    [inboundEmails],
  );

  const spamItems = useMemo(
    () =>
      [...inboundEmails]
        .filter((item) => item.status === 'pending' && Boolean(item.isSpam))
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)),
    [inboundEmails],
  );

  const historyItems = useMemo(
    () =>
      [...inboundEmails]
        .filter((item) => item.status !== 'pending')
        .sort((a, b) => (b.processedAt || b.receivedAt).localeCompare(a.processedAt || a.receivedAt)),
    [inboundEmails],
  );

  const unreadPendingCount = useMemo(
    () => countUnreadInboundItems(pendingItems, inboundReadIds),
    [pendingItems, inboundReadIds],
  );
  const unreadSupplierCount = useMemo(
    () => countUnreadInboundItems(supplierItems, inboundReadIds),
    [supplierItems, inboundReadIds],
  );
  const unreadSpamCount = useMemo(
    () => countUnreadInboundItems(spamItems, inboundReadIds),
    [spamItems, inboundReadIds],
  );

  const activeSectionItems = useMemo(
    () =>
      section === 'spam'
        ? spamItems
        : section === 'supplier'
          ? supplierItems
          : section === 'pending'
            ? pendingItems
            : [],
    [section, spamItems, supplierItems, pendingItems],
  );
  const activeSectionUnreadIds = useMemo(() => {
    const readSet = new Set(inboundReadIds);
    return activeSectionItems.filter((item) => !readSet.has(item.id)).map((item) => item.id);
  }, [activeSectionItems, inboundReadIds]);

  const selectSection = (next: InboxSection) => {
    setSection(next);
    setExpandedItemId(null);
    setActiveAction(null);
    setFormError('');
    setSelectedIds([]);
    setConfirmDelete(null);
  };

  const currentTabItems = section === 'history' ? historyItems : activeSectionItems;
  const currentTabItemIdSet = useMemo(
    () => new Set(currentTabItems.map((i) => i.id)),
    [currentTabItems],
  );
  const visibleSelectedIds = useMemo(
    () => selectedIds.filter((id) => currentTabItemIdSet.has(id)),
    [selectedIds, currentTabItemIdSet],
  );
  const visibleSelectedSet = useMemo(() => new Set(visibleSelectedIds), [visibleSelectedIds]);
  const allCurrentSelected =
    currentTabItems.length > 0 && visibleSelectedIds.length === currentTabItems.length;
  const someCurrentSelected = visibleSelectedIds.length > 0 && !allCurrentSelected;

  const toggleSelectItem = (id: string) => {
    setConfirmDelete(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllCurrent = () => {
    setConfirmDelete(null);
    if (allCurrentSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(currentTabItems.map((i) => i.id));
    }
  };

  const clearSelection = () => {
    setSelectedIds([]);
    setConfirmDelete(null);
  };

  const handleConfirmDelete = async (idsToDelete: string[]) => {
    if (!writable || bulkDeleting || idsToDelete.length === 0) return;
    setBulkDeleting(true);
    try {
      await deleteInboundEmails(idsToDelete);
      const deletedSet = new Set(idsToDelete);
      setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      setExpandedItemId((prev) => (prev && deletedSet.has(prev) ? null : prev));
      setActiveAction((prev) => (prev && deletedSet.has(prev.id) ? null : prev));
      setConfirmDelete(null);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'E-postalar silinemedi.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const toggleRowExpanded = (
    id: string,
    currentlyOpen: boolean,
    isRead: boolean,
    markReadOnOpen: boolean,
  ) => {
    const nextOpen = !currentlyOpen;
    setExpandedItemId(nextOpen ? id : null);
    if (nextOpen && markReadOnOpen && !isRead) {
      setInboundEmailRead(id, true);
    }
    if (activeAction && (!nextOpen || activeAction.id !== id)) {
      setActiveAction(null);
      setFormError('');
    }
  };

  const filteredCustomersForLink = useMemo(() => {
    if (!customerQuery.trim()) return customers.slice(0, 30);
    return customers.filter((c) => matchesCustomerLinkQuery(c, customerQuery)).slice(0, 30);
  }, [customers, customerQuery]);

  const effectiveTargetCustomerId = useMemo(
    () =>
      filteredCustomersForLink.some((c) => c.id === targetCustomerId)
        ? targetCustomerId
        : '',
    [filteredCustomersForLink, targetCustomerId],
  );

  const activeUsers = useMemo(() => users.filter((u) => u.active), [users]);

  const startApprove = (item: InboundEmailItem) => {
    setFormError('');
    setActiveAction({ id: item.id, mode: 'approve' });
    setCompanyName(guessCompanyFromEmail(item.fromName, item.fromEmail));
    setContactName(item.fromName || '');
    setPhone('');
    setCountry(guessCountryFromEmail(item.fromEmail));
    setCity('');
    setProductGroup('prefab_materials');
    setAssignedTo(user?.id ?? '');
  };

  const startLink = (item: InboundEmailItem) => {
    setFormError('');
    setActiveAction({ id: item.id, mode: 'link' });
    setCustomerQuery('');
    setTargetCustomerId(customers[0]?.id ?? '');
  };

  const handleClose = () => {
    setExpandedItemId(null);
    setActiveAction(null);
    setFormError('');
    setSelectedIds([]);
    setConfirmDelete(null);
    setOpen(false);
  };

  const handleSyncNow = async () => {
    if (!writable || inboundSyncing) return;
    try {
      await syncInboundEmailsNow();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'E-postalar taranamadı.');
    }
  };

  const handleRematch = async () => {
    if (!writable || inboundSyncing) return;
    try {
      await rematchInboundEmails();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Eşleştirme yapılamadı.');
    }
  };

  const handleQuickLinkSuggested = async (item: InboundEmailItem, customerId: string) => {
    if (!writable || busyId) return;
    setBusyId(item.id);
    try {
      await linkInboundEmail(item.id, customerId);
      setActiveAction(null);
      setExpandedItemId((prev) => (prev === item.id ? null : prev));
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Müşteriye bağlanamadı.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitApprove = async (e: FormEvent, item: InboundEmailItem) => {
    e.preventDefault();
    if (!writable || busyId) return;
    setFormError('');
    const parsed = approveInboundEmailInputSchema.safeParse({
      id: item.id,
      companyName,
      contactName,
      phone,
      country,
      city,
      productGroup,
      assignedTo,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Lütfen zorunlu alanları kontrol edin.');
      return;
    }

    setBusyId(item.id);
    try {
      const res = await approveInboundEmail(parsed.data);
      setActiveAction(null);
      setExpandedItemId((prev) => (prev === item.id ? null : prev));
      if (res.customer) {
        if (mode === 'modal') {
          setOpen(false);
        }
        openCustomer(res.customer.id, false, 'emails');
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Müşteri oluşturulamadı.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitLink = async (e: FormEvent, item: InboundEmailItem) => {
    e.preventDefault();
    if (!writable || busyId) return;
    setFormError('');
    const parsed = linkInboundEmailInputSchema.safeParse({
      id: item.id,
      customerId: effectiveTargetCustomerId,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Lütfen bir müşteri seçin.');
      return;
    }

    setBusyId(item.id);
    try {
      await linkInboundEmail(parsed.data.id, parsed.data.customerId);
      setActiveAction(null);
      setExpandedItemId((prev) => (prev === item.id ? null : prev));
      if (mode === 'modal') {
        setOpen(false);
      }
      openCustomer(parsed.data.customerId, false, 'emails');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'E-posta müşteriye bağlanamadı.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDismiss = async (item: InboundEmailItem) => {
    if (!writable || busyId) return;
    setBusyId(item.id);
    try {
      await dismissInboundEmail(item.id);
      setExpandedItemId((prev) => (prev === item.id ? null : prev));
      if (activeAction?.id === item.id) {
        setActiveAction(null);
      }
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Kayıt arşivlenemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkNotSpam = async (item: InboundEmailItem) => {
    if (!writable || busyId) return;
    setBusyId(item.id);
    try {
      await markEmailNotSpam('candidate', item.id);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Spam işareti kaldırılamadı.');
    } finally {
      setBusyId(null);
    }
  };

  const statusBadge = (status: InboundEmailItem['status']) => {
    switch (status) {
      case 'matched':
        return (
          <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
            Otomatik Eşleşti
          </span>
        );
      case 'approved':
        return (
          <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
            Yeni Müşteri Yapıldı
          </span>
        );
      case 'linked':
        return (
          <span className="rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-950/70 dark:text-sky-200">
            Müşteriye Bağlandı
          </span>
        );
      case 'dismissed':
        return (
          <span className="rounded-lg bg-zinc-200 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            Arşivlendi
          </span>
        );
      default:
        return null;
    }
  };

  const headerTitle = section === 'spam' ? 'Spama Düşen Mailler' : 'Genel Mailler';
  const headerSubtitle =
    section === 'spam'
      ? 'Kayıtlı müşterilerin Spam’a düşen cevapları kendi kartına düşer; bilinmeyen Spam mailleri burada ayrı tutulur.'
      : section === 'supplier'
        ? 'Üretici, tedarikçi ve hizmet teklifi mailleri ana müşteri taleplerini karıştırmadan burada toplanır.'
        : section === 'history'
          ? 'Müşteri kartlarına bağlanan ve arşivlenen e-postaların geçmişi.'
          : 'Kayıtlı müşterilerin mailleri otomatik kendi kartına düşer; yeni talepler burada toplanır ve yöneticilere bildirim gider.';

  const inboxContent = (
    <div className="space-y-3">
        {/* Toolbar: Tabs + Mark All Read + Sync/Rematch */}
        <div
          data-tour="inbox-toolbar"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div role="tablist" aria-label="Genel mailler sekmeleri" className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              id={tabId('pending')}
              role="tab"
              aria-selected={section === 'pending'}
              aria-controls={panelId}
              onClick={() => selectSection('pending')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                section === 'pending'
                  ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <Inbox className="h-3.5 w-3.5" />
              <span>Onay Bekleyenler</span>
              <span
                title={
                  unreadPendingCount > 0
                    ? `${unreadPendingCount} okunmamış · ${pendingItems.length} toplam`
                    : `${pendingItems.length} toplam`
                }
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                  unreadPendingCount > 0
                    ? 'bg-sky-600 text-white'
                    : section === 'pending'
                      ? 'bg-white/20 text-white dark:bg-zinc-900/15 dark:text-zinc-900'
                      : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {unreadPendingCount > 0 ? unreadPendingCount : pendingItems.length}
                {unreadPendingCount > 0 && <span className="sr-only"> okunmamış</span>}
              </span>
            </button>

            <button
              type="button"
              id={tabId('supplier')}
              role="tab"
              aria-selected={section === 'supplier'}
              aria-controls={panelId}
              onClick={() => selectSection('supplier')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                section === 'supplier'
                  ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <Factory className="h-3.5 w-3.5" />
              <span>Tedarikçi</span>
              {unreadSupplierCount > 0 ? (
                <span
                  title={`${unreadSupplierCount} okunmamış · ${supplierItems.length} toplam`}
                  className="rounded-full bg-sky-600 px-1.5 py-0.2 text-[10px] font-extrabold text-white"
                >
                  {unreadSupplierCount}
                  <span className="sr-only"> okunmamış</span>
                </span>
              ) : (
                supplierItems.length > 0 && (
                  <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[10px] font-extrabold text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
                    {supplierItems.length}
                  </span>
                )
              )}
            </button>

            <button
              type="button"
              id={tabId('spam')}
              role="tab"
              aria-selected={section === 'spam'}
              aria-controls={panelId}
              onClick={() => selectSection('spam')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                section === 'spam'
                  ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Spama Düşen Mailler</span>
              {unreadSpamCount > 0 ? (
                <span
                  title={`${unreadSpamCount} okunmamış · ${spamItems.length} toplam`}
                  className="rounded-full bg-rose-600 px-1.5 py-0.2 text-[10px] font-extrabold text-white"
                >
                  {unreadSpamCount}
                  <span className="sr-only"> okunmamış</span>
                </span>
              ) : (
                spamItems.length > 0 && (
                  <span className="rounded-full bg-rose-100 px-1.5 py-0.2 text-[10px] font-extrabold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
                    {spamItems.length}
                  </span>
                )
              )}
            </button>

            <button
              type="button"
              id={tabId('history')}
              role="tab"
              aria-selected={section === 'history'}
              aria-controls={panelId}
              onClick={() => selectSection('history')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                section === 'history'
                  ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Eşleşen &amp; Arşiv ({historyItems.length})</span>
            </button>
          </div>

          {(activeSectionUnreadIds.length > 0 || writable) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {activeSectionUnreadIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => markInboundEmailsRead(activeSectionUnreadIds)}
                  aria-label="Bu sekmedeki tüm e-postaları okundu olarak işaretle"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                >
                  <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tümünü Okundu Yap</span>
                </button>
              )}
              {writable &&
                customers.length > 0 &&
                pendingItems.length + supplierItems.length + spamItems.length > 0 && (
                  <button
                    type="button"
                    disabled={inboundSyncing}
                    onClick={() => void handleRematch()}
                    aria-label="Bekleyen mailleri mevcut müşterilerle otomatik eşleştir"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-900 hover:bg-sky-100 disabled:opacity-60 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Müşterileri Eşleştir</span>
                  </button>
                )}
              {writable && (
                <button
                  type="button"
                  disabled={inboundSyncing}
                  onClick={() => void handleSyncNow()}
                  aria-label="Gelen e-postaları şimdi tara"
                  className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${inboundSyncing ? 'animate-spin' : ''}`} />
                  <span>{inboundSyncing ? 'Taranıyor...' : 'E-postaları Şimdi Tara'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Gmail-style Selection & Bulk Action Bar */}
        {currentTabItems.length > 0 && (writable || section !== 'history') && (
          <div
            data-testid="inbound-bulk-bar"
            data-tour="inbox-bulk-bar"
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
              visibleSelectedIds.length > 0
                ? 'border-[#F39211]/60 bg-amber-50/80 dark:border-[#F39211]/40 dark:bg-amber-950/25'
                : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                <input
                  type="checkbox"
                  checked={allCurrentSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someCurrentSelected;
                  }}
                  onChange={toggleSelectAllCurrent}
                  aria-label="Bu sekmedeki tüm e-postaları seç"
                  className="h-4 w-4 rounded border-zinc-300 accent-[#F39211] focus-visible:outline-2 focus-visible:outline-[#F39211] dark:border-zinc-600"
                />
                <span className="font-bold text-zinc-700 dark:text-zinc-200">
                  {visibleSelectedIds.length > 0
                    ? `${visibleSelectedIds.length} seçildi`
                    : 'Tümünü Seç'}
                </span>
              </label>

              {visibleSelectedIds.length > 0 && section !== 'history' && (
                <>
                  <button
                    type="button"
                    onClick={() => setInboundEmailsRead(visibleSelectedIds, true)}
                    aria-label="Seçili e-postaları okundu olarak işaretle"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-[11px] font-bold text-zinc-800 hover:border-sky-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    <MailOpen className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                    <span>Okundu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInboundEmailsRead(visibleSelectedIds, false)}
                    aria-label="Seçili e-postaları okunmadı olarak işaretle"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-[11px] font-bold text-zinc-800 hover:border-sky-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    <Mail className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                    <span>Okunmadı</span>
                  </button>
                </>
              )}

              {visibleSelectedIds.length > 0 && writable && (
                confirmDelete?.mode === 'bulk' ? (
                  <div className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 dark:border-rose-800 dark:bg-rose-950/60">
                    <span className="text-[11px] font-bold text-rose-800 dark:text-rose-200">
                      {visibleSelectedIds.length} e-posta silinsin mi?
                    </span>
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={() => void handleConfirmDelete(visibleSelectedIds)}
                      aria-label="Seçili e-postaları kalıcı olarak silmeyi onayla"
                      className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      {bulkDeleting && <Loader2 className="h-3 w-3 animate-spin" />}
                      <span>Evet, Sil</span>
                    </button>
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={() => setConfirmDelete(null)}
                      className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    >
                      Vazgeç
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ mode: 'bulk' })}
                    aria-label="Seçili e-postaları sil"
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sil</span>
                  </button>
                )
              )}
            </div>

            {visibleSelectedIds.length > 0 && (
              <button
                type="button"
                onClick={clearSelection}
                aria-label="E-posta seçimini temizle"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Seçimi Temizle</span>
              </button>
            )}
          </div>
        )}

        {/* Pending, Supplier & Spam Candidates Section */}
        {(section === 'pending' || section === 'supplier' || section === 'spam') && (
          <div id={panelId} role="tabpanel" aria-labelledby={tabId(section)}>
            {activeSectionItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-6 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
                {section === 'spam' ? (
                  <>
                    <ShieldAlert className="mx-auto h-8 w-8 text-zinc-400" />
                    <p className="mt-2 text-sm font-bold text-zinc-800 dark:text-zinc-100">
                      Spama düşen bekleyen e-posta yok
                    </p>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                      Kayıtlı müşterilerden Spam&apos;a düşen cevaplar doğrudan o müşterinin kartındaki{' '}
                      <strong>E-postalar</strong> sekmesine <strong>Spam</strong> rozetiyle düşer;
                      yeni adresler burada ayrı tutulur.
                    </p>
                  </>
                ) : section === 'supplier' ? (
                  <>
                    <Factory className="mx-auto h-8 w-8 text-zinc-400" />
                    <p className="mt-2 text-sm font-bold text-zinc-800 dark:text-zinc-100">
                      Otomatik ayrılan tedarikçi e-postası yok
                    </p>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                      Üretici, tedarikçi, satış sunumu ve hizmet teklifi içeren e-postalar burada
                      ayrı toplanır; dilerseniz yine tek tıkla müşteri yapabilirsiniz.
                    </p>
                  </>
                ) : (
                  <>
                    <Mail className="mx-auto h-8 w-8 text-zinc-400" />
                    <p className="mt-2 text-sm font-bold text-zinc-800 dark:text-zinc-100">
                      Onay bekleyen yeni aday e-posta yok
                    </p>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                      kadnargroup.com e-posta kutunuz her 10 dakikada bir otomatik taranır. Kayıtlı
                      müşterilerin gelen ve gönderilen mailleri doğrudan kendi kartlarındaki{' '}
                      <strong>E-postalar</strong> sekmesine (#1, #2 sıra nolu), ek dosyaları ise{' '}
                      <strong>Müşteri Dosyaları</strong> sekmesine düşer.
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="divide-y divide-zinc-200/80 overflow-hidden kcrm-card rounded-2xl shadow-xs dark:divide-zinc-800 ">
                {activeSectionItems.map((item) => {
                  const isSupplier = classifyInboundEmail(item) === 'supplier';
                  const isRead = inboundReadIds.includes(item.id);
                  const suggested = findSuggestedCustomerForInbound(
                    item,
                    customers,
                    customerEmails,
                  );
                  const isOpen = expandedItemId === item.id;
                  const isApproving = activeAction?.id === item.id && activeAction.mode === 'approve';
                  const isLinking = activeAction?.id === item.id && activeAction.mode === 'link';
                  const isBusy = busyId === item.id;
                  const itemPanelId = `${mode}-inbound-item-${item.id}`;

                  const stripeClass = item.isSpam
                    ? isRead
                      ? 'border-s-rose-200 dark:border-s-rose-950'
                      : 'border-s-rose-500 dark:border-s-rose-400'
                    : isRead
                      ? 'border-s-transparent'
                      : isSupplier
                        ? 'border-s-amber-500 dark:border-s-amber-400'
                        : 'border-s-sky-500 dark:border-s-sky-400';

                  const isSelected = visibleSelectedSet.has(item.id);
                  const bgClass = isSelected
                    ? 'bg-amber-50/75 dark:bg-amber-950/25'
                    : !isRead
                      ? 'bg-white dark:bg-zinc-900'
                      : 'bg-zinc-100/75 dark:bg-zinc-950/70';

                  return (
                    <article
                      key={item.id}
                      data-testid={`inbound-email-row-${item.id}`}
                      data-read={isRead ? 'true' : 'false'}
                      className={`border-s-4 transition ${stripeClass} ${bgClass}`}
                    >
                      {/* Compact single-line header row (checkbox separate from expand button) */}
                      <div className="flex items-center">
                        <div className="flex shrink-0 items-center ps-2.5 sm:ps-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectItem(item.id)}
                            aria-label={`${item.subject || item.fromEmail} e-postasını seç`}
                            className="h-4 w-4 cursor-pointer rounded border-zinc-300 accent-[#F39211] focus-visible:outline-2 focus-visible:outline-[#F39211] dark:border-zinc-600"
                          />
                        </div>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={isOpen ? itemPanelId : undefined}
                          onClick={() => toggleRowExpanded(item.id, isOpen, isRead, true)}
                          className="flex min-w-0 flex-1 items-center gap-1.5 px-2.5 py-2.5 text-start transition hover:bg-zinc-200/40 focus-visible:outline-2 focus-visible:outline-[#F39211] sm:gap-2.5 sm:px-3 dark:hover:bg-zinc-800/60"
                        >
                        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
                          {!isRead && (
                            <span
                              title="Okunmadı"
                              aria-label="Okunmadı"
                              className="inline-block h-2 w-2 shrink-0 rounded-full bg-sky-600 dark:bg-sky-400"
                            />
                          )}
                          {item.isSpam ? (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
                              <ShieldAlert className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>Spam</span>
                            </span>
                          ) : isSupplier ? (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
                              <Factory className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>Tedarikçi</span>
                            </span>
                          ) : suggested ? (
                            <span
                              title={`Mevcut müşteri eşleşmesi: ${suggested.customer.companyName}`}
                              className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-900 dark:bg-sky-950/70 dark:text-sky-200"
                            >
                              <Link2 className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>Eşleşme</span>
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
                              <UserPlus className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>Yeni Müşteri</span>
                            </span>
                          )}
                          <span
                            className={`min-w-0 truncate text-xs sm:text-[13px] ${
                              !isRead
                                ? 'font-extrabold text-zinc-950 dark:text-white'
                                : 'font-normal text-zinc-600 dark:text-zinc-400'
                            }`}
                          >
                            {item.subject || '(Konusuz E-posta)'}
                          </span>
                        </div>

                        {item.attachments.length > 0 && (
                          <span
                            title={`${item.attachments.length} ek dosya`}
                            className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                          >
                            <Paperclip className="h-3 w-3" aria-hidden="true" />
                            <span>{item.attachments.length}</span>
                          </span>
                        )}

                        <time
                          dateTime={item.receivedAt}
                          className={`shrink-0 whitespace-nowrap text-[10px] sm:text-[11px] ${
                            !isRead
                              ? 'font-bold text-zinc-900 dark:text-zinc-100'
                              : 'font-normal text-zinc-500 dark:text-zinc-500'
                          }`}
                        >
                          {formatEmailDateTime(item.receivedAt)}
                        </time>

                        <span className="shrink-0 text-zinc-400">
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                        </button>
                        {!isOpen && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInboundEmailRead(item.id, !isRead);
                            }}
                            title={isRead ? 'Okunmadı işaretle' : 'Okundu işaretle'}
                            aria-label={
                              isRead
                                ? `${item.fromEmail} mailini okunmadı olarak işaretle`
                                : `${item.fromEmail} mailini okundu olarak işaretle`
                            }
                            className={`mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition focus-visible:outline-2 focus-visible:outline-[#F39211] ${
                              isRead
                                ? 'border-transparent text-zinc-400 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:text-zinc-500 dark:hover:border-sky-800 dark:hover:bg-sky-950/60 dark:hover:text-sky-300'
                                : 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                            }`}
                          >
                            {isRead ? (
                              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>

                      {/* Expanded Full Email Panel */}
                      {isOpen && (
                        <div
                          id={itemPanelId}
                          className="space-y-3 border-t border-zinc-200/75 px-3 pt-3 pb-3.5 sm:px-4 dark:border-zinc-800"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 space-y-1">
                              <h3 className="break-words text-sm font-extrabold text-zinc-900 dark:text-white">
                                {item.subject || '(Konusuz E-posta)'}
                              </h3>
                              <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                                <span className="min-w-0 break-all">
                                  <strong className="font-semibold text-zinc-800 dark:text-zinc-100">
                                    Kimden:
                                  </strong>{' '}
                                  {item.fromName ? `${item.fromName} · ` : ''}
                                  <span className="font-semibold kcrm-orange-text">{item.fromEmail}</span>
                                </span>
                                {item.toEmail && (
                                  <span className="min-w-0 break-all">
                                    <strong className="font-semibold text-zinc-800 dark:text-zinc-100">
                                      Kime:
                                    </strong>{' '}
                                    {item.toEmail}
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setInboundEmailRead(item.id, !isRead)}
                              aria-label={
                                isRead
                                  ? `${item.fromEmail} mailini okunmadı olarak işaretle`
                                  : `${item.fromEmail} mailini okundu olarak işaretle`
                              }
                              className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                                isRead
                                  ? 'border-zinc-300 bg-white text-zinc-700 hover:border-sky-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                                  : 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                              }`}
                            >
                              {isRead ? (
                                <>
                                  <Mail className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                                  <span>Okunmadı İşaretle</span>
                                </>
                              ) : (
                                <>
                                  <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Okundu İşaretle</span>
                                </>
                              )}
                            </button>
                          </div>

                          {item.snippet && (
                            <div className="rounded-xl border border-zinc-200/80 bg-white p-3 text-xs leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200">
                              <p className="whitespace-pre-wrap break-words">{item.snippet}</p>
                            </div>
                          )}

                          {suggested && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-3 py-2 text-xs dark:border-sky-900/70 dark:bg-sky-950/40">
                              <p className="min-w-0 flex-1 text-sky-900 dark:text-sky-100">
                                <span className="font-bold">Mevcut müşteri eşleşmesi:</span>{' '}
                                <span className="font-extrabold">{suggested.customer.companyName}</span>{' '}
                                <span className="text-[11px] opacity-80">
                                  (
                                  {suggested.reason === 'email'
                                    ? 'aynı adres'
                                    : suggested.reason === 'thread'
                                      ? 'aynı yazışma zinciri'
                                      : 'aynı şirket alan adı'}
                                  )
                                </span>
                              </p>
                              {writable && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleQuickLinkSuggested(item, suggested.customer.id)}
                                  aria-label={`${item.fromEmail} mailini ${suggested.customer.companyName} müşterisine bağla`}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-800 disabled:opacity-60"
                                >
                                  <Link2 className="h-3 w-3" />
                                  <span>Kartına Bağla</span>
                                </button>
                              )}
                            </div>
                          )}

                          {/* Attachment Chips */}
                          {item.attachments.length > 0 && (
                            <div className="space-y-1">
                              <p className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                                Ek Dosyalar ({item.attachments.length}) — Onaylandığında Müşteri Dosyaları&apos;na
                                kaydedilir:
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {item.attachments.map((att) => (
                                  <span
                                    key={`${item.id}_att_${att.index}`}
                                    className={`inline-flex max-w-full items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                                      att.supported
                                        ? 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200'
                                        : 'border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400'
                                    }`}
                                  >
                                    <Paperclip className="h-3 w-3 shrink-0" />
                                    <span className="truncate">{att.fileName}</span>
                                    {att.fileSize > 0 && (
                                      <span className="shrink-0 opacity-75">
                                        ({formatFileSize(att.fileSize)})
                                      </span>
                                    )}
                                    {!att.supported && (
                                      <span className="shrink-0 text-[10px]">· Desteklenmiyor</span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Action Buttons */}
                          {writable && (
                            <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200/75 pt-3 dark:border-zinc-800">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  isApproving ? setActiveAction(null) : startApprove(item)
                                }
                                aria-label={`${item.fromEmail} adresini yeni müşteri olarak ekle`}
                                className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs disabled:opacity-60"
                              >
                                <UserPlus className="h-3.5 w-3.5" />
                                <span>Müşteri Olarak Ekle</span>
                              </button>

                              {customers.length > 0 && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => (isLinking ? setActiveAction(null) : startLink(item))}
                                  aria-label={`${item.fromEmail} e-postasını mevcut bir müşteriye bağla`}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                                >
                                  <Link2 className="h-3.5 w-3.5 text-sky-600" />
                                  <span>Mevcut Müşteriye Bağla</span>
                                </button>
                              )}

                              {item.isSpam && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleMarkNotSpam(item)}
                                  aria-label={`${item.fromEmail} adresini spam değil olarak işaretle`}
                                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  <span>Spam Değil</span>
                                </button>
                              )}

                              <div className="ms-auto flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDismiss(item)}
                                  aria-label={`${item.fromEmail} aday e-postasını arşivle`}
                                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-60 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                                >
                                  <Archive className="h-3.5 w-3.5" />
                                  <span>Yoksay</span>
                                </button>
                                {confirmDelete?.mode === 'single' && confirmDelete.id === item.id ? (
                                  <div className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 dark:border-rose-800 dark:bg-rose-950/60">
                                    <span className="text-[11px] font-bold text-rose-800 dark:text-rose-200">
                                      Silinsin mi?
                                    </span>
                                    <button
                                      type="button"
                                      disabled={bulkDeleting}
                                      onClick={() => void handleConfirmDelete([item.id])}
                                      className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                                    >
                                      Sil
                                    </button>
                                    <button
                                      type="button"
                                      disabled={bulkDeleting}
                                      onClick={() => setConfirmDelete(null)}
                                      className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300"
                                    >
                                      Vazgeç
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isBusy || bulkDeleting}
                                    onClick={() => setConfirmDelete({ mode: 'single', id: item.id })}
                                    aria-label={`${item.fromEmail} e-postasını sil`}
                                    className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 dark:text-rose-400 dark:hover:bg-rose-950/50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Sil</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Inline Quick Approve Form */}
                          {isApproving && writable && (
                      <form
                        onSubmit={(e) => void handleSubmitApprove(e, item)}
                        className="mt-3 space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/20"
                      >
                        <p className="text-xs font-extrabold text-zinc-900 dark:text-white">
                          Yeni Müşteri Kartı Bilgileri (E-posta E-postalar sekmesine, ekler Müşteri
                          Dosyaları&apos;na aktarılacak)
                        </p>

                        {formError && (
                          <p
                            role="alert"
                            className="rounded-lg bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200"
                          >
                            {formError}
                          </p>
                        )}

                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                              Firma / Müşteri Adı *
                            </label>
                            <input
                              type="text"
                              required
                              aria-label="Firma veya müşteri adı"
                              value={companyName}
                              onChange={(e) => setCompanyName(e.target.value)}
                              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                              Yetkili Kişi
                            </label>
                            <input
                              type="text"
                              aria-label="Yetkili kişi adı"
                              value={contactName}
                              onChange={(e) => setContactName(e.target.value)}
                              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                              Ülke *
                            </label>
                            <input
                              type="text"
                              required
                              aria-label="Müşteri ülkesi"
                              value={country}
                              onChange={(e) => setCountry(e.target.value)}
                              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                              Telefon (Varsa)
                            </label>
                            <input
                              type="text"
                              aria-label="Müşteri telefonu"
                              placeholder="+49..."
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                              Ürün Grubu
                            </label>
                            <select
                              aria-label="Ürün grubu seçin"
                              value={productGroup}
                              onChange={(e) => setProductGroup(e.target.value as ProductGroup)}
                              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                            >
                              {Object.entries(PRODUCT_GROUP_LABELS).map(([key, label]) => (
                                <option key={key} value={key}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                              Sorumlu Temsilci
                            </label>
                            <select
                              aria-label="Sorumlu temsilci seçin"
                              value={assignedTo}
                              onChange={(e) => setAssignedTo(e.target.value)}
                              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                            >
                              {activeUsers.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.fullName}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveAction(null)}
                            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800"
                          >
                            Vazgeç
                          </button>
                          <button
                            type="submit"
                            disabled={isBusy}
                            className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs disabled:opacity-60"
                          >
                            {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            <span>Onayla &amp; Müşteri Kartını Aç</span>
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Inline Link to Existing Customer Form */}
                    {isLinking && writable && (
                      <form
                        onSubmit={(e) => void handleSubmitLink(e, item)}
                        className="mt-3 space-y-2.5 rounded-xl border border-sky-200 bg-sky-50/60 p-3.5 dark:border-sky-900/60 dark:bg-sky-950/20"
                      >
                        <p className="text-xs font-extrabold text-zinc-900 dark:text-white">
                          E-postayı ve eklerini mevcut bir müşterinin kartına aktar
                        </p>

                        {formError && (
                          <p
                            role="alert"
                            className="rounded-lg bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200"
                          >
                            {formError}
                          </p>
                        )}

                        <div className="relative">
                          <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                          <input
                            type="search"
                            aria-label="Bağlanacak müşteriyi ara"
                            placeholder="Müşteri veya firma ara..."
                            value={customerQuery}
                            onChange={(e) => {
                              const nextQ = e.target.value;
                              setCustomerQuery(nextQ);
                              const firstMatch = customers.find((c) =>
                                matchesCustomerLinkQuery(c, nextQ),
                              );
                              setTargetCustomerId(firstMatch?.id ?? '');
                            }}
                            className="w-full rounded-lg border border-zinc-300 bg-white py-1.5 ps-8 pe-2.5 text-xs text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                          />
                        </div>

                        <select
                          aria-label="Aktarılacak müşteri"
                          value={effectiveTargetCustomerId}
                          disabled={filteredCustomersForLink.length === 0}
                          onChange={(e) => setTargetCustomerId(e.target.value)}
                          className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-900 focus:border-[#F39211] focus:outline-none disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                        >
                          {filteredCustomersForLink.length === 0 ? (
                            <option value="">Eşleşen müşteri bulunamadı</option>
                          ) : (
                            <>
                              {!effectiveTargetCustomerId && (
                                <option value="">— Müşteri seçin —</option>
                              )}
                              {filteredCustomersForLink.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.companyName} ({c.country}) {c.email ? `· ${c.email}` : ''}
                                </option>
                              ))}
                            </>
                          )}
                        </select>

                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveAction(null)}
                            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800"
                          >
                            Vazgeç
                          </button>
                          <button
                            type="submit"
                            disabled={isBusy || !effectiveTargetCustomerId}
                            className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs disabled:opacity-60"
                          >
                            {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            <span>Seçili Müşteriye Aktar</span>
                          </button>
                        </div>
                      </form>
                    )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Matched & Archived History Section */}
        {section === 'history' && (
          <div id={panelId} role="tabpanel" aria-labelledby={tabId('history')}>
            {historyItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-6 text-center text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
                Henüz otomatik eşleşen veya arşivlenen e-posta kaydı yok.
              </div>
            ) : (
              <div className="divide-y divide-zinc-200/80 overflow-hidden kcrm-card rounded-2xl shadow-xs dark:divide-zinc-800 ">
                {historyItems.map((item) => {
                  const matchedCustomer = item.matchedCustomerId
                    ? customers.find((c) => c.id === item.matchedCustomerId)
                    : undefined;
                  const isOpen = expandedItemId === item.id;
                  const isSelected = visibleSelectedSet.has(item.id);
                  const histPanelId = `${mode}-inbound-item-${item.id}`;

                  return (
                    <article
                      key={item.id}
                      data-testid={`inbound-history-row-${item.id}`}
                      className={`transition ${
                        isSelected
                          ? 'bg-amber-50/75 dark:bg-amber-950/25'
                          : isOpen
                            ? 'bg-zinc-50/60 dark:bg-zinc-950/40'
                            : 'bg-zinc-100/60 dark:bg-zinc-950/55'
                      }`}
                    >
                      <div className={`flex items-center gap-1.5 sm:gap-2 ${matchedCustomer ? 'pe-2 sm:pe-3' : ''}`}>
                        {writable && (
                          <div className="flex shrink-0 items-center ps-2.5 sm:ps-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectItem(item.id)}
                              aria-label={`${item.subject || item.fromEmail} e-postasını seç`}
                              className="h-4 w-4 cursor-pointer rounded border-zinc-300 accent-[#F39211] focus-visible:outline-2 focus-visible:outline-[#F39211] dark:border-zinc-600"
                            />
                          </div>
                        )}
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={isOpen ? histPanelId : undefined}
                          onClick={() => toggleRowExpanded(item.id, isOpen, true, false)}
                          className="flex min-w-0 flex-1 items-center gap-1.5 px-2.5 py-2.5 text-start transition hover:bg-zinc-200/40 focus-visible:outline-2 focus-visible:outline-[#F39211] sm:gap-2.5 sm:px-3 dark:hover:bg-zinc-800/60"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
                            <span className="shrink-0">{statusBadge(item.status)}</span>
                            <span className="min-w-0 truncate text-xs font-semibold text-zinc-800 sm:text-[13px] dark:text-zinc-200">
                              {item.subject || '(Konusuz E-posta)'}
                            </span>
                          </div>

                          {item.attachments.length > 0 && (
                            <span
                              title={`${item.attachments.length} ek dosya`}
                              className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                            >
                              <Paperclip className="h-3 w-3" aria-hidden="true" />
                              <span>{item.attachments.length}</span>
                            </span>
                          )}

                          <time
                            dateTime={item.receivedAt}
                            className="shrink-0 whitespace-nowrap text-[10px] font-medium text-zinc-500 sm:text-[11px] dark:text-zinc-400"
                          >
                            {formatEmailDateTime(item.receivedAt)}
                          </time>

                          <span className="shrink-0 text-zinc-400">
                            {isOpen ? (
                              <ChevronUp className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                        </button>

                        {matchedCustomer && (
                          <button
                            type="button"
                            onClick={() => {
                              if (mode === 'modal') {
                                setOpen(false);
                              }
                              openCustomer(matchedCustomer.id, false, 'emails');
                            }}
                            aria-label={`${matchedCustomer.companyName} kartını aç`}
                            className="hidden shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-800 hover:border-[#F39211] sm:inline-flex dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                          >
                            <span className="max-w-[120px] truncate">{matchedCustomer.companyName}</span>
                            <ArrowUpRight className="h-3 w-3 shrink-0 text-[#F39211]" />
                          </button>
                        )}
                      </div>

                      {isOpen && (
                        <div
                          id={histPanelId}
                          className="space-y-2.5 border-t border-zinc-200/75 px-3 pt-3 pb-3.5 sm:px-4 dark:border-zinc-800"
                        >
                          <div className="space-y-1">
                            <h3 className="break-words text-sm font-extrabold text-zinc-900 dark:text-white">
                              {item.subject || '(Konusuz E-posta)'}
                            </h3>
                            <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                              <span className="min-w-0 break-all">
                                <strong className="font-semibold text-zinc-800 dark:text-zinc-100">
                                  Kimden:
                                </strong>{' '}
                                {item.fromName ? `${item.fromName} · ` : ''}
                                {item.fromEmail}
                              </span>
                              {item.toEmail && (
                                <span className="min-w-0 break-all">
                                  <strong className="font-semibold text-zinc-800 dark:text-zinc-100">
                                    Kime:
                                  </strong>{' '}
                                  {item.toEmail}
                                </span>
                              )}
                            </div>
                          </div>

                          {item.snippet && (
                            <div className="rounded-xl border border-zinc-200/80 bg-white p-3 text-xs leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200">
                              <p className="whitespace-pre-wrap break-words">{item.snippet}</p>
                            </div>
                          )}

                          {item.attachments.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {item.attachments.map((att) => (
                                <span
                                  key={`${item.id}_hist_att_${att.index}`}
                                  className={`inline-flex max-w-full items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                                    att.supported
                                      ? 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200'
                                      : 'border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400'
                                  }`}
                                >
                                  <Paperclip className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{att.fileName}</span>
                                  {att.fileSize > 0 && (
                                    <span className="shrink-0 opacity-75">
                                      ({formatFileSize(att.fileSize)})
                                    </span>
                                  )}
                                </span>
                              ))}
                            </div>
                          )}

                          {(matchedCustomer || writable) && (
                            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                              {writable && (
                                confirmDelete?.mode === 'single' && confirmDelete.id === item.id ? (
                                  <div className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 dark:border-rose-800 dark:bg-rose-950/60">
                                    <span className="text-[11px] font-bold text-rose-800 dark:text-rose-200">
                                      Silinsin mi?
                                    </span>
                                    <button
                                      type="button"
                                      disabled={bulkDeleting}
                                      onClick={() => void handleConfirmDelete([item.id])}
                                      className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                                    >
                                      Sil
                                    </button>
                                    <button
                                      type="button"
                                      disabled={bulkDeleting}
                                      onClick={() => setConfirmDelete(null)}
                                      className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300"
                                    >
                                      Vazgeç
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={bulkDeleting}
                                    onClick={() => setConfirmDelete({ mode: 'single', id: item.id })}
                                    aria-label={`${item.fromEmail} e-postasını sil`}
                                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 dark:text-rose-400 dark:hover:bg-rose-950/50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Sil</span>
                                  </button>
                                )
                              )}
                              {matchedCustomer && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (mode === 'modal') {
                                      setOpen(false);
                                    }
                                    openCustomer(matchedCustomer.id, false, 'emails');
                                  }}
                                  aria-label={`${matchedCustomer.companyName} müşteri kartını aç`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 hover:border-[#F39211] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                                >
                                  <span>{matchedCustomer.companyName} — Müşteri Kartını Aç</span>
                                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#F39211]" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
  );

  if (mode === 'page') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white sm:text-2xl">
              {headerTitle}
            </h1>
            <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
              {headerSubtitle}
            </p>
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs dark:border-[#2E3038] dark:bg-[#16171A] sm:p-4">
          {inboxContent}
        </div>
      </div>
    );
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={headerTitle}
      subtitle={headerSubtitle}
      maxWidthClass="max-w-3xl"
    >
      {inboxContent}
    </Modal>
  );
}

export function InboundEmailInboxModal() {
  return <InboundEmailInboxShell mode="modal" />;
}

export function InboundEmailInboxPage() {
  return <InboundEmailInboxShell mode="page" />;
}
