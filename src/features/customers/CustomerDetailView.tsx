import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Calculator,
  ChevronDown,
  ChevronRight,
  Clock,
  CheckSquare,
  Container,
  Edit3,
  ExternalLink,
  FileDown,
  FileText,
  FolderKanban,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Pin,
  RotateCcw,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { ArchiveCustomerModal } from '@/components/ui/ArchiveCustomerModal/ArchiveCustomerModal';
import { ConfirmModal } from '@/components/ui/ConfirmModal/ConfirmModal';
import {
  CustomerEmailModal,
  type CustomerEmailInitialDraft,
} from '@/components/ui/CustomerEmailModal/CustomerEmailModal';
import { CustomerMailboxPanel } from '@/components/ui/CustomerMailboxPanel/CustomerMailboxPanel';
import { CustomerTimelinePanel } from '@/components/ui/CustomerTimelinePanel/CustomerTimelinePanel';
import {
  CustomerTagChips,
  CustomerTagPicker,
} from '@/components/ui/CustomerTagPicker/CustomerTagPicker';
import { LossReasonModal } from '@/components/ui/LossReasonModal/LossReasonModal';
import { PassiveCustomerModal } from '@/components/ui/PassiveCustomerModal/PassiveCustomerModal';
import { StagePipelineBar } from '@/components/ui/StagePipelineBar/StagePipelineBar';
import { getCustomerCardColorMeta, PRODUCT_GROUP_LABELS } from '@/domain/constants';
import {
  buildEmailReplyDraft,
  getUnreadInboundEmailSummary,
  type SequencedCustomerEmail,
} from '@/domain/customerEmails';
import {
  buildFollowUpDueDate,
  isArchivedCustomer,
  isDeletedCustomer,
} from '@/domain/stages';
import {
  getCustomerSafeSourceUrl,
  getCustomerSourceLanguage,
  getCustomerSourceSite,
} from '@/domain/customerSource';
import { buildWhatsAppUrl } from '@/domain/pricing';
import { canWrite } from '@/domain/permissions';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer, CustomerDetailTab, CustomerStage, LostCustomerStage } from '@/types/crm';
import { NewCustomerModal } from './NewCustomerModal';
import { WorkspaceBoard } from './WorkspaceBoard';
import { PricingQuotePanel } from './PricingQuotePanel';
import { CustomerProjectsPanel } from './CustomerProjectsPanel';
import { CustomerTasksPanel, LogisticsPanel } from './LogisticsTasksPanel';
import { CustomerChatWidget } from './CustomerChatDrawer';

interface CustomerDetailViewProps {
  customer: Customer;
  mode?: 'page' | 'modal';
}

export function CustomerDetailView({ customer, mode = 'page' }: CustomerDetailViewProps) {
  const user = useCrmStore((s) => s.user);
  const selectedCustomerTab = useCrmStore((s) => s.selectedCustomerTab);
  const setCustomerWorkspaceSubTab = useCrmStore((s) => s.setCustomerWorkspaceSubTab);
  const closeCustomer = useCrmStore((s) => s.closeCustomer);
  const updateCustomer = useCrmStore((s) => s.updateCustomer);
  const updateCustomerStage = useCrmStore((s) => s.updateCustomerStage);
  const updateCustomerTags = useCrmStore((s) => s.updateCustomerTags);
  const updateCustomerCardColor = useCrmStore((s) => s.updateCustomerCardColor);
  const toggleCustomerPin = useCrmStore((s) => s.toggleCustomerPin);
  const createCustomerTag = useCrmStore((s) => s.createCustomerTag);
  const deleteCustomerTag = useCrmStore((s) => s.deleteCustomerTag);
  const customerTags = useCrmStore((s) => s.customerTags);
  const archiveCustomer = useCrmStore((s) => s.archiveCustomer);
  const unarchiveCustomer = useCrmStore((s) => s.unarchiveCustomer);
  const trashCustomer = useCrmStore((s) => s.trashCustomer);
  const saveTask = useCrmStore((s) => s.saveTask);
  const workspaceItems = useCrmStore((s) => s.workspaceItems);
  const customerEmails = useCrmStore((s) => s.customerEmails);
  const emailReadAtByCustomer = useCrmStore((s) => s.emailReadAtByCustomer);
  const emailReadIds = useCrmStore((s) => s.emailReadIds);
  const emailUnreadIds = useCrmStore((s) => s.emailUnreadIds);
  const customerProjects = useCrmStore((s) => s.customerProjects);
  const tasks = useCrmStore((s) => s.tasks);

  const [tab, setTab] = useState<CustomerDetailTab>(selectedCustomerTab);
  const [editOpen, setEditOpen] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailInitialAttachmentId, setEmailInitialAttachmentId] = useState<string | null>(null);
  const [emailInitialDraft, setEmailInitialDraft] = useState<CustomerEmailInitialDraft | null>(
    null,
  );
  const [lossModalOpen, setLossModalOpen] = useState(false);
  const [passiveModalOpen, setPassiveModalOpen] = useState(false);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showFollowUpPrompt, setShowFollowUpPrompt] = useState(false);
  const [moreTabsOpen, setMoreTabsOpen] = useState(false);
  const [tabsCanScroll, setTabsCanScroll] = useState(false);
  const [tabsOverflowLeft, setTabsOverflowLeft] = useState(false);
  const [tabsOverflowRight, setTabsOverflowRight] = useState(false);
  const moreTabsRef = useRef<HTMLDivElement>(null);
  const tabsScrollRef = useRef<HTMLDivElement>(null);
  const tabsListRef = useRef<HTMLDivElement>(null);
  const tabButtonRefs = useRef<Partial<Record<CustomerDetailTab, HTMLButtonElement | null>>>({});

  const handleSelectTab = (next: CustomerDetailTab) => {
    setTab(next);
    setCustomerWorkspaceSubTab(customer.id, next);
  };

  useEffect(() => {
    setTab(selectedCustomerTab);
  }, [selectedCustomerTab, customer.id]);

  useEffect(() => {
    const activeBtn = tabButtonRefs.current[tab];
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [tab]);

  useEffect(() => {
    const el = tabsScrollRef.current;
    if (!el) return;
    const listEl = tabsListRef.current;
    const checkOverflow = () => {
      if (el.clientWidth === 0) {
        setTabsCanScroll(false);
        setTabsOverflowLeft(false);
        setTabsOverflowRight(false);
        return;
      }
      const contentWidth =
        listEl && listEl.scrollWidth > 0 ? listEl.scrollWidth : el.scrollWidth;
      const canScroll = contentWidth > el.clientWidth + 4;
      setTabsCanScroll(canScroll);
      setTabsOverflowLeft(canScroll && el.scrollLeft > 4);
      setTabsOverflowRight(canScroll && el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
    };
    checkOverflow();
    el.addEventListener('scroll', checkOverflow, { passive: true });
    window.addEventListener('resize', checkOverflow);
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(checkOverflow);
      resizeObserver.observe(el);
      if (listEl) resizeObserver.observe(listEl);
    }
    return () => {
      el.removeEventListener('scroll', checkOverflow);
      window.removeEventListener('resize', checkOverflow);
      resizeObserver?.disconnect();
    };
  }, [customer.id, mode, tab]);

  useEffect(() => {
    if (!moreTabsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (moreTabsRef.current && !moreTabsRef.current.contains(e.target as Node)) {
        setMoreTabsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreTabsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreTabsOpen]);

  useEffect(() => {
    setShowFollowUpPrompt(false);
    setEmailModalOpen(false);
    setEmailInitialAttachmentId(null);
    setEmailInitialDraft(null);
  }, [customer.id]);

  const openEmailComposer = (
    attachmentId: string | null = null,
    draft: CustomerEmailInitialDraft | null = null,
  ) => {
    setEmailInitialAttachmentId(attachmentId);
    setEmailInitialDraft(draft);
    setEmailModalOpen(true);
  };

  const handleReplyToEmail = (email: SequencedCustomerEmail) => {
    const draft = buildEmailReplyDraft(
      email,
      customer,
      user?.fullName || 'Kadnar Group Export Team',
    );
    openEmailComposer(null, draft);
  };

  const writable = canWrite(user);
  const archived = isArchivedCustomer(customer);
  const deleted = isDeletedCustomer(customer);

  const notesCount = workspaceItems.filter(
    (w) => w.customerId === customer.id && w.bucket === 'note',
  ).length;
  const emailsCount = customerEmails.filter((e) => e.customerId === customer.id).length;
  const unreadEmailsCount = getUnreadInboundEmailSummary(
    customerEmails,
    customer.id,
    emailReadAtByCustomer,
    emailReadIds,
    emailUnreadIds,
  ).count;
  const clientFilesCount = workspaceItems.filter(
    (w) => w.customerId === customer.id && w.bucket === 'client_file',
  ).length;
  const ourDocsCount = workspaceItems.filter(
    (w) => w.customerId === customer.id && w.bucket === 'our_doc',
  ).length;
  const openTasksCount = tasks.filter((t) => t.customerId === customer.id && !t.completed).length;
  const projectsCount = customerProjects.filter((p) => p.customerId === customer.id).length;

  const handleStageSelect = async (stage: CustomerStage) => {
    if (!writable || stage === customer.stage) return;
    const prevStage = customer.stage;
    await updateCustomerStage(customer.id, stage, '');
    if (stage === 'quote_sent' && prevStage !== 'quote_sent') {
      setShowFollowUpPrompt(true);
    } else if (stage !== 'quote_sent') {
      setShowFollowUpPrompt(false);
    }
  };

  const handleLossConfirm = async (lossType: LostCustomerStage, reason: string) => {
    if (!writable) return;
    setShowFollowUpPrompt(false);
    await updateCustomerStage(customer.id, lossType, reason);
  };

  const handlePassiveConfirm = async (note: string, reminderDueAt: string | null) => {
    if (!writable) return;
    setShowFollowUpPrompt(false);
    await updateCustomerStage(customer.id, 'passive', note);
    if (reminderDueAt) {
      const assignee = customer.assignedTo || user?.id || '';
      await saveTask({
        customerId: customer.id,
        title: `Pasif Müşteri Takibi — ${customer.companyName}`,
        notes: note || 'Pasif durumdaki potansiyel müşteriyle tekrar iletişim.',
        dueAt: reminderDueAt,
        assignedTo: assignee,
        notifyUsers: assignee ? [assignee] : [],
      });
    }
  };

  const handleAddFollowUpTask = async () => {
    const assignee = customer.assignedTo || user?.id || '';
    setShowFollowUpPrompt(false);
    await saveTask({
      customerId: customer.id,
      title: `Teklif takibi — ${customer.companyName}`,
      notes: 'Gönderilen teklif sonrası 3. gün müşteri geri dönüş kontrolü.',
      dueAt: buildFollowUpDueDate(new Date(), 3),
      assignedTo: assignee,
      notifyUsers: assignee ? [assignee] : [],
    });
  };

  const handleToggleInstallation = async () => {
    if (!writable) return;
    await updateCustomer(customer.id, { includesInstallation: !customer.includesInstallation });
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await trashCustomer(customer.id);
      setDeleteModalOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const PRIMARY_TABS: Array<{ id: CustomerDetailTab; label: string; icon: typeof StickyNote; badge?: number }> = [
    { id: 'timeline', label: 'Özet', icon: Clock },
    { id: 'emails', label: 'Yazışmalar', icon: Mail, badge: emailsCount },
    { id: 'client_files', label: 'Dosya/Teklif', icon: FileDown, badge: clientFilesCount + ourDocsCount },
    { id: 'tasks', label: 'Görevler', icon: CheckSquare, badge: openTasksCount },
  ];

  const SECONDARY_TABS: Array<{ id: CustomerDetailTab; label: string; icon: typeof StickyNote; badge?: number }> = [
    { id: 'notes', label: 'Notlar', icon: StickyNote, badge: notesCount },
    { id: 'our_docs', label: 'Teklifler', icon: FileText, badge: ourDocsCount },
    { id: 'projects', label: 'Projeler', icon: FolderKanban, badge: projectsCount },
    { id: 'pricing', label: 'Fiyat & PDF', icon: Calculator },
    { id: 'logistics', label: 'Lojistik', icon: Container },
  ];

  const activeSecondaryTab = SECONDARY_TABS.find((t) => t.id === tab) ?? null;
  const secondaryBadgeTotal = SECONDARY_TABS.filter((t) => t.id !== 'our_docs').reduce(
    (sum, t) => sum + (t.badge ?? 0),
    0,
  );

  const isModal = mode === 'modal';
  const cardColorMeta = getCustomerCardColorMeta(customer.cardColor);
  const hasCustomCardColor = Boolean(customer.cardColor && customer.cardColor !== 'default');

  const renderHeaderUtilityActions = () => (
    <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
      {customer.driveFolderUrl && (
        <a
          href={customer.driveFolderUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <ExternalLink className="h-3.5 w-3.5 text-[#F39211]" />
          Drive
        </a>
      )}
      {!isModal && writable && !archived && !deleted && (
        <button
          type="button"
          aria-pressed={Boolean(customer.pinned)}
          onClick={() => void toggleCustomerPin(customer.id)}
          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
            customer.pinned
              ? 'border-[#F39211] bg-amber-100 text-amber-950 dark:bg-amber-950/70 dark:text-amber-200'
              : 'border-zinc-200 bg-white text-zinc-700 hover:border-[#F39211] hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200'
          }`}
        >
          <Pin className={`h-3.5 w-3.5 text-[#F39211] ${customer.pinned ? 'fill-current' : ''}`} />
          <span>{customer.pinned ? 'Sabit' : 'Başa Tuttur'}</span>
        </button>
      )}
      {writable && (
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <Edit3 className="h-3.5 w-3.5" />
          Düzenle
        </button>
      )}
      {writable && !deleted && (
        archived ? (
          <button
            type="button"
            onClick={() => void unarchiveCustomer(customer.id)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#F39211] bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-[#9A5200] hover:bg-amber-100 dark:bg-amber-950/40 dark:text-[#F39211]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aktifleştir</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setArchiveModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Arşive Taşı</span>
          </button>
        )
      )}
      {writable && !deleted && (
        <button
          type="button"
          onClick={() => setDeleteModalOpen(true)}
          aria-label="Müşteriyi Silinenler'e taşı"
          title="Silinenler'e taşı"
          className="ms-auto flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50 dark:border-rose-800/80 dark:bg-zinc-900 dark:text-rose-400 dark:hover:bg-rose-950/60 sm:ms-1"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );

  return (
    <div className={`space-y-3 ${isModal ? 'pb-4 sm:pb-20' : 'pb-24 lg:pb-20'}`}>
      {/* Top Back button on tablet/mobile full-page only; utility actions live inside hero card */}
      {!isModal && (
        <div className="flex flex-wrap items-center justify-between gap-2 lg:hidden">
          <button
            type="button"
            onClick={closeCustomer}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Müşteri Listesine Dön
          </button>
        </div>
      )}

      {/* Compact Customer Profile Card */}
      <div
        style={hasCustomCardColor ? { borderInlineStartColor: cardColorMeta.stripeColor } : undefined}
        className={`space-y-3 rounded-2xl border p-3.5 shadow-xs transition sm:p-4 ${
          hasCustomCardColor ? 'border-s-4' : ''
        } ${cardColorMeta.heroClass}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            {!isModal && (
              <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white sm:text-2xl">
                {customer.companyName}
              </h1>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {!isModal && customer.contactName ? `${customer.contactName} · ` : ''}
                {PRODUCT_GROUP_LABELS[customer.productGroup]}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#F39211]" />
                {[customer.city, customer.country].filter(Boolean).join(', ')}
                {customer.address ? ` — ${customer.address}` : ''}
              </span>
              {(() => {
                const sourceSite = getCustomerSourceSite(customer);
                const sourceUrl = getCustomerSafeSourceUrl(customer);
                const sourceLang = getCustomerSourceLanguage(customer);
                if (!sourceSite) return null;
                const label = sourceLang ? `${sourceSite} · ${sourceLang}` : sourceSite;
                if (sourceUrl) {
                  return (
                    <a
                      href={sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Kaynak sayfa: ${sourceUrl}`}
                      className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800 transition hover:bg-sky-100 dark:border-sky-800/80 dark:bg-sky-950/50 dark:text-sky-200"
                    >
                      <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </a>
                  );
                }
                return (
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:border-sky-800/80 dark:bg-sky-950/50 dark:text-sky-200">
                    <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                );
              })()}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <CustomerTagChips
                tagIds={customer.tags}
                catalog={customerTags}
                size="sm"
                onRemove={
                  writable
                    ? (tagId) =>
                        void updateCustomerTags(
                          customer.id,
                          (customer.tags ?? []).filter((id) => id !== tagId),
                        )
                    : undefined
                }
              />
              <CustomerTagPicker
                selectedTagIds={customer.tags}
                catalog={customerTags}
                writable={writable}
                align="start"
                cardColor={customer.cardColor}
                pinned={Boolean(customer.pinned)}
                onChangeTags={(next) => void updateCustomerTags(customer.id, next)}
                onChangeCardColor={(color) => void updateCustomerCardColor(customer.id, color)}
                onTogglePin={!archived && !deleted ? () => void toggleCustomerPin(customer.id) : undefined}
                onCreateTag={createCustomerTag}
                onDeleteTag={deleteCustomerTag}
              />
              {customer.cardColor && customer.cardColor !== 'default' && (
                <span
                  role="img"
                  aria-label={`Kart rengi: ${cardColorMeta.label}`}
                  title={`Kart rengi: ${cardColorMeta.label}`}
                  style={{ backgroundColor: cardColorMeta.swatch }}
                  className="inline-block h-3 w-3 rounded-full border border-black/15"
                />
              )}
            </div>
          </div>

          <div className="flex w-full flex-col items-start gap-2 sm:w-auto sm:items-end">
            {renderHeaderUtilityActions()}

            {/* Direct Contact Action Pills (hidden on mobile modal because bottom toolbar already shows WhatsApp/Ara/Mail) */}
            <div className={`${isModal ? 'hidden sm:flex' : 'flex'} flex-wrap items-center gap-1.5`}>
              {Boolean(customer.phone.trim()) && (
                <>
                  <a
                    href={buildWhatsAppUrl(customer.phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                  <a
                    href={`tel:${customer.phone.replace(/[^\d+*#]/g, '') || customer.phone.trim()}`}
                    aria-label={`${customer.companyName} telefonunu ara (${customer.phone})`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#F39211]" />
                    {customer.phone}
                  </a>
                </>
              )}
              {writable ? (
                <button
                  type="button"
                  onClick={() => openEmailComposer(null)}
                  aria-label="Müşteriye uygulama içinden e-posta gönder"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 transition hover:border-[#F39211] hover:bg-orange-50/60 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-[#F39211]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#F39211]" />
                  E-posta
                </button>
              ) : (
                customer.email && (
                  <a
                    href={`mailto:${customer.email}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    <Mail className="h-3.5 w-3.5 text-zinc-500" />
                    E-posta
                  </a>
                )
              )}
            </div>
          </div>
        </div>

        {/* Interactive Stage Progress Stepper + Separate Loss Flow */}
        <StagePipelineBar
          customer={customer}
          writable={writable}
          showFollowUpPrompt={showFollowUpPrompt}
          onSelectStage={(stage) => void handleStageSelect(stage)}
          onOpenPassiveModal={() => setPassiveModalOpen(true)}
          onOpenLossModal={() => setLossModalOpen(true)}
          onToggleInstallation={() => void handleToggleInstallation()}
          onAddFollowUpTask={() => void handleAddFollowUpTask()}
          onDismissFollowUpPrompt={() => setShowFollowUpPrompt(false)}
        />
      </div>

      {/* Workspace Navigation Tabs (5 primary tabs + Diğer dropdown for secondary tools) */}
      <div className="flex items-center gap-1.5 pb-1">
        <div className="relative min-w-0 flex-1">
          <div
            ref={tabsScrollRef}
            data-testid="customer-tabs-scroll"
            onWheel={(e) => {
              const el = e.currentTarget;
              if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                el.scrollLeft += e.deltaY;
              }
            }}
            className="kcrm-no-scrollbar flex scroll-px-2 overflow-x-auto"
          >
            <div ref={tabsListRef} data-testid="customer-tabs-list" className="flex shrink-0 gap-1.5">
            {PRIMARY_TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              const isEmailTab = t.id === 'emails';
              const hasUnreadEmails = isEmailTab && unreadEmailsCount > 0;
              const badgeValue = hasUnreadEmails ? unreadEmailsCount : t.badge;
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabButtonRefs.current[t.id] = el;
                  }}
                  type="button"
                  onClick={() => {
                    handleSelectTab(t.id);
                    setMoreTabsOpen(false);
                  }}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-[#1D1D1D] text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                  {typeof badgeValue === 'number' && badgeValue > 0 && (
                    <span
                      title={
                        hasUnreadEmails
                          ? `${unreadEmailsCount} okunmamış, toplam ${emailsCount} e-posta`
                          : undefined
                      }
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                        hasUnreadEmails
                          ? 'bg-sky-600 text-white'
                          : active
                            ? 'bg-white/20 text-white dark:bg-zinc-900/15 dark:text-zinc-900'
                            : 'bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200'
                      }`}
                    >
                      {badgeValue}
                      {hasUnreadEmails && (
                        <span className="sr-only"> okunmamış</span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
            </div>
            {tabsCanScroll && (
              <div
                aria-hidden="true"
                data-testid="customer-tabs-end-spacer"
                className="hidden w-9 shrink-0 sm:block"
              />
            )}
          </div>
          {tabsOverflowLeft && (
            <div
              aria-hidden="true"
              data-testid="customer-tabs-left-fade"
              className={`pointer-events-none absolute inset-y-0 start-0 w-4 bg-gradient-to-r to-transparent ${
                isModal
                  ? 'from-zinc-50 dark:from-[#0D0E10]'
                  : 'from-[#F5F6F8] dark:from-[#0D0E10]'
              }`}
            />
          )}
          {tabsOverflowRight && (
            <>
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 end-0 w-4 bg-gradient-to-l to-transparent sm:w-9 ${
                  isModal
                    ? 'from-zinc-50 dark:from-[#0D0E10]'
                    : 'from-[#F5F6F8] dark:from-[#0D0E10]'
                }`}
              />
              <button
                type="button"
                aria-label="Diğer sekmeleri sağa kaydır"
                onClick={() => tabsScrollRef.current?.scrollBy({ left: 160, behavior: 'smooth' })}
                className="absolute end-0 top-1/2 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white/95 text-zinc-700 shadow-xs transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#16171A]/95 dark:text-zinc-200 dark:hover:bg-zinc-800 sm:flex"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        <div ref={moreTabsRef} className="relative shrink-0">
          <button
            type="button"
            aria-expanded={moreTabsOpen}
            aria-haspopup="menu"
            aria-label="Diğer müşteri sekmeleri"
            onClick={() => setMoreTabsOpen((prev) => !prev)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
              activeSecondaryTab
                ? 'bg-[#1D1D1D] text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950'
                : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            {activeSecondaryTab ? (
              <>
                <activeSecondaryTab.icon className="h-3.5 w-3.5" />
                <span>{activeSecondaryTab.label}</span>
                {typeof activeSecondaryTab.badge === 'number' && activeSecondaryTab.badge > 0 && (
                  <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-extrabold text-white dark:bg-zinc-900/15 dark:text-zinc-900">
                    {activeSecondaryTab.badge}
                  </span>
                )}
              </>
            ) : (
              <>
                <span>Diğer</span>
                {secondaryBadgeTotal > 0 && (
                  <span className="rounded-full bg-zinc-200 px-1.5 py-0.5 text-[10px] font-extrabold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                    {secondaryBadgeTotal}
                  </span>
                )}
              </>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${moreTabsOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {moreTabsOpen && (
            <div
              role="menu"
              aria-label="Diğer sekmeler"
              className="absolute end-0 top-full z-40 mt-1.5 w-48 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-[#16171A]"
            >
              {SECONDARY_TABS.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      handleSelectTab(t.id);
                      setMoreTabsOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      active
                        ? 'bg-[#1D1D1D] text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950'
                        : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </span>
                    {typeof t.badge === 'number' && t.badge > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                          active
                            ? 'bg-white/20 text-white dark:bg-zinc-900/15 dark:text-zinc-900'
                            : 'bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        {t.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Active Workspace Tab Content */}
      <div>
        {tab === 'timeline' && (
          <CustomerTimelinePanel customer={customer} onOpenTab={(target) => handleSelectTab(target)} />
        )}
        {tab === 'projects' && <CustomerProjectsPanel customer={customer} />}
        {tab === 'notes' && <WorkspaceBoard customer={customer} bucket="note" />}
        {tab === 'emails' && (
          <CustomerMailboxPanel
            customer={customer}
            onComposeNew={writable ? () => openEmailComposer(null, null) : undefined}
            onReply={writable ? handleReplyToEmail : undefined}
            onOpenFilesTab={(targetTab) => handleSelectTab(targetTab)}
          />
        )}
        {tab === 'client_files' && (
          <div className="space-y-4">
            <WorkspaceBoard
              customer={customer}
              bucket="client_file"
              onEmailWorkspaceItem={writable ? (itemId) => openEmailComposer(itemId) : undefined}
            />
            <WorkspaceBoard
              customer={customer}
              bucket="our_doc"
              onEmailWorkspaceItem={writable ? (itemId) => openEmailComposer(itemId) : undefined}
            />
          </div>
        )}
        {tab === 'our_docs' && (
          <WorkspaceBoard
            customer={customer}
            bucket="our_doc"
            onEmailWorkspaceItem={writable ? (itemId) => openEmailComposer(itemId) : undefined}
          />
        )}
        {tab === 'pricing' && (
          <PricingQuotePanel
            customer={customer}
            onGeneratedAndEmail={writable ? (itemId) => openEmailComposer(itemId) : undefined}
          />
        )}
        {tab === 'logistics' && <LogisticsPanel customer={customer} />}
        {tab === 'tasks' && <CustomerTasksPanel customer={customer} />}
      </div>

      {/* Always-Visible Bottom-Right Team Chat Button & Drawer */}
      <CustomerChatWidget customer={customer} inModal={isModal} />

      <NewCustomerModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingCustomer={customer}
      />

      <CustomerEmailModal
        open={emailModalOpen}
        customer={customer}
        initialAttachmentId={emailInitialAttachmentId}
        initialDraft={emailInitialDraft}
        onClose={() => {
          setEmailModalOpen(false);
          setEmailInitialAttachmentId(null);
          setEmailInitialDraft(null);
        }}
      />

      <PassiveCustomerModal
        open={passiveModalOpen}
        companyName={customer.companyName}
        initialReason={customer.stage === 'passive' ? customer.rejectionReason : ''}
        onClose={() => setPassiveModalOpen(false)}
        onConfirm={handlePassiveConfirm}
      />

      <LossReasonModal
        open={lossModalOpen}
        companyName={customer.companyName}
        currentStage={customer.stage}
        initialReason={customer.rejectionReason}
        onClose={() => setLossModalOpen(false)}
        onConfirm={handleLossConfirm}
      />

      <ArchiveCustomerModal
        open={archiveModalOpen}
        companyName={customer.companyName}
        initialNote={customer.rejectionReason}
        onClose={() => setArchiveModalOpen(false)}
        onConfirm={(reason, note) => archiveCustomer(customer.id, reason, note)}
      />

      <ConfirmModal
        open={deleteModalOpen}
        title="Silinenler'e Taşı"
        description={`${customer.companyName} kaydını Silinenler (Çöp Kutusu) bölümüne taşımak istediğinize emin misiniz? İstediğinizde geri yükleyebilirsiniz.`}
        confirmLabel="Silinenler'e Taşı"
        cancelLabel="Vazgeç"
        tone="danger"
        busy={deleting}
        onCancel={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
