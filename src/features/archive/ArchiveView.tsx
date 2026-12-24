import { useMemo, useState } from 'react';
import { Archive, RotateCcw, Search, Trash2 } from 'lucide-react';
import { ConfirmModal } from '@/components/ui/ConfirmModal/ConfirmModal';
import { canWrite } from '@/domain/permissions';
import {
  getArchiveReasonMeta,
  isArchivedCustomer,
  type ArchiveCategory,
} from '@/domain/stages';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer } from '@/types/crm';

type ArchiveFilter = 'all' | ArchiveCategory;

const FILTER_CHIPS: Array<{ id: ArchiveFilter; label: string }> = [
  { id: 'all', label: 'Tümü' },
  { id: 'expired', label: 'Süresi Doldu' },
  { id: 'out_of_scope', label: 'Üretim Dışı' },
  { id: 'passive', label: 'Pasif' },
  { id: 'lost', label: 'Kaybedilen' },
  { id: 'other', label: 'Diğer' },
];

export function ArchiveView() {
  const customers = useCrmStore((s) => s.customers);
  const users = useCrmStore((s) => s.users);
  const user = useCrmStore((s) => s.user);
  const openCustomer = useCrmStore((s) => s.openCustomer);
  const unarchiveCustomer = useCrmStore((s) => s.unarchiveCustomer);
  const trashCustomer = useCrmStore((s) => s.trashCustomer);

  const [filter, setFilter] = useState<ArchiveFilter>('all');
  const [query, setQuery] = useState('');
  const [trashTarget, setTrashTarget] = useState<Customer | null>(null);
  const [trashing, setTrashing] = useState(false);

  const writable = canWrite(user);

  const archivedCustomers = useMemo(
    () => customers.filter((c) => isArchivedCustomer(c)),
    [customers],
  );

  const counts = useMemo(() => {
    const map: Record<ArchiveFilter, number> = {
      all: archivedCustomers.length,
      expired: 0,
      out_of_scope: 0,
      passive: 0,
      lost: 0,
      other: 0,
    };
    for (const c of archivedCustomers) {
      const meta = getArchiveReasonMeta(c);
      map[meta.category] += 1;
    }
    return map;
  }, [archivedCustomers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return archivedCustomers
      .filter((c) => {
        if (filter !== 'all' && getArchiveReasonMeta(c).category !== filter) {
          return false;
        }
        if (!q) return true;
        const meta = getArchiveReasonMeta(c);
        return [
          c.companyName,
          c.contactName,
          c.country,
          c.city,
          c.email,
          c.phone,
          c.rejectionReason,
          meta.label,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) =>
        String(b.archivedAt || b.updatedAt).localeCompare(String(a.archivedAt || a.updatedAt)),
      );
  }, [archivedCustomers, filter, query]);

  const handleConfirmTrash = async () => {
    if (!trashTarget) return;
    setTrashing(true);
    try {
      await trashCustomer(trashTarget.id);
      setTrashTarget(null);
    } finally {
      setTrashing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="kcrm-surface flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
            <Archive className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-zinc-900 dark:text-white">
              Arşiv
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Süresi dolan, üretim dışı, pasif ve kaybedilen talepler neden rozetiyle tek yerde tutulur.
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Arşivde ara..."
            aria-label="Arşivde ara"
            className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 ps-9 pe-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#F39211] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Arşiv neden filtreleri">
        {FILTER_CHIPS.map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(chip.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-[#1D1D1D] text-white dark:bg-[#F39211] dark:text-[#1D1D1D]'
                  : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-[#16171A] dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <span>{chip.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                  active
                    ? 'bg-white/20 text-white dark:bg-black/20 dark:text-[#1D1D1D]'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {counts[chip.id]}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="kcrm-surface flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
          <Archive className="mb-2 h-8 w-8 text-zinc-300 dark:text-zinc-600" aria-hidden="true" />
          <p className="text-sm font-bold text-zinc-700 dark:text-zinc-200">
            Bu filtrede arşivlenmiş kayıt yok.
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Ana Müşteriler listesindeki kayıtları gerektiğinde Arşiv&apos;e taşıyabilirsiniz.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((c) => {
            const meta = getArchiveReasonMeta(c);
            const ownerName = users.find((u) => u.id === c.assignedTo)?.fullName ?? '';
            const dateStr = c.archivedAt || c.updatedAt;
            const dateLabel = dateStr
              ? new Date(dateStr).toLocaleDateString('tr-TR', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : '';
            return (
              <div
                key={c.id}
                className="kcrm-surface flex flex-col gap-3 rounded-2xl p-3.5 transition hover:border-zinc-300 dark:hover:border-zinc-700 sm:flex-row sm:items-center sm:justify-between"
              >
                <button
                  type="button"
                  onClick={() => openCustomer(c.id)}
                  className="min-w-0 flex-1 text-start focus-visible:outline-2 focus-visible:outline-[#F39211]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-extrabold text-zinc-900 dark:text-white">
                      {c.companyName}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {[c.contactName, [c.city, c.country].filter(Boolean).join(', '), ownerName, dateLabel]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {meta.detail && (
                    <p className="mt-1 line-clamp-2 text-xs text-zinc-600 dark:text-zinc-300">
                      Neden: {meta.detail}
                    </p>
                  )}
                </button>

                {writable && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void unarchiveCustomer(c.id)}
                      aria-label={`${c.companyName} kaydını aktifleştir`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-bold text-zinc-800 transition hover:border-[#F39211] hover:text-[#9A5200] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-[#F39211] dark:hover:text-[#F39211]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Aktifleştir</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrashTarget(c)}
                      aria-label={`${c.companyName} kaydını Silinenler'e taşı`}
                      title="Silinenler'e taşı"
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/70 dark:bg-zinc-900 dark:text-rose-400 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(trashTarget)}
        title="Silinenler'e Taşı"
        description={
          trashTarget
            ? `${trashTarget.companyName} kaydını Silinenler (Çöp Kutusu) bölümüne taşımak istediğinize emin misiniz? İstediğinizde geri yükleyebilirsiniz.`
            : ''
        }
        confirmLabel="Silinenler'e Taşı"
        cancelLabel="Vazgeç"
        tone="danger"
        busy={trashing}
        onCancel={() => setTrashTarget(null)}
        onConfirm={handleConfirmTrash}
      />
    </div>
  );
}
