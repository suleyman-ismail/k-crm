import { Check, RefreshCw, Sparkles, X } from 'lucide-react';
import { APP_VERSION } from '@/domain/constants';
import { compareVersions } from '@/hooks/usePwaUpdates';
import type { ChangelogRelease } from '@/types/crm';
import { Modal } from '@/components/ui/Modal/Modal';

interface WhatsNewModalProps {
  release: ChangelogRelease | null;
  updateReady: boolean;
  onDismiss: () => void;
  onDismissBanner?: () => void;
  onApplyUpdate: () => void;
  onStartTour?: (version?: string) => void;
}

export function WhatsNewModal({
  release,
  updateReady,
  onDismiss,
  onDismissBanner,
  onApplyUpdate,
  onStartTour,
}: WhatsNewModalProps) {
  return (
    <>
      {updateReady && (
        <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 bg-[#1D1D1D] px-4 py-2 text-xs text-white border-b border-[#F39211]/40">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#F39211]" />
            <span>K CRM için yeni güncelleme hazır.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onApplyUpdate}
              className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Hemen Güncelle
            </button>
            {onDismissBanner && (
              <button
                type="button"
                onClick={onDismissBanner}
                aria-label="Güncelleme bildirimini kapat"
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(release)}
        onClose={onDismiss}
        title={release?.title ?? 'K CRM Güncellendi'}
        subtitle={release ? `Sürüm v${release.version} · ${release.releasedAt}` : undefined}
        maxWidthClass="max-w-lg"
      >
        {release && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-amber-50 p-3.5 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
              <img
                src="./icon-192.png"
                alt="K CRM"
                className="h-12 w-12 rounded-xl shadow-sm shrink-0"
              />
              <div>
                <p className="text-sm font-bold text-zinc-900 dark:text-white">
                  Yeni Gelen Özellikler
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                  Kadnar Group B2B K CRM otomatik olarak güncellendi.
                </p>
              </div>
            </div>

            <ul className="space-y-2.5">
              {release.highlights.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-zinc-800 dark:text-zinc-200"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F39211] text-[#1D1D1D]">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              {onStartTour && !updateReady && compareVersions(release.version, APP_VERSION) <= 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onDismiss();
                    onStartTour(release.version);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Sparkles className="h-4 w-4 text-[#F39211]" />
                  Turu Başlat
                </button>
              )}
              {updateReady && (
                <button
                  type="button"
                  onClick={onApplyUpdate}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
                >
                  <RefreshCw className="h-4 w-4" />
                  Yenile
                </button>
              )}
              <button
                type="button"
                onClick={onDismiss}
                className="kcrm-orange-btn rounded-xl px-5 py-2.5 text-sm"
              >
                Harika, Başlayalım
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
