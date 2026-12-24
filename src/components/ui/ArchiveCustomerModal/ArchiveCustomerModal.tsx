import { useEffect, useState } from 'react';
import { Archive } from 'lucide-react';
import { Modal } from '@/components/ui/Modal/Modal';
import { ARCHIVE_REASON_OPTIONS } from '@/domain/stages';
import type { CustomerArchiveReason } from '@/types/crm';

interface ArchiveCustomerModalProps {
  open: boolean;
  companyName: string;
  initialReason?: CustomerArchiveReason;
  initialNote?: string;
  onClose: () => void;
  onConfirm: (reason: CustomerArchiveReason, note: string) => void | Promise<void>;
}

export function ArchiveCustomerModal({
  open,
  companyName,
  initialReason = 'expired',
  initialNote = '',
  onClose,
  onConfirm,
}: ArchiveCustomerModalProps) {
  const [reason, setReason] = useState<CustomerArchiveReason>(initialReason);
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setReason(initialReason);
      setNote(initialNote);
      setSaving(false);
    }
  }, [open, initialReason, initialNote]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm(reason, note.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Arşive Taşı"
      subtitle={`${companyName} kaydı ana Müşteriler ekranından kaldırılıp Arşiv bölümüne taşınır.`}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="space-y-2" role="radiogroup" aria-label="Arşiv nedeni">
          {ARCHIVE_REASON_OPTIONS.map((opt) => {
            const selected = reason === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setReason(opt.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-start transition ${
                  selected
                    ? 'border-[#F39211] bg-amber-50/70 dark:bg-amber-950/30'
                    : 'border-zinc-200 bg-zinc-50/70 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    selected
                      ? 'border-[#F39211] bg-[#F39211]'
                      : 'border-zinc-400 dark:border-zinc-600'
                  }`}
                >
                  {selected && <span className="h-1.5 w-1.5 rounded-full bg-[#1D1D1D]" />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-zinc-900 dark:text-white">{opt.label}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{opt.description}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div>
          <label
            htmlFor="archive-note-input"
            className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
          >
            Kısa not (isteğe bağlı)
          </label>
          <textarea
            id="archive-note-input"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Örn: Çelik çatı yerine alüminyum talep etti, üretim dışı..."
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#F39211] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            disabled={saving}
            className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-60"
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'Taşınıyor...' : 'Arşive Taşı'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
