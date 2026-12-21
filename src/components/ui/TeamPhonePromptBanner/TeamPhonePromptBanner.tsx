import { useState, type FormEvent } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { teamPhoneSchema } from '@/schemas/crmSchemas';
import { useCrmStore } from '@/store/useCrmStore';

export function TeamPhonePromptBanner() {
  const user = useCrmStore((s) => s.user);
  const updateOwnProfile = useCrmStore((s) => s.updateOwnProfile);

  const [dismissedForUserId, setDismissedForUserId] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!user || (user.phone && user.phone.trim().length > 0) || dismissedForUserId === user.id) {
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = phone.trim();
    if (!trimmed) {
      setError('Lütfen WhatsApp numaranızı ülke kodu ile girin (örn. +90 5xx xxx xx xx).');
      return;
    }
    const parsed = teamPhoneSchema.safeParse(trimmed);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Geçerli bir telefon numarası girin.');
      return;
    }
    setSaving(true);
    try {
      await updateOwnProfile({
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        phone: parsed.data,
      });
      setPhone('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Telefon numarası kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="Ekip WhatsApp numarası kaydetme hatırlatması"
      className="mb-4 rounded-2xl border border-emerald-300 bg-emerald-50/90 p-3.5 shadow-xs dark:border-emerald-800/80 dark:bg-emerald-950/35 sm:p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <MessageCircle className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xs font-extrabold text-emerald-950 dark:text-emerald-100 sm:text-sm">
              WhatsApp numaranızı kaydedin
            </h2>
            <p className="mt-0.5 text-[11px] text-emerald-900/80 dark:text-emerald-200/80">
              Ekip arkadaşlarınızın K CRM içinden size tek dokunuşla WhatsApp ile ulaşabilmesi için numaranızı ekleyin.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+90 5xx xxx xx xx"
            aria-label="WhatsApp telefon numaranız"
            maxLength={40}
            className="min-w-[180px] flex-1 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none dark:border-emerald-700 dark:bg-zinc-900 dark:text-white sm:w-48 sm:flex-none"
          />
          <button
            type="submit"
            disabled={saving}
            aria-label="WhatsApp numaramı kaydet"
            className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
          <button
            type="button"
            onClick={() => setDismissedForUserId(user.id)}
            aria-label="Numara hatırlatmasını şimdilik kapat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
          >
            <X className="h-4 w-4" />
          </button>
        </form>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </section>
  );
}
