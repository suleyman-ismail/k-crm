import { useEffect } from 'react';
import { Maximize2, X } from 'lucide-react';
import { getStageDef } from '@/domain/constants';
import { CustomerDetailView } from '@/features/customers/CustomerDetailView';
import type { Customer } from '@/types/crm';

export interface CustomerQuickModalProps {
  customer: Customer | null;
  open: boolean;
  onClose: () => void;
  onExpandToPage: () => void;
}

export function CustomerQuickModal({
  customer,
  open,
  onClose,
  onExpandToPage,
}: CustomerQuickModalProps) {
  useEffect(() => {
    if (!open || !customer) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Only close this balloon when no inner modal/drawer is open above it
      const openDialogs = document.querySelectorAll('[role="dialog"]');
      if (openDialogs.length > 1) return;
      onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, customer, onClose]);

  if (!open || !customer) return null;

  const stageDef = getStageDef(customer.stage);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-quick-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-zinc-50 shadow-2xl dark:border-zinc-800 dark:bg-[#0D0E10] sm:max-h-[90dvh] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Balloon Header with Expand to Full Page + Close */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-[#16171A] sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="customer-quick-modal-title"
                  className="truncate text-sm font-extrabold text-zinc-900 dark:text-white sm:text-base"
                >
                  {customer.companyName}
                </h2>
                <span
                  className={`hidden shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold sm:inline-flex ${stageDef.badgeClass}`}
                >
                  {stageDef.shortLabel}
                </span>
              </div>
              <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                {[customer.contactName, customer.city, customer.country].filter(Boolean).join(' · ') ||
                  'Hızlı müşteri önizlemesi'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onExpandToPage}
              aria-label="Müşteriyi tam sayfa aç"
              className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs shadow-xs"
            >
              <Maximize2 className="h-3.5 w-3.5 stroke-[2.25]" />
              <span>Tam Sayfa Aç</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Müşteri önizlemesini kapat"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Full Customer Access Inside Balloon */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
          <CustomerDetailView customer={customer} mode="modal" />
        </div>
      </div>
    </div>
  );
}
