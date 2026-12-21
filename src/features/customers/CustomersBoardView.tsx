import { useMemo, useState, type DragEvent } from 'react';
import {
  ArrowRight,
  GripVertical,
  MapPin,
  MessageCircle,
  MessageSquare,
  Wrench,
  XCircle,
} from 'lucide-react';
import { QuickStageMenu } from '@/components/ui/QuickStageMenu/QuickStageMenu';
import { PRODUCT_GROUP_LABELS, getStageDef } from '@/domain/constants';
import {
  getActivePipelineStages,
  getNextActiveStage,
  isLostStage,
} from '@/domain/stages';
import { buildWhatsAppUrl } from '@/domain/pricing';
import { getUnreadCustomerChatCount } from '@/domain/permissions';
import type {
  Customer,
  CustomerMessage,
  CustomerStage,
  CustomerTask,
  LostCustomerStage,
  UserProfile,
} from '@/types/crm';

interface CustomersBoardViewProps {
  customers: Customer[];
  users: UserProfile[];
  currentUserId?: string;
  customerMessages: CustomerMessage[];
  tasks: CustomerTask[];
  writable: boolean;
  onOpenCustomer: (customerId: string, openChat?: boolean) => void;
  onChangeStage: (customerId: string, stage: CustomerStage) => void;
  onRequestLost: (customer: Customer, lossType?: LostCustomerStage) => void;
}

type BoardColumnId = CustomerStage | 'lost_group';

interface BoardColumn {
  id: BoardColumnId;
  label: string;
  dotColor: string;
  isLostColumn?: boolean;
}

export function CustomersBoardView({
  customers,
  users,
  currentUserId,
  customerMessages,
  tasks,
  writable,
  onOpenCustomer,
  onChangeStage,
  onRequestLost,
}: CustomersBoardViewProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<BoardColumnId | null>(null);

  const hasAnyInstallation = useMemo(
    () => customers.some((c) => c.includesInstallation || c.stage === 'in_installation'),
    [customers],
  );

  const columns = useMemo<BoardColumn[]>(() => {
    const active = getActivePipelineStages(hasAnyInstallation).map((st) => ({
      id: st.id as BoardColumnId,
      label: st.label,
      dotColor: st.dotColor,
    }));
    return [
      ...active,
      {
        id: 'lost_group',
        label: 'Kaybedilenler',
        dotColor: '#E11D48',
        isLostColumn: true,
      },
    ];
  }, [hasAnyInstallation]);

  const grouped = useMemo(() => {
    const map = new Map<BoardColumnId, Customer[]>();
    for (const col of columns) map.set(col.id, []);
    for (const c of customers) {
      const colId: BoardColumnId = isLostStage(c.stage) ? 'lost_group' : c.stage;
      const bucket = map.get(colId);
      if (bucket) {
        bucket.push(c);
      } else {
        // Fallback if a customer is in an installation column not otherwise shown
        map.get('new_lead')?.push(c);
      }
    }
    return map;
  }, [columns, customers]);

  const handleDragStart = (e: DragEvent<HTMLDivElement>, customerId: string) => {
    if (!writable) return;
    e.dataTransfer.setData('text/plain', customerId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingId(customerId);
  };

  const handleDragOver = (e: DragEvent<HTMLElement>, colId: BoardColumnId) => {
    if (!writable) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== colId) setDragOverCol(colId);
  };

  const handleDrop = (e: DragEvent<HTMLElement>, colId: BoardColumnId) => {
    e.preventDefault();
    const customerId = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDragOverCol(null);
    if (!writable || !customerId) return;
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return;

    if (colId === 'lost_group') {
      onRequestLost(customer);
      return;
    }

    if (customer.stage !== colId) {
      onChangeStage(customer.id, colId);
    }
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverCol(null);
  };

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-4">
      <div className="flex min-w-max items-start gap-3">
        {columns.map((col) => {
          const colCustomers = grouped.get(col.id) ?? [];
          const isOver = dragOverCol === col.id;
          return (
            <section
              key={col.id}
              aria-label={`${col.label} sütunu (${colCustomers.length})`}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={() => {
                if (dragOverCol === col.id) setDragOverCol(null);
              }}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`flex w-72 shrink-0 flex-col rounded-2xl border p-2.5 transition sm:w-80 ${
                col.isLostColumn
                  ? isOver
                    ? 'border-rose-500 bg-rose-50/90 ring-2 ring-rose-500/30 dark:border-rose-500 dark:bg-rose-950/50'
                    : 'border-rose-200/80 bg-rose-50/40 dark:border-rose-900/60 dark:bg-rose-950/20'
                  : isOver
                    ? 'border-[#F39211] bg-amber-50/60 ring-2 ring-[#F39211]/30 dark:border-[#F39211] dark:bg-amber-950/30'
                    : 'border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-900/60'
              }`}
            >
              {/* Column Header */}
              <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: col.dotColor }}
                  />
                  <h2 className="truncate text-xs font-extrabold text-zinc-900 dark:text-white">
                    {col.label}
                  </h2>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-zinc-700 shadow-2xs dark:bg-zinc-800 dark:text-zinc-200">
                  {colCustomers.length}
                </span>
              </div>

              {/* Cards */}
              <div className="space-y-2.5">
                {colCustomers.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-300/80 px-3 py-6 text-center text-[11px] text-zinc-500 dark:border-zinc-700/80 dark:text-zinc-400">
                    {col.isLostColumn
                      ? 'Kaybedilen kartı buraya sürükleyin'
                      : 'Kartı bu aşamaya sürükleyin'}
                  </div>
                ) : (
                  colCustomers.map((c) => {
                    const unread = getUnreadCustomerChatCount(customerMessages, c.id, currentUserId);
                    const openTaskCount = tasks.filter(
                      (t) => t.customerId === c.id && !t.completed,
                    ).length;
                    const owner = users.find((u) => u.id === c.assignedTo);
                    const nextStage = getNextActiveStage(c.stage, c.includesInstallation);
                    const lost = isLostStage(c.stage);
                    const stageDef = getStageDef(c.stage);

                    return (
                      <div
                        key={c.id}
                        draggable={writable}
                        onDragStart={(e) => handleDragStart(e, c.id)}
                        onDragEnd={handleDragEnd}
                        className={`rounded-xl border border-zinc-200 bg-white p-3 shadow-xs transition hover:border-[#F39211] dark:border-zinc-800 dark:bg-zinc-900 ${
                          draggingId === c.id ? 'opacity-50 ring-2 ring-[#F39211]' : ''
                        } ${writable ? 'cursor-grab active:cursor-grabbing' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenCustomer(c.id)}
                            className="flex min-w-0 flex-1 items-start gap-1.5 text-start focus-visible:outline-2 focus-visible:outline-[#F39211]"
                          >
                            {writable && (
                              <GripVertical
                                aria-hidden="true"
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400"
                              />
                            )}
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-bold text-zinc-900 dark:text-white">
                                {c.companyName}
                              </h3>
                              {c.contactName && (
                                <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                                  {c.contactName}
                                </p>
                              )}
                            </div>
                          </button>

                          <QuickStageMenu
                            customer={c}
                            writable={writable}
                            onSelectStage={(stage) => onChangeStage(c.id, stage)}
                            onSelectLost={(lossType) => onRequestLost(c, lossType)}
                          />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                          <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5 font-medium dark:bg-zinc-800">
                            <MapPin className="h-3 w-3 text-[#F39211]" />
                            {[c.city, c.country].filter(Boolean).join(', ')}
                          </span>
                          {c.includesInstallation && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-indigo-50 px-1.5 py-0.5 font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                              <Wrench className="h-3 w-3" /> Montajlı
                            </span>
                          )}
                          {openTaskCount > 0 && (
                            <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                              {openTaskCount} görev
                            </span>
                          )}
                        </div>

                        {lost && (
                          <p className="mt-2 line-clamp-2 rounded-lg bg-rose-50 px-2 py-1 text-[11px] text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                            <span className="font-bold">{stageDef.label}:</span>{' '}
                            {c.rejectionReason || 'Neden belirtilmedi'}
                          </p>
                        )}

                        <p className="mt-1.5 truncate text-[11px] text-zinc-500">
                          {PRODUCT_GROUP_LABELS[c.productGroup]}
                          {owner ? ` · ${owner.fullName.split(' ')[0]}` : ''}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-zinc-100 pt-2 dark:border-zinc-800">
                          <div className="flex items-center gap-1">
                            <a
                              href={buildWhatsAppUrl(c.phone)}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`${c.companyName} ile WhatsApp üzerinden yazış`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenCustomer(c.id, true)}
                              aria-label={`${c.companyName} ekip sohbetini aç`}
                              className="relative inline-flex h-7 items-center gap-1 rounded-lg border border-zinc-200 px-2 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                            >
                              <MessageSquare className="h-3 w-3 text-[#F39211]" />
                              {unread > 0 && (
                                <span className="font-extrabold text-[#F39211]">{unread}</span>
                              )}
                            </button>
                          </div>

                          {writable && !lost && nextStage ? (
                            <button
                              type="button"
                              onClick={() => onChangeStage(c.id, nextStage.id)}
                              aria-label={`${c.companyName} müşterisini ${nextStage.label} aşamasına geçir`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1D1D1D] px-2.5 py-1 text-[11px] font-bold text-[#F39211] hover:bg-zinc-800 dark:bg-[#F39211] dark:text-[#1D1D1D]"
                            >
                              <span>{nextStage.shortLabel}</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          ) : writable && !lost ? (
                            <button
                              type="button"
                              onClick={() => onRequestLost(c)}
                              aria-label={`${c.companyName} müşterisini kaybedildi olarak işaretle`}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300"
                            >
                              <XCircle className="h-3 w-3" />
                              Kaybedildi
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenCustomer(c.id)}
                              className="rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200"
                            >
                              Aç
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
