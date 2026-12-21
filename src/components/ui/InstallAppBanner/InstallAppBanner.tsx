import { useEffect, useState } from 'react';
import { Download, MoreVertical, PlusSquare, Share, X } from 'lucide-react';

export interface InstallAppBannerProps {
  visible: boolean;
  canNativeInstall: boolean;
  isIos: boolean;
  onInstall: () => Promise<boolean>;
  onDismiss: () => void;
}

export function InstallAppBanner({
  visible,
  canNativeInstall,
  isIos,
  onInstall,
  onDismiss,
}: InstallAppBannerProps) {
  const [guideOpen, setGuideOpen] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (!guideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideOpen]);

  if (!visible) return null;

  const handleInstallClick = async () => {
    if (canNativeInstall) {
      setInstalling(true);
      try {
        await onInstall();
      } finally {
        setInstalling(false);
      }
      return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      <div
        role="region"
        aria-label="K CRM uygulamasını telefona yükle"
        className="border-b border-[#F39211]/30 bg-[#1D1D1D] text-white"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="./icon-192.png"
              alt="K CRM"
              className="h-8 w-8 shrink-0 rounded-lg ring-1 ring-[#F39211]/60"
            />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-bold text-white sm:text-sm">
                K CRM Uygulamasını İndir
              </p>
              <p className="truncate text-[11px] text-zinc-300">
                {canNativeInstall
                  ? 'Tek dokunuşla ana ekrana ekle, hızlı eriş'
                  : isIos
                    ? 'iPhone ana ekranına ekle, tam ekran kullan'
                    : 'Ana ekrana ekle, uygulama gibi kullan'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={installing}
              onClick={() => void handleInstallClick()}
              aria-label="K CRM uygulamasını indir"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F39211] px-3 py-1.5 text-xs font-extrabold text-[#1D1D1D] transition hover:bg-[#ff9f24] active:scale-95 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>{installing ? 'Açılıyor...' : 'İndir'}</span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Uygulama indirme çubuğunu kapat"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kcrm-install-guide-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-xs sm:items-center"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-5 text-zinc-900 shadow-2xl dark:border-zinc-800 dark:bg-[#16171A] dark:text-zinc-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="./icon-192.png"
                  alt="K CRM"
                  className="h-10 w-10 rounded-xl ring-1 ring-[#F39211]/50"
                />
                <div>
                  <h2
                    id="kcrm-install-guide-title"
                    className="text-sm font-extrabold text-zinc-900 dark:text-white"
                  >
                    K CRM&apos;i Ana Ekrana Ekle
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isIos ? 'iPhone / Safari (2 kısa adım)' : 'Tarayıcı menüsünden 2 kısa adım'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Kurulum rehberini kapat"
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIos ? (
              <ol className="mt-4 space-y-2.5 text-xs text-zinc-700 dark:text-zinc-200">
                <li className="flex items-start gap-2.5 rounded-xl bg-zinc-50 p-2.5 dark:bg-zinc-900/70">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F39211]/20 text-[11px] font-extrabold text-[#B86A00] dark:text-[#F39211]">
                    1
                  </span>
                  <span className="leading-relaxed">
                    Safari&apos;de ekranın altındaki{' '}
                    <strong className="inline-flex items-center gap-1 font-bold">
                      <Share className="inline h-3.5 w-3.5" /> Paylaş
                    </strong>{' '}
                    simgesine dokunun.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-zinc-50 p-2.5 dark:bg-zinc-900/70">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F39211]/20 text-[11px] font-extrabold text-[#B86A00] dark:text-[#F39211]">
                    2
                  </span>
                  <span className="leading-relaxed">
                    Listeden{' '}
                    <strong className="inline-flex items-center gap-1 font-bold">
                      <PlusSquare className="inline h-3.5 w-3.5" /> Ana Ekrana Ekle
                    </strong>{' '}
                    seçeneğine dokunup sağ üstten <strong>Ekle</strong> deyin.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-xs text-zinc-700 dark:text-zinc-200">
                <li className="flex items-start gap-2.5 rounded-xl bg-zinc-50 p-2.5 dark:bg-zinc-900/70">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F39211]/20 text-[11px] font-extrabold text-[#B86A00] dark:text-[#F39211]">
                    1
                  </span>
                  <span className="leading-relaxed">
                    Tarayıcının sağ üstündeki{' '}
                    <strong className="inline-flex items-center gap-1 font-bold">
                      <MoreVertical className="inline h-3.5 w-3.5" /> Menü
                    </strong>{' '}
                    simgesine dokunun.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl bg-zinc-50 p-2.5 dark:bg-zinc-900/70">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F39211]/20 text-[11px] font-extrabold text-[#B86A00] dark:text-[#F39211]">
                    2
                  </span>
                  <span className="leading-relaxed">
                    <strong>&quot;Uygulamayı yükle&quot;</strong> veya{' '}
                    <strong>&quot;Ana ekrana ekle&quot;</strong> seçeneğine dokunun.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              aria-label="Kurulum rehberini anladım ve kapat"
              className="mt-4 w-full rounded-xl bg-[#F39211] py-2.5 text-xs font-extrabold text-[#1D1D1D] transition hover:bg-[#ff9f24]"
            >
              Anladım
            </button>
          </div>
        </div>
      )}
    </>
  );
}
