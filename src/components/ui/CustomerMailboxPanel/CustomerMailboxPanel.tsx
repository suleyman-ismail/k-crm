import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FolderOpen,
  Loader2,
  Mail,
  MailOpen,
  MessageSquarePlus,
  Paperclip,
  RefreshCw,
  Reply,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  filterAndSortCustomerEmails,
  formatEmailDateTime,
  getUnreadInboundEmailSummary,
  isInboundEmailUnread,
  sequenceCustomerEmails,
  type CustomerEmailFilter,
  type CustomerEmailOrder,
  type SequencedCustomerEmail,
} from '@/domain/customerEmails';
import { canWrite } from '@/domain/permissions';
import { formatFileSize } from '@/domain/pricing';
import { Modal } from '@/components/ui/Modal/Modal';
import { useCrmStore } from '@/store/useCrmStore';
import type {
  Customer,
  CustomerDetailTab,
  CustomerEmailAttachmentRef,
  WorkspaceItem,
} from '@/types/crm';

export interface CustomerMailboxPanelProps {
  customer: Customer;
  onComposeNew?: () => void;
  onReply?: (email: SequencedCustomerEmail) => void;
  onOpenFilesTab?: (tab: Extract<CustomerDetailTab, 'client_files' | 'our_docs'>) => void;
}

export function CustomerMailboxPanel({
  customer,
  onComposeNew,
  onReply,
  onOpenFilesTab,
}: CustomerMailboxPanelProps) {
  const user = useCrmStore((s) => s.user);
  const users = useCrmStore((s) => s.users);
  const customerEmails = useCrmStore((s) => s.customerEmails);
  const emailReadAtByCustomer = useCrmStore((s) => s.emailReadAtByCustomer);
  const emailReadIds = useCrmStore((s) => s.emailReadIds);
  const emailUnreadIds = useCrmStore((s) => s.emailUnreadIds);
  const markCustomerEmailsRead = useCrmStore((s) => s.markCustomerEmailsRead);
  const setCustomerEmailRead = useCrmStore((s) => s.setCustomerEmailRead);
  const setCustomerEmailsRead = useCrmStore((s) => s.setCustomerEmailsRead);
  const deleteCustomerEmails = useCrmStore((s) => s.deleteCustomerEmails);
  const workspaceItems = useCrmStore((s) => s.workspaceItems);
  const itemComments = useCrmStore((s) => s.itemComments);
  const addItemComment = useCrmStore((s) => s.addItemComment);
  const deleteItemComment = useCrmStore((s) => s.deleteItemComment);
  const inboundSyncing = useCrmStore((s) => s.inboundSyncing);
  const syncInboundEmailsNow = useCrmStore((s) => s.syncInboundEmailsNow);
  const markEmailNotSpam = useCrmStore((s) => s.markEmailNotSpam);
  const pushToast = useCrmStore((s) => s.pushToast);

  const writable = canWrite(user);

  const [filter, setFilter] = useState<CustomerEmailFilter>('all');
  const [order, setOrder] = useState<CustomerEmailOrder>('newest');
  const [query, setQuery] = useState('');
  const [expandedEmailId, setExpandedEmailId] = useState<string | null>(null);
  const [bubbleEmailId, setBubbleEmailId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<
    { mode: 'bulk' } | { mode: 'single'; id: string } | null
  >(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  useEffect(() => {
    setFilter('all');
    setOrder('newest');
    setQuery('');
    setExpandedEmailId(null);
    setBubbleEmailId(null);
    setCommentText('');
    setSelectedIds([]);
    setConfirmDelete(null);
  }, [customer.id]);

  // Strictly isolated to this customer profile; assigns permanent #1..#N sequence numbers
  const sequenced = useMemo(
    () => sequenceCustomerEmails(customerEmails, customer.id),
    [customerEmails, customer.id],
  );

  const inboundTotal = useMemo(
    () => sequenced.filter((item) => item.direction === 'inbound').length,
    [sequenced],
  );
  const outboundTotal = sequenced.length - inboundTotal;

  const visibleEmails = useMemo(
    () => filterAndSortCustomerEmails(sequenced, { filter, order, query }),
    [sequenced, filter, order, query],
  );

  const visibleEmailIdSet = useMemo(
    () => new Set(visibleEmails.map((em) => em.id)),
    [visibleEmails],
  );
  const visibleSelectedIds = useMemo(
    () => selectedIds.filter((id) => visibleEmailIdSet.has(id)),
    [selectedIds, visibleEmailIdSet],
  );
  const visibleSelectedSet = useMemo(() => new Set(visibleSelectedIds), [visibleSelectedIds]);
  const selectedInboundIds = useMemo(
    () =>
      visibleEmails
        .filter((em) => em.direction === 'inbound' && visibleSelectedSet.has(em.id))
        .map((em) => em.id),
    [visibleEmails, visibleSelectedSet],
  );
  const allVisibleSelected =
    visibleEmails.length > 0 && visibleSelectedIds.length === visibleEmails.length;
  const someVisibleSelected = visibleSelectedIds.length > 0 && !allVisibleSelected;

  const toggleSelectEmail = (id: string) => {
    setConfirmDelete(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllVisible = () => {
    setConfirmDelete(null);
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleEmails.map((em) => em.id));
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
      await deleteCustomerEmails(idsToDelete);
      const deletedSet = new Set(idsToDelete);
      setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      setExpandedEmailId((prev) => (prev && deletedSet.has(prev) ? null : prev));
      setConfirmDelete(null);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'E-postalar silinemedi.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const customerFilesById = useMemo(() => {
    const map = new Map<string, WorkspaceItem>();
    for (const item of workspaceItems) {
      if (item.customerId === customer.id && item.bucket !== 'note') {
        map.set(item.id, item);
      }
    }
    return map;
  }, [workspaceItems, customer.id]);

  const usersById = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of users) {
      map.set(u.id, u.fullName);
    }
    return map;
  }, [users]);

  const emailCommentsMap = useMemo(() => {
    const map = new Map<string, typeof itemComments>();
    for (const c of itemComments) {
      if (c.customerId !== customer.id) continue;
      const list = map.get(c.itemId);
      if (list) list.push(c);
      else map.set(c.itemId, [c]);
    }
    return map;
  }, [itemComments, customer.id]);

  const activeBubbleEmail = useMemo(
    () => (bubbleEmailId ? sequenced.find((e) => e.id === bubbleEmailId) ?? null : null),
    [bubbleEmailId, sequenced],
  );

  const activeBubbleComments = useMemo(() => {
    if (!activeBubbleEmail) return [];
    const list = emailCommentsMap.get(activeBubbleEmail.id) ?? [];
    return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [activeBubbleEmail, emailCommentsMap]);

  const handleAddEmailComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeBubbleEmail || !commentText.trim() || !writable) return;
    await addItemComment(activeBubbleEmail.id, customer.id, commentText.trim());
    setCommentText('');
  };

  const resolveLinkedWorkspaceItem = (
    att: CustomerEmailAttachmentRef,
    direction: 'inbound' | 'outbound',
  ): WorkspaceItem | undefined => {
    if (att.workspaceItemId && customerFilesById.has(att.workspaceItemId)) {
      return customerFilesById.get(att.workspaceItemId);
    }
    const targetName = att.fileName.trim().toLowerCase();
    if (!targetName) return undefined;
    const preferredBucket = direction === 'inbound' ? 'client_file' : 'our_doc';
    for (const item of customerFilesById.values()) {
      if (item.bucket === preferredBucket && item.fileName.trim().toLowerCase() === targetName) {
        return item;
      }
    }
    return undefined;
  };

  const handleSyncClick = async () => {
    if (!writable || inboundSyncing) return;
    try {
      await syncInboundEmailsNow();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'E-postalar taranamadı.');
    }
  };

  const toggleExpanded = (id: string, currentlyOpen: boolean, isUnread: boolean) => {
    const nextOpen = !currentlyOpen;
    setExpandedEmailId(nextOpen ? id : null);
    if (nextOpen && isUnread) {
      setCustomerEmailRead(id, true);
    }
  };

  const unreadSummary = getUnreadInboundEmailSummary(
    customerEmails,
    customer.id,
    emailReadAtByCustomer,
    emailReadIds,
    emailUnreadIds,
  );

  return (
    <section
      aria-label={`${customer.companyName} e-posta kutusu`}
      className="space-y-3"
    >
      {/* Customer Mailbox Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 kcrm-card rounded-2xl p-4 shadow-xs ">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Mail className="h-4 w-4 shrink-0 text-[#F39211]" />
            <h2 className="text-sm font-extrabold text-zinc-900 dark:text-white">
              Müşteri E-posta Kutusu
            </h2>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              {sequenced.length} ileti
            </span>
            {unreadSummary.count > 0 && (
              <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                {unreadSummary.count} okunmamış
              </span>
            )}
          </div>
          <p className="break-words text-xs text-zinc-600 dark:text-zinc-400">
            {customer.email ? (
              <>
                Kayıtlı adres:{' '}
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {customer.email}
                </span>{' '}
                · Gelen ve gönderilen tüm e-postalar tarih sırasına göre{' '}
                <span className="font-semibold">#1, #2</span> numarasıyla yalnızca bu müşterinin
                profilinde tutulur; Notlar&apos;a karışmaz.
              </>
            ) : (
              'Bu müşteride henüz e-posta adresi kayıtlı değil. Düzenle düğmesinden e-posta eklediğinizde gelen ve gönderilen tüm mailler burada otomatik sıralanır.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadSummary.count > 0 && (
            <button
              type="button"
              onClick={() => markCustomerEmailsRead(customer.id)}
              aria-label="Bu müşterideki tüm gelen e-postaları okundu olarak işaretle"
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
            >
              <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tümünü Okundu Yap</span>
            </button>
          )}
          {writable && (
            <>
              <button
                type="button"
                disabled={inboundSyncing}
                onClick={() => void handleSyncClick()}
                aria-label="Bu müşteri için gelen ve gönderilen Gmail iletilerini şimdi tara"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-bold text-zinc-800 transition hover:border-[#F39211] hover:bg-orange-50/50 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-[#F39211] ${inboundSyncing ? 'animate-spin' : ''}`} />
                <span>{inboundSyncing ? 'Taranıyor...' : 'E-postaları Şimdi Tara'}</span>
              </button>

              {onComposeNew && (
                <button
                  type="button"
                  onClick={onComposeNew}
                  aria-label={`${customer.companyName} müşterisine yeni e-posta gönder`}
                  className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs shadow-xs"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Yeni E-posta Gönder</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Filter, Search & Sort Direction Bar */}
      {sequenced.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 p-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/70">
          <div
            role="group"
            aria-label="E-posta yönü filtresi"
            className="flex flex-wrap items-center gap-1"
          >
            <button
              type="button"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                filter === 'all'
                  ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              Tümü ({sequenced.length})
            </button>
            <button
              type="button"
              aria-pressed={filter === 'inbound'}
              onClick={() => setFilter('inbound')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                filter === 'inbound'
                  ? 'bg-sky-600 text-white'
                  : 'text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <ArrowDownLeft className="h-3.5 w-3.5" />
              <span>Gelen ({inboundTotal})</span>
            </button>
            <button
              type="button"
              aria-pressed={filter === 'outbound'}
              onClick={() => setFilter('outbound')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                filter === 'outbound'
                  ? 'bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-950'
                  : 'text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Gönderilen ({outboundTotal})</span>
            </button>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Müşteri e-postalarında ara"
                placeholder="Konu, içerik, #no veya ek ara..."
                className="w-full rounded-xl border border-zinc-300 bg-white py-1.5 ps-8 pe-2.5 text-xs text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={() => setOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              aria-label="E-posta sıralama yönünü değiştir"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-bold text-zinc-800 transition hover:border-[#F39211] sm:w-auto dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-[#F39211]" />
              <span>
                {order === 'newest'
                  ? `En Yeni Üstte (#${sequenced.length} → #1)`
                  : `Eskiden Yeniye (#1 → #${sequenced.length})`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Email Timeline List */}
      {sequenced.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
          <Mail className="mx-auto h-9 w-9 text-zinc-400" />
          <p className="mt-2 text-sm font-extrabold text-zinc-800 dark:text-zinc-100">
            Bu müşteriye ait e-posta kaydı henüz yok
          </p>
          <p className="mx-auto mt-1 max-w-lg text-xs text-zinc-600 dark:text-zinc-400">
            K CRM içinden gönderdiğiniz teklif/mailler anında, Gmail üzerinden müşteriden gelen
            veya sizin yanıtladığınız iletiler ise otomatik taramayla tarih ve{' '}
            <span className="font-semibold">#1, #2</span> sıra numarasıyla burada listelenir.
          </p>
          {writable && onComposeNew && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onComposeNew}
                aria-label={`${customer.companyName} için ilk e-postayı gönder`}
                className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs shadow-xs"
              >
                <Send className="h-3.5 w-3.5" />
                <span>İlk E-postayı Gönder</span>
              </button>
            </div>
          )}
        </div>
      ) : visibleEmails.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-6 text-center text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
          Seçili filtre veya aramayla eşleşen e-posta bulunamadı.
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Gmail-style Selection & Bulk Action Bar */}
          <div
            data-testid="mailbox-bulk-bar"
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
                  checked={allVisibleSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someVisibleSelected;
                  }}
                  onChange={toggleSelectAllVisible}
                  aria-label="Görünür tüm müşteri e-postalarını seç"
                  className="h-4 w-4 rounded border-zinc-300 accent-[#F39211] focus-visible:outline-2 focus-visible:outline-[#F39211] dark:border-zinc-600"
                />
                <span className="font-bold text-zinc-700 dark:text-zinc-200">
                  {visibleSelectedIds.length > 0
                    ? `${visibleSelectedIds.length} seçildi`
                    : 'Tümünü Seç'}
                </span>
              </label>

              {selectedInboundIds.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setCustomerEmailsRead(selectedInboundIds, true)}
                    aria-label="Seçili gelen e-postaları okundu olarak işaretle"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-[11px] font-bold text-zinc-800 hover:border-sky-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    <MailOpen className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                    <span>Okundu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerEmailsRead(selectedInboundIds, false)}
                    aria-label="Seçili gelen e-postaları okunmadı olarak işaretle"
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
                      aria-label="Seçili müşteri e-postalarını silmeyi onayla"
                      className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      {bulkDeleting && <Loader2 className="h-3 w-3 animate-spin" />}
                      <span>Evet, Sil</span>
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
                    onClick={() => setConfirmDelete({ mode: 'bulk' })}
                    aria-label="Seçili müşteri e-postalarını sil"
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
                aria-label="Seçimi temizle"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Seçimi Temizle</span>
              </button>
            )}
          </div>

          <div className="overflow-hidden kcrm-card rounded-2xl shadow-xs divide-y divide-zinc-200/80  dark:divide-zinc-800">
          {visibleEmails.map((email) => {
            const isInbound = email.direction === 'inbound';
            const isUnread = isInboundEmailUnread(
              email,
              emailReadAtByCustomer,
              emailReadIds,
              emailUnreadIds,
            );
            const bodyText = (email.bodyText || '').trim();
            const isOpen = expandedEmailId === email.id;
            const isSelected = visibleSelectedSet.has(email.id);
            const sentByName = email.sentByUserId ? usersById.get(email.sentByUserId) : undefined;
            const attachments = email.attachments ?? [];
            const emailComments = (emailCommentsMap.get(email.id) ?? []).slice().sort((a, b) =>
              a.createdAt.localeCompare(b.createdAt),
            );
            const commentsCount = emailComments.length;
            const visibleNoteChips = emailComments.slice(0, 2);
            const extraNotesCount = Math.max(0, commentsCount - visibleNoteChips.length);
            const panelId = `email-panel-${email.id}`;

            return (
              <article
                key={email.id}
                data-testid={`customer-email-card-${email.sequenceNumber}`}
                data-read={isUnread ? 'false' : 'true'}
                className={`border-s-4 transition ${
                  isUnread
                    ? 'border-s-sky-500 dark:border-s-sky-400'
                    : isInbound
                      ? 'border-s-transparent'
                      : 'border-s-slate-300 dark:border-s-slate-700'
                } ${
                  isSelected
                    ? 'bg-amber-50/75 dark:bg-amber-950/25'
                    : isUnread
                      ? 'bg-white dark:bg-zinc-900'
                      : 'bg-zinc-100/75 dark:bg-zinc-950/70'
                }`}
              >
                {/* Compact single-line header row (checkbox separate from expand button) */}
                <div className="flex items-center">
                  <div className="flex shrink-0 items-center ps-2.5 sm:ps-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectEmail(email.id)}
                      aria-label={`#${email.sequenceNumber} numaralı e-postayı seç`}
                      className="h-4 w-4 cursor-pointer rounded border-zinc-300 accent-[#F39211] focus-visible:outline-2 focus-visible:outline-[#F39211] dark:border-zinc-600"
                    />
                  </div>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? panelId : undefined}
                    onClick={() => toggleExpanded(email.id, isOpen, isUnread)}
                    className="flex min-w-0 flex-1 items-center gap-1.5 px-2.5 py-2.5 text-start transition hover:bg-zinc-200/40 focus-visible:outline-2 focus-visible:outline-[#F39211] sm:gap-2.5 sm:px-3 dark:hover:bg-zinc-800/60"
                  >
                  <span
                    className="inline-flex shrink-0 items-center rounded-md bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-extrabold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    #{email.sequenceNumber}
                  </span>

                  <span
                    title={isInbound ? 'Müşteriden Gelen' : 'Bizden Gönderilen'}
                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                      isInbound
                        ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-200'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {isInbound ? (
                      <ArrowDownLeft className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span className="sr-only">
                      {isInbound ? 'Müşteriden Gelen' : 'Bizden Gönderilen'}
                    </span>
                  </span>

                  <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
                    {isUnread && (
                      <span
                        title="Okunmadı"
                        aria-label="Okunmadı"
                        className="inline-block h-2 w-2 shrink-0 rounded-full bg-sky-600 dark:bg-sky-400"
                      />
                    )}
                    {email.isSpam && (
                      <span
                        title="Bu e-posta Gmail'de Spam klasöründeydi"
                        className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200"
                      >
                        <ShieldAlert className="h-2.5 w-2.5" aria-hidden="true" />
                        <span>Spam</span>
                      </span>
                    )}
                    <span
                      className={`min-w-0 truncate text-xs sm:text-[13px] ${
                        isUnread
                          ? 'font-extrabold text-zinc-950 dark:text-white'
                          : 'font-normal text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {email.subject || '(Konusuz E-posta)'}
                    </span>
                    {visibleNoteChips.length > 0 && (
                      <span
                        data-testid={`email-note-chips-${email.sequenceNumber}`}
                        className="flex shrink-0 items-center gap-1"
                      >
                        {visibleNoteChips.map((note, noteIdx) => (
                          <span
                            key={note.id}
                            title={note.body}
                            className={`max-w-[96px] truncate rounded-md border border-amber-300/80 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 sm:max-w-[150px] dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200 ${
                              noteIdx > 0 ? 'hidden sm:inline-block' : 'inline-block'
                            }`}
                          >
                            {note.body}
                          </span>
                        ))}
                        {extraNotesCount > 0 && (
                          <span
                            title={`${commentsCount} ekip notu`}
                            className="hidden shrink-0 rounded-md bg-[#1D1D1D] px-1.5 py-0.5 text-[10px] font-bold text-[#F39211] sm:inline-flex"
                          >
                            +{extraNotesCount}
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  {commentsCount > 0 && (
                    <span
                      title={`${commentsCount} ekip notu`}
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-[#1D1D1D] px-1.5 py-0.5 text-[10px] font-bold text-[#F39211] sm:hidden"
                    >
                      <MessageSquarePlus className="h-3 w-3" aria-hidden="true" />
                      <span>{commentsCount}</span>
                    </span>
                  )}

                  {attachments.length > 0 && (
                    <span
                      title={`${attachments.length} ek dosya`}
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                    >
                      <Paperclip className="h-3 w-3" aria-hidden="true" />
                      <span>{attachments.length}</span>
                    </span>
                  )}

                  <time
                    dateTime={email.occurredAt}
                    className={`shrink-0 whitespace-nowrap text-[10px] sm:text-[11px] ${
                      isUnread
                        ? 'font-bold text-zinc-900 dark:text-zinc-100'
                        : 'font-normal text-zinc-500 dark:text-zinc-500'
                    }`}
                  >
                    {formatEmailDateTime(email.occurredAt)}
                  </time>

                  <span className="shrink-0 text-zinc-400 dark:text-zinc-400">
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  </button>
                  {isInbound && !isOpen && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCustomerEmailRead(email.id, isUnread);
                      }}
                      title={isUnread ? 'Okundu işaretle' : 'Okunmadı işaretle'}
                      aria-label={
                        isUnread
                          ? `#${email.sequenceNumber} numaralı e-postayı okundu olarak işaretle`
                          : `#${email.sequenceNumber} numaralı e-postayı okunmadı olarak işaretle`
                      }
                      className={`mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition focus-visible:outline-2 focus-visible:outline-[#F39211] ${
                        isUnread
                          ? 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'border-transparent text-zinc-400 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:text-zinc-500 dark:hover:border-sky-800 dark:hover:bg-sky-950/60 dark:hover:text-sky-300'
                      }`}
                    >
                      {isUnread ? (
                        <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>

                {/* Full Email Details (visible only when expanded) */}
                {isOpen && (
                  <div
                    id={panelId}
                    className="space-y-3 border-t border-zinc-200/75 px-3 pt-3 pb-3.5 sm:px-4 dark:border-zinc-800"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isInbound ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-extrabold text-sky-900 dark:bg-sky-950/80 dark:text-sky-200">
                            <ArrowDownLeft className="h-3 w-3" />
                            <span>Müşteriden Gelen</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                            <ArrowUpRight className="h-3 w-3" />
                            <span>
                              Bizden Gönderilen
                              {email.source === 'gmail_sync' ? ' (Gmail)' : ''}
                            </span>
                          </span>
                        )}

                        <time
                          dateTime={email.occurredAt}
                          className="rounded-lg bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        >
                          {formatEmailDateTime(email.occurredAt)}
                        </time>

                        {sentByName && !isInbound && (
                          <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-300">
                            · {sentByName}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {isInbound && (
                          <button
                            type="button"
                            onClick={() => setCustomerEmailRead(email.id, isUnread)}
                            aria-label={
                              isUnread
                                ? `#${email.sequenceNumber} numaralı e-postayı okundu olarak işaretle`
                                : `#${email.sequenceNumber} numaralı e-postayı okunmadı olarak işaretle`
                            }
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                              isUnread
                                ? 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                                : 'border-zinc-300 bg-white text-zinc-700 hover:border-sky-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                            }`}
                          >
                            {isUnread ? (
                              <>
                                <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Okundu İşaretle</span>
                              </>
                            ) : (
                              <>
                                <Mail className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                                <span>Okunmadı İşaretle</span>
                              </>
                            )}
                          </button>
                        )}
                        {writable && email.isSpam && (
                          <button
                            type="button"
                            onClick={() => void markEmailNotSpam('email', email.id)}
                            aria-label={`#${email.sequenceNumber} numaralı e-postayı spam değil olarak işaretle`}
                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Spam Değil</span>
                          </button>
                        )}
                        {/* E-posta İçi Yorum Baloncuğu */}
                        <button
                          type="button"
                          onClick={() => setBubbleEmailId(email.id)}
                          aria-label={`#${email.sequenceNumber} numaralı e-posta için yorum baloncukları (${commentsCount})`}
                          className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold transition ${
                            commentsCount > 0
                              ? 'bg-[#1D1D1D] text-[#F39211]'
                              : 'border border-zinc-300 bg-white text-zinc-700 hover:border-[#F39211] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                          }`}
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          <span>{commentsCount > 0 ? commentsCount : 'Not Bırak'}</span>
                        </button>

                        {writable && onReply && (
                          <button
                            type="button"
                            onClick={() => onReply(email)}
                            aria-label={`#${email.sequenceNumber} numaralı e-postayı yanıtla`}
                            className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-2.5 py-1 text-xs font-bold text-zinc-800 transition hover:border-zinc-400 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-zinc-600 dark:hover:bg-zinc-700"
                          >
                            <Reply className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-300" />
                            <span>Yanıtla</span>
                          </button>
                        )}
                        {writable && (
                          confirmDelete?.mode === 'single' && confirmDelete.id === email.id ? (
                            <div className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 dark:border-rose-800 dark:bg-rose-950/60">
                              <span className="text-[11px] font-bold text-rose-800 dark:text-rose-200">
                                Silinsin mi?
                              </span>
                              <button
                                type="button"
                                disabled={bulkDeleting}
                                onClick={() => void handleConfirmDelete([email.id])}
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
                              onClick={() => setConfirmDelete({ mode: 'single', id: email.id })}
                              aria-label={`#${email.sequenceNumber} numaralı e-postayı sil`}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:border-rose-900 dark:bg-zinc-800 dark:text-rose-400 dark:hover:bg-rose-950/50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Sil</span>
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="min-w-0 space-y-1">
                      <h3 className="break-words text-sm font-extrabold text-zinc-900 dark:text-white">
                        {email.subject || '(Konusuz E-posta)'}
                      </h3>
                      <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                        <span className="min-w-0 break-all">
                          <strong className="font-semibold text-zinc-800 dark:text-zinc-100">
                            Kimden:
                          </strong>{' '}
                          {email.fromName && email.fromEmail
                            ? `${email.fromName} <${email.fromEmail}>`
                            : email.fromEmail || email.fromName || '—'}
                        </span>
                        {email.toEmail && (
                          <span className="min-w-0 break-all">
                            <strong className="font-semibold text-zinc-800 dark:text-zinc-100">
                              Kime:
                            </strong>{' '}
                            {email.toEmail}
                          </span>
                        )}
                        {email.ccEmail && (
                          <span className="min-w-0 break-all">
                            <strong className="font-semibold text-zinc-800 dark:text-zinc-100">
                              CC:
                            </strong>{' '}
                            {email.ccEmail}
                          </span>
                        )}
                      </div>
                    </div>

                    {bodyText && (
                      <div className="rounded-xl border border-zinc-200/80 bg-white p-3 text-xs leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-200">
                        <p className="whitespace-pre-wrap break-words">{bodyText}</p>
                      </div>
                    )}

                    {attachments.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {attachments.map((att, idx) => {
                          const linkedItem = resolveLinkedWorkspaceItem(att, email.direction);
                          const driveUrl = att.driveUrl || linkedItem?.driveUrl || '';
                          const targetTab: Extract<CustomerDetailTab, 'client_files' | 'our_docs'> =
                            linkedItem?.bucket === 'our_doc' || email.direction === 'outbound'
                              ? 'our_docs'
                              : 'client_files';

                          return (
                            <div
                              key={`${email.id}-att-${idx}`}
                              className={`inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold ${
                                att.skipped
                                  ? 'border-zinc-200 bg-zinc-100 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400'
                                  : 'border-sky-200 bg-sky-50/70 text-sky-950 dark:border-sky-900/70 dark:bg-sky-950/40 dark:text-sky-200'
                              }`}
                            >
                              <Paperclip className="h-3 w-3 shrink-0" />
                              <span className="max-w-[200px] truncate">{att.fileName}</span>
                              {att.fileSize > 0 && (
                                <span className="text-[10px] opacity-75">
                                  ({formatFileSize(att.fileSize)})
                                </span>
                              )}
                              {att.skipped ? (
                                <span className="text-[10px] italic">(Atlandı)</span>
                              ) : (
                                <>
                                  {linkedItem && onOpenFilesTab && (
                                    <button
                                      type="button"
                                      onClick={() => onOpenFilesTab(targetTab)}
                                      aria-label={`${att.fileName} dosyasını müşteri dosyalarında görüntüle`}
                                      className="inline-flex items-center gap-0.5 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-zinc-800 hover:text-[#D97706] dark:bg-zinc-900 dark:text-zinc-200"
                                    >
                                      <FolderOpen className="h-3 w-3" />
                                      <span>Dosyalarda Aç</span>
                                    </button>
                                  )}
                                  {driveUrl && (
                                    <a
                                      href={driveUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={`${att.fileName} dosyasını Google Drive üzerinde aç`}
                                      className="inline-flex items-center gap-0.5 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-zinc-800 hover:text-[#D97706] dark:bg-zinc-900 dark:text-zinc-200"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                      <span>Drive</span>
                                    </a>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
          </div>
        </div>
      )}

      {/* Email Comment Bubble Modal (Ekip içi gizli yorum baloncukları — müşteriye gitmez) */}
      <Modal
        open={Boolean(activeBubbleEmail)}
        onClose={() => {
          setBubbleEmailId(null);
          setCommentText('');
        }}
        title={
          activeBubbleEmail
            ? `Yorum Baloncukları — #${activeBubbleEmail.sequenceNumber} ${activeBubbleEmail.subject || '(Konusuz E-posta)'}`
            : 'Yorum Baloncukları'
        }
        subtitle="Bu e-postaya ekip içi baloncuk notları bırakın (müşteriye gönderilmez)."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <div className="max-h-72 space-y-2.5 overflow-y-auto pe-1">
            {activeBubbleComments.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-500">
                Bu e-postaya henüz yorum baloncuğu bırakılmadı.
              </p>
            ) : (
              activeBubbleComments.map((c) => {
                const authorName = usersById.get(c.authorId) ?? 'Ekip';
                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-900 dark:text-white">
                        {authorName}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-zinc-500">
                          {formatEmailDateTime(c.createdAt)}
                        </span>
                        {writable && (
                          <button
                            type="button"
                            onClick={() => void deleteItemComment(c.id)}
                            aria-label="Yorumu sil"
                            className="text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-xs text-zinc-800 dark:text-zinc-200">
                      {c.body}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {writable && (
            <form onSubmit={(e) => void handleAddEmailComment(e)} className="flex items-center gap-2">
              <input
                type="text"
                required
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Bu e-posta hakkında ekip içi not yazın..."
                className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-[#F39211] focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
              <button
                type="submit"
                aria-label="E-posta yorum baloncuğunu gönder"
                className="kcrm-orange-btn inline-flex h-9 w-9 items-center justify-center rounded-xl"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </Modal>
    </section>
  );
}
