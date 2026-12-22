import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  CheckSquare,
  Container,
  Edit3,
  ExternalLink,
  FileDown,
  FileText,
  FolderKanban,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  Phone,
  Pin,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { ConfirmModal } from '@/components/ui/ConfirmModal/ConfirmModal';
import {
  CustomerEmailModal,
  type CustomerEmailInitialDraft,
} from '@/components/ui/CustomerEmailModal/CustomerEmailModal';
import { CustomerMailboxPanel } from '@/components/ui/CustomerMailboxPanel/CustomerMailboxPanel';
import {
  CustomerCardColorSwatches,
  CustomerTagChips,
  CustomerTagPicker,
} from '@/components/ui/CustomerTagPicker/CustomerTagPicker';
import { LossReasonModal } from '@/components/ui/LossReasonModal/LossReasonModal';
import { StagePipelineBar } from '@/components/ui/StagePipelineBar/StagePipelineBar';
import { getCustomerCardColorMeta, PRODUCT_GROUP_LABELS } from '@/domain/constants';
import { buildEmailReplyDraft, type SequencedCustomerEmail } from '@/domain/customerEmails';
import { buildFollowUpDueDate } from '@/domain/stages';
import { buildWhatsAppUrl } from '@/domain/pricing';
import { canManageUsers, canWrite } from '@/domain/permissions';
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
  const closeCustomer = useCrmStore((s) => s.closeCustomer);
  const updateCustomer = useCrmStore((s) => s.updateCustomer);
  const updateCustomerStage = useCrmStore((s) => s.updateCustomerStage);
  const updateCustomerTags = useCrmStore((s) => s.updateCustomerTags);
  const updateCustomerCardColor = useCrmStore((s) => s.updateCustomerCardColor);
  const toggleCustomerPin = useCrmStore((s) => s.toggleCustomerPin);
  const createCustomerTag = useCrmStore((s) => s.createCustomerTag);
  const deleteCustomerTag = useCrmStore((s) => s.deleteCustomerTag);
  const customerTags = useCrmStore((s) => s.customerTags);
  const deleteCustomer = useCrmStore((s) => s.deleteCustomer);
  const saveTask = useCrmStore((s) => s.saveTask);
  const workspaceItems = useCrmStore((s) => s.workspaceItems);
  const customerEmails = useCrmStore((s) => s.customerEmails);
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
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showFollowUpPrompt, setShowFollowUpPrompt] = useState(false);

  useEffect(() => {
    setTab(selectedCustomerTab);
  }, [selectedCustomerTab, customer.id]);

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
  const isAdmin = canManageUsers(user);

  const notesCount = workspaceItems.filter(
    (w) => w.customerId === customer.id && w.bucket === 'note',
  ).length;
  const emailsCount = customerEmails.filter((e) => e.customerId === customer.id).length;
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
      await deleteCustomer(customer.id);
      setDeleteModalOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const TABS: Array<{ id: CustomerDetailTab; label: string; icon: typeof StickyNote; badge?: number }> = [
    { id: 'projects', label: 'Projeler & Geçmiş', icon: FolderKanban, badge: projectsCount },
    { id: 'notes', label: 'Müşteri Notları', icon: StickyNote, badge: notesCount },
    { id: 'emails', label: 'E-postalar', icon: Mail, badge: emailsCount },
    { id: 'client_files', label: 'Müşteri Dosyaları', icon: FileDown, badge: clientFilesCount },
    { id: 'our_docs', label: 'Teklif Belgeleri', icon: FileText, badge: ourDocsCount },
    { id: 'pricing', label: 'Alış / Satış & PDF', icon: Calculator },
    { id: 'logistics', label: 'Lojistik & Ödeme', icon: Container },
    { id: 'tasks', label: 'Görevler', icon: CheckSquare, badge: openTasksCount },
  ];

  const isModal = mode === 'modal';

  return (
    <div className="space-y-4 pb-16">
      {/* Top Back + Actions */}
      <div className={`flex flex-wrap items-center gap-2 ${isModal ? 'justify-end' : 'justify-between'}`}>
        {!isModal && (
          <button
            type="button"
            onClick={closeCustomer}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Müşteri Listesine Dön
          </button>
        )}

        <div className="flex items-center gap-2">
          {customer.driveFolderUrl && (
            <a
              href={customer.driveFolderUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#F39211]" />
              Drive Klasörü
            </a>
          )}
          {writable && (
            <button
              type="button"
              aria-pressed={Boolean(customer.pinned)}
              onClick={() => void toggleCustomerPin(customer.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                customer.pinned
                  ? 'border-[#F39211] bg-amber-100 text-amber-950 dark:bg-amber-950/70 dark:text-amber-200'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-[#F39211] hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200'
              }`}
            >
              <Pin className={`h-3.5 w-3.5 text-[#F39211] ${customer.pinned ? 'fill-current' : ''}`} />
              <span>{customer.pinned ? 'Başa Tutturuldu' : 'Başa Tuttur'}</span>
            </button>
          )}
          {writable && (
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Düzenle
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              aria-label="Müşteriyi sil"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:bg-zinc-900"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Customer Hero Profile Card */}
      <div
        className={`rounded-2xl border p-4 shadow-xs sm:p-5 space-y-4 transition ${getCustomerCardColorMeta(customer.cardColor).heroClass}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white sm:text-2xl">
              {customer.companyName}
            </h1>
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              {customer.contactName ? `${customer.contactName} · ` : ''}
              {PRODUCT_GROUP_LABELS[customer.productGroup]}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-zinc-600 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#F39211]" />
                {[customer.city, customer.country].filter(Boolean).join(', ')}
                {customer.address ? ` — ${customer.address}` : ''}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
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
                onTogglePin={() => void toggleCustomerPin(customer.id)}
                onCreateTag={createCustomerTag}
                onDeleteTag={deleteCustomerTag}
              />
            </div>
            {writable && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                  <Palette className="h-3.5 w-3.5 text-[#F39211]" />
                  Kart Rengi:
                </span>
                <CustomerCardColorSwatches
                  value={customer.cardColor}
                  onChange={(color) => void updateCustomerCardColor(customer.id, color)}
                  size="sm"
                />
              </div>
            )}
          </div>

          {/* Direct Contact Action Pills (WhatsApp Prominent!) */}
          <div className="flex flex-wrap items-center gap-2">
            {Boolean(customer.phone.trim()) && (
              <>
                <a
                  href={buildWhatsAppUrl(customer.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
                <a
                  href={`tel:${customer.phone.replace(/[^\d+*#]/g, '') || customer.phone.trim()}`}
                  aria-label={`${customer.companyName} telefonunu ara (${customer.phone})`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  <Phone className="h-4 w-4 text-[#F39211]" />
                  {customer.phone}
                </a>
              </>
            )}
            {writable ? (
              <button
                type="button"
                onClick={() => openEmailComposer(null)}
                aria-label="Müşteriye uygulama içinden e-posta gönder"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-zinc-800 transition hover:border-[#F39211] hover:bg-orange-50/60 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-[#F39211]"
              >
                <Mail className="h-4 w-4 text-[#F39211]" />
                E-posta Gönder
              </button>
            ) : (
              customer.email && (
                <a
                  href={`mailto:${customer.email}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                >
                  <Mail className="h-4 w-4 text-zinc-500" />
                  E-posta
                </a>
              )
            )}
          </div>
        </div>

        {/* Interactive Stage Progress Stepper + Separate Loss Flow */}
        <StagePipelineBar
          customer={customer}
          writable={writable}
          showFollowUpPrompt={showFollowUpPrompt}
          onSelectStage={(stage) => void handleStageSelect(stage)}
          onOpenLossModal={() => setLossModalOpen(true)}
          onToggleInstallation={() => void handleToggleInstallation()}
          onAddFollowUpTask={() => void handleAddFollowUpTask()}
          onDismissFollowUpPrompt={() => setShowFollowUpPrompt(false)}
        />
      </div>

      {/* Workspace Navigation Tabs (Scrollable horizontally on mobile & mouse wheel) */}
      <div
        onWheel={(e) => {
          const el = e.currentTarget;
          if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            el.scrollLeft += e.deltaY;
          }
        }}
        className="kcrm-no-scrollbar flex gap-1.5 overflow-x-auto pb-1"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                active
                  ? 'bg-[#F39211] text-[#1D1D1D] shadow-xs'
                  : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
              {typeof t.badge === 'number' && t.badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                    active ? 'bg-[#1D1D1D] text-[#F39211]' : 'bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Workspace Tab Content */}
      <div>
        {tab === 'projects' && <CustomerProjectsPanel customer={customer} />}
        {tab === 'notes' && <WorkspaceBoard customer={customer} bucket="note" />}
        {tab === 'emails' && (
          <CustomerMailboxPanel
            customer={customer}
            onComposeNew={writable ? () => openEmailComposer(null, null) : undefined}
            onReply={writable ? handleReplyToEmail : undefined}
            onOpenFilesTab={(targetTab) => setTab(targetTab)}
          />
        )}
        {tab === 'client_files' && (
          <WorkspaceBoard
            customer={customer}
            bucket="client_file"
            onEmailWorkspaceItem={writable ? (itemId) => openEmailComposer(itemId) : undefined}
          />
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

      <LossReasonModal
        open={lossModalOpen}
        companyName={customer.companyName}
        currentStage={customer.stage}
        initialReason={customer.rejectionReason}
        onClose={() => setLossModalOpen(false)}
        onConfirm={handleLossConfirm}
      />

      <ConfirmModal
        open={deleteModalOpen}
        title="Müşteri Kaydını Sil"
        description={`${customer.companyName} kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`}
        confirmLabel="Evet, Müşteriyi Sil"
        cancelLabel="Vazgeç"
        tone="danger"
        busy={deleting}
        onCancel={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
