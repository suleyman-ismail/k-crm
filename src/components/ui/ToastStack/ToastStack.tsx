import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useCrmStore } from '@/store/useCrmStore';

export function ToastStack() {
  const toasts = useCrmStore((s) => s.toasts);
  const dismissToast = useCrmStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-2 z-50 flex flex-col items-center gap-2 px-4 lg:top-auto lg:bottom-6 lg:left-6 lg:right-auto lg:items-start"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-none flex w-full max-w-sm items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-lg ${
            t.kind === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100'
              : t.kind === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100'
                : 'border-zinc-200 bg-white text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100'
          }`}
        >
          {t.kind === 'error' ? (
            <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          ) : t.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#F39211]" />
          )}
          <span className="flex-1 text-xs font-medium sm:text-sm">{t.message}</span>
          <button
            type="button"
            aria-label="Bildirimi kapat"
            onClick={() => dismissToast(t.id)}
            className="pointer-events-auto rounded p-1 opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
