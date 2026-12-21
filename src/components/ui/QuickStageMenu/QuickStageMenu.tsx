import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, FileX2, UserX } from 'lucide-react';
import { getStageDef } from '@/domain/constants';
import { getActivePipelineStages, getNextActiveStage, isLostStage } from '@/domain/stages';
import type { Customer, CustomerStage, LostCustomerStage } from '@/types/crm';

interface QuickStageMenuProps {
  customer: Customer;
  writable: boolean;
  onSelectStage: (stage: CustomerStage) => void;
  onSelectLost: (lossType: LostCustomerStage) => void;
}

export function QuickStageMenu({
  customer,
  writable,
  onSelectStage,
  onSelectLost,
}: QuickStageMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const currentDef = getStageDef(customer.stage);
  const activeStages = getActivePipelineStages(customer.includesInstallation);
  const nextStage = getNextActiveStage(customer.stage, customer.includesInstallation);
  const lost = isLostStage(customer.stage);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (!writable) {
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${currentDef.badgeClass}`}
      >
        {currentDef.shortLabel}
      </span>
    );
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${customer.companyName} aşamasını değiştir (${currentDef.label})`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ring-offset-1 hover:ring-2 hover:ring-[#F39211]/60 focus-visible:outline-2 focus-visible:outline-[#F39211] ${currentDef.badgeClass}`}
      >
        <span>{currentDef.shortLabel}</span>
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={`${customer.companyName} aşama menüsü`}
          onClick={(e) => e.stopPropagation()}
          className="absolute end-0 top-full z-40 mt-1.5 w-56 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
        >
          {!lost && nextStage && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelectStage(nextStage.id);
              }}
              className="mb-1 flex w-full items-center justify-between gap-2 rounded-lg bg-[#1D1D1D] px-2.5 py-2 text-start text-xs font-bold text-[#F39211] transition hover:bg-zinc-800 dark:bg-[#F39211] dark:text-[#1D1D1D]"
            >
              <span>Sonraki: {nextStage.label}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}

          <div className="max-h-56 space-y-0.5 overflow-y-auto">
            {activeStages.map((st) => {
              const isCurrent = customer.stage === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    if (!isCurrent) onSelectStage(st.id);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-start text-xs font-semibold transition ${
                    isCurrent
                      ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white'
                      : 'text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: st.dotColor }}
                    />
                    <span className="truncate">{st.label}</span>
                  </span>
                  {isCurrent && <Check className="h-3.5 w-3.5 shrink-0 text-[#F39211]" />}
                </button>
              );
            })}
          </div>

          <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />

          <div className="space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelectLost('lost_customer');
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/50"
            >
              <UserX className="h-3.5 w-3.5 shrink-0" />
              <span>Kaybedilen Müşteri...</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelectLost('lost_quote');
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-xs font-semibold text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/50"
            >
              <FileX2 className="h-3.5 w-3.5 shrink-0" />
              <span>Kaybedilen Teklif...</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
