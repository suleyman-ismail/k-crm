import { useEffect, useRef, useState } from 'react';
import {
  BellPlus,
  Check,
  ChevronDown,
  Edit3,
  PauseCircle,
  RotateCcw,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { getStageDef } from '@/domain/constants';
import {
  getActivePipelineStages,
  getReopenStageForLost,
  getReopenStageForPassive,
  getStageStepIndex,
  isLostStage,
  isPassiveStage,
} from '@/domain/stages';
import type { Customer, CustomerStage } from '@/types/crm';

interface StagePipelineBarProps {
  customer: Customer;
  writable: boolean;
  showFollowUpPrompt: boolean;
  onSelectStage: (stage: CustomerStage) => void;
  onOpenPassiveModal?: () => void;
  onOpenLossModal: () => void;
  onToggleInstallation: () => void;
  onAddFollowUpTask: () => void;
  onDismissFollowUpPrompt: () => void;
}

export function StagePipelineBar({
  customer,
  writable,
  showFollowUpPrompt,
  onSelectStage,
  onOpenPassiveModal,
  onOpenLossModal,
  onToggleInstallation,
  onAddFollowUpTask,
  onDismissFollowUpPrompt,
}: StagePipelineBarProps) {
  const activeStages = getActivePipelineStages(customer.includesInstallation);
  const lost = isLostStage(customer.stage);
  const passive = isPassiveStage(customer.stage);
  const currentIndex = getStageStepIndex(customer.stage, customer.includesInstallation);
  const currentDef = getStageDef(customer.stage);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenuOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey, true);
    };
  }, [menuOpen]);

  return (
    <div className="space-y-2.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
      {/* Single Compact Row: Current Stage Dropdown + Progress Dots + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-300">
            Müşteri Süreci
          </span>

          {/* Current stage pill / dropdown trigger */}
          {writable ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={`Evre değiştir: ${currentDef.label}`}
                onClick={() => setMenuOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-[#F39211] ${
                  lost
                    ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                    : passive
                      ? 'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
                      : 'border-zinc-300 bg-[#1D1D1D] text-white hover:bg-zinc-800 dark:border-amber-500/45 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: lost ? '#e11d48' : passive ? '#64748B' : currentDef.dotColor,
                  }}
                />
                <span>{currentDef.label}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Müşteri süreç evreleri"
                  className="absolute left-0 top-full z-30 mt-1.5 w-60 rounded-xl border border-zinc-200 bg-white p-1 shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
                >
                  {activeStages.map((st, idx) => {
                    const isCurrent = !lost && !passive && customer.stage === st.id;
                    const isPast = !lost && !passive && currentIndex > idx;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        role="menuitem"
                        aria-current={isCurrent ? 'step' : undefined}
                        onClick={() => {
                          setMenuOpen(false);
                          onSelectStage(st.id);
                        }}
                        className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                          isCurrent
                            ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                            : isPast
                              ? 'text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/50'
                              : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                            isCurrent
                              ? 'bg-white/20 text-white dark:bg-zinc-900/15 dark:text-zinc-900'
                              : isPast
                                ? 'bg-emerald-600 text-white'
                                : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200'
                          }`}
                        >
                          {isPast ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : idx + 1}
                        </span>
                        <span className="truncate">{st.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11px] font-bold ${currentDef.badgeClass}`}
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: currentDef.dotColor }}
              />
              {currentDef.label}
            </span>
          )}

          {/* Compact Progress Dots (other stages as dots) */}
          <nav aria-label="Müşteri süreç ilerleme noktaları">
            <ol className="flex items-center gap-1">
              {activeStages.map((st, idx) => {
                const isCurrent = !lost && !passive && customer.stage === st.id;
                const isPast = !lost && !passive && currentIndex > idx;
                return (
                  <li key={st.id} className="flex items-center">
                    <button
                      type="button"
                      disabled={!writable}
                      aria-current={isCurrent ? 'step' : undefined}
                      aria-label={`${idx + 1}. evre: ${st.label}${
                        isCurrent ? ' (mevcut)' : isPast ? ' (tamamlandı)' : ''
                      }`}
                      title={`${idx + 1}. ${st.label}`}
                      onClick={() => onSelectStage(st.id)}
                      className="group flex items-center justify-center rounded-full p-1.5 sm:p-1 focus-visible:outline-2 focus-visible:outline-[#F39211] disabled:cursor-default"
                    >
                      <span
                        className={`block h-2.5 rounded-full transition-all ${
                          isCurrent
                            ? 'w-5 bg-[#F39211] shadow-xs'
                            : isPast
                              ? 'w-2.5 bg-emerald-500 group-hover:scale-110 dark:bg-emerald-400'
                              : 'w-2.5 bg-zinc-300 group-hover:scale-110 group-hover:bg-zinc-400 dark:bg-zinc-500 dark:group-hover:bg-zinc-400'
                        }`}
                      />
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {!lost && !passive && currentIndex >= 0 && (
            <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-300">
              {currentIndex + 1} / {activeStages.length}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!writable}
            onClick={onToggleInstallation}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition disabled:opacity-50 ${
              customer.includesInstallation
                ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200'
                : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            {customer.includesInstallation ? 'Montaj Dahil' : 'Montaj Ekle'}
          </button>

          {writable && !passive && onOpenPassiveModal && (
            <button
              type="button"
              onClick={onOpenPassiveModal}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              Pasif
            </button>
          )}

          {writable && !lost && (
            <button
              type="button"
              onClick={onOpenLossModal}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-800 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-950"
            >
              <XCircle className="h-3.5 w-3.5" />
              Kaybedildi
            </button>
          )}
        </div>
      </div>

      {/* Passive Banner (shown when stage is passive) */}
      {passive && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-300 bg-slate-100/90 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Pasif Müşteri (Beklemede)
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              {customer.rejectionReason
                ? `Not: ${customer.rejectionReason}`
                : 'Bekleme notu henüz eklenmedi.'}
            </p>
          </div>
          {writable && (
            <div className="flex flex-wrap items-center gap-1.5">
              {onOpenPassiveModal && (
                <button
                  type="button"
                  onClick={onOpenPassiveModal}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:bg-zinc-900 dark:text-slate-200"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Notu Düzenle / Hatırlatma
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectStage(getReopenStageForPassive())}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1D1D1D] px-3 py-1.5 text-xs font-bold text-[#F39211] hover:bg-zinc-800 dark:bg-[#F39211] dark:text-[#1D1D1D]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Aktif Sürece Al
              </button>
            </div>
          )}
        </div>
      )}

      {/* Lost Banner (shown when stage is lost_customer, lost_quote, or legacy rejected) */}
      {lost && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 dark:border-rose-900 dark:bg-rose-950/40">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-bold text-rose-900 dark:text-rose-200">
              {currentDef.label}
            </p>
            <p className="text-xs text-rose-800/90 dark:text-rose-300">
              {customer.rejectionReason
                ? `Neden: ${customer.rejectionReason}`
                : 'Kayıp nedeni henüz eklenmedi.'}
            </p>
          </div>
          {writable && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenLossModal}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-50 dark:border-rose-800 dark:bg-zinc-900 dark:text-rose-200"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Nedeni Düzenle
              </button>
              <button
                type="button"
                onClick={() => onSelectStage(getReopenStageForLost(customer.stage))}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1D1D1D] px-3 py-1.5 text-xs font-bold text-[#F39211] hover:bg-zinc-800 dark:bg-[#F39211] dark:text-[#1D1D1D]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Süreci Yeniden Aç
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3-Day Quote Follow-Up Suggestion Banner */}
      {showFollowUpPrompt && writable && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 dark:border-amber-800 dark:bg-amber-950/40">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-950 dark:text-amber-100">
            <BellPlus className="h-4 w-4 shrink-0 text-[#F39211]" />
            <span>Teklif gönderildi. 3 gün sonraya otomatik takip görevi ekleyelim mi?</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onAddFollowUpTask}
              className="kcrm-orange-btn rounded-lg px-3 py-1.5 text-xs"
            >
              + 3 Gün Takip Ekle
            </button>
            <button
              type="button"
              aria-label="Takip önerisini kapat"
              onClick={onDismissFollowUpPrompt}
              className="rounded-lg p-1 text-amber-900/70 hover:bg-amber-200/50 dark:text-amber-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
