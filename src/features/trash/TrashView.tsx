import { useMemo, useState } from 'react';
import { RotateCcw, Search, Trash2 } from 'lucide-react';
import { ConfirmModal } from '@/components/ui/ConfirmModal/ConfirmModal';
import { canWrite } from '@/domain/permissions';
import { isDeletedCustomer } from '@/domain/stages';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer } from '@/types/crm';

export function TrashView() {
  const customers = useCrmStore((s) => s.customers);
  const users = useCrmStore((s) => s.users);
  const user = useCrmStore((s) => s.user);
  const restoreCustomer = useCrmStore((s) => s.restoreCustomer);
  const deleteCustomer = useCrmStore((s) => s.deleteCustomer);

  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState(false);

  const writable = canWrite(user);

  const deletedCustomers = useMemo(
    () =>
      customers
        .filter((c) => isDeletedCustomer(c))
        .sort((a, b) => String(b.deletedAt || '').localeCompare(String(a.deletedAt || ''))),
    [customers],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return deletedCustomers;
    return deletedCustomers.filter((c) =>
      [c.companyName, c.contactName, c.country, c.city, c.email, c.phone]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [deletedCustomers, query]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCustomer(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="kcrm-surface flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-zinc-900 dark:text-white">
              Silinenler
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Silinen müşteriler burada bekler; tek tıkla geri yüklenebilir veya kalıcı olarak silinebilir.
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
            placeholder="Silinenlerde ara..."
            aria-label="Silinenlerde ara"
            className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 ps-9 pe-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#F39211] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="kcrm-surface flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
          <Trash2 className="mb-2 h-8 w-8 text-zinc-300 dark:text-zinc-600" aria-hidden="true" />
          <p className="text-sm font-bold text-zinc-700 dark:text-zinc-200">
            Silinenler kutusu boş.
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Bir müşteriyi sildiğinizde kalıcı olarak yok olmadan önce burada listelenir.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((c) => {
            const deletedByName = users.find((u) => u.id === c.deletedBy)?.fullName ?? '';
            const deletedDate = c.deletedAt
              ? new Date(c.deletedAt).toLocaleDateString('tr-TR', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';
            return (
              <div
                key={c.id}
                className="kcrm-surface flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-zinc-900 dark:text-white">
                    {c.companyName}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {[
                      c.contactName,
                      [c.city, c.country].filter(Boolean).join(', '),
                      deletedByName ? `Silen: ${deletedByName}` : '',
                      deletedDate,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>

                {writable && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void restoreCustomer(c.id)}
                      aria-label={`${c.companyName} kaydını geri yükle`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-bold text-zinc-800 transition hover:border-[#F39211] hover:text-[#9A5200] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-[#F39211] dark:hover:text-[#F39211]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Geri Yükle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      aria-label={`${c.companyName} kaydını kalıcı sil`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Kalıcı Sil</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Kalıcı Olarak Sil"
        description={
          deleteTarget
            ? `${deleteTarget.companyName} ve tüm bağlı kayıtları (dosyalar, teklifler, mesajlar, e-postalar) kalıcı olarak silinecek. Bu işlem geri alınamaz.`
            : ''
        }
        confirmLabel="Evet, Kalıcı Sil"
        cancelLabel="Vazgeç"
        tone="danger"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
