import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Palette, Pin, PinOff, Plus, Tag, X } from 'lucide-react';
import {
  CUSTOMER_CARD_COLORS,
  CUSTOMER_TAG_COLORS,
  getCustomerTagColorMeta,
} from '@/domain/constants';
import type { CustomerCardColor, CustomerTag, CustomerTagColor } from '@/types/crm';

interface CustomerCardColorSwatchesProps {
  value?: CustomerCardColor;
  onChange: (color: CustomerCardColor) => void;
  size?: 'sm' | 'md';
}

export function CustomerCardColorSwatches({
  value = 'default',
  onChange,
  size = 'sm',
}: CustomerCardColorSwatchesProps) {
  const dim = size === 'sm' ? 'h-5 w-5' : 'h-6.5 w-6.5';
  return (
    <div
      role="radiogroup"
      aria-label="Müşteri kart rengi"
      className="flex flex-wrap items-center gap-1.5"
    >
      {CUSTOMER_CARD_COLORS.map((meta) => {
        const active = (value ?? 'default') === meta.id;
        return (
          <button
            key={meta.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`Kart rengi: ${meta.label}`}
            title={meta.label}
            onClick={(e) => {
              e.stopPropagation();
              onChange(meta.id);
            }}
            style={{ backgroundColor: meta.swatch }}
            className={`${dim} relative flex items-center justify-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-[#F39211] ${
              active
                ? 'scale-110 border-[#1D1D1D] ring-2 ring-[#F39211] dark:border-white'
                : 'border-zinc-300 hover:scale-105 dark:border-zinc-600'
            }`}
          >
            {active && (
              <Check
                aria-hidden="true"
                className="h-3 w-3 stroke-[3] text-zinc-900"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

interface CustomerTagChipsProps {
  tagIds?: string[];
  catalog: CustomerTag[];
  maxVisible?: number;
  size?: 'xs' | 'sm';
  onRemove?: (tagId: string) => void;
}

export function CustomerTagChips({
  tagIds = [],
  catalog,
  maxVisible,
  size = 'xs',
  onRemove,
}: CustomerTagChipsProps) {
  const resolved = tagIds
    .map((id) => catalog.find((t) => t.id === id))
    .filter((t): t is CustomerTag => Boolean(t));

  if (resolved.length === 0) return null;

  const visible = typeof maxVisible === 'number' ? resolved.slice(0, maxVisible) : resolved;
  const hiddenCount = resolved.length - visible.length;

  return (
    <div className="flex flex-wrap items-center gap-1">
      {visible.map((tag) => {
        const meta = getCustomerTagColorMeta(tag.color);
        return (
          <span
            key={tag.id}
            className={`inline-flex max-w-[140px] items-center gap-1 rounded-md border font-semibold ${meta.pillClass} ${
              size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-1.5 py-0.5 text-[10px] leading-tight'
            }`}
          >
            <Tag
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0"
              style={{ color: meta.dotColor, fill: meta.dotColor }}
            />
            <span className="truncate">{tag.label}</span>
            {onRemove && (
              <button
                type="button"
                aria-label={`${tag.label} etiketini kaldır`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(tag.id);
                }}
                className="ms-0.5 rounded p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            )}
          </span>
        );
      })}
      {hiddenCount > 0 && (
        <span className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
          +{hiddenCount}
        </span>
      )}
    </div>
  );
}

interface CustomerTagPickerProps {
  selectedTagIds?: string[];
  catalog: CustomerTag[];
  writable: boolean;
  triggerVariant?: 'button' | 'icon';
  align?: 'responsive' | 'start' | 'end';
  cardColor?: CustomerCardColor;
  pinned?: boolean;
  onChangeTags: (nextTagIds: string[]) => void;
  onChangeCardColor?: (nextColor: CustomerCardColor) => void;
  onTogglePin?: () => void;
  onCreateTag: (label: string, color: CustomerTagColor) => Promise<CustomerTag | null>;
  onDeleteTag?: (tagId: string) => void;
}

const MAX_CUSTOMER_TAGS = 12;

interface CustomerTagPanelProps {
  title?: string;
  selectedTagIds?: string[];
  catalog: CustomerTag[];
  cardColor?: CustomerCardColor;
  pinned?: boolean;
  onChangeTags: (nextTagIds: string[]) => void;
  onChangeCardColor?: (nextColor: CustomerCardColor) => void;
  onTogglePin?: () => void;
  onCreateTag: (label: string, color: CustomerTagColor) => Promise<CustomerTag | null>;
  onDeleteTag?: (tagId: string) => void;
  onClose: () => void;
}

function CustomerTagPanel({
  title = 'Müşteri Etiketleri',
  selectedTagIds = [],
  catalog,
  cardColor = 'default',
  pinned = false,
  onChangeTags,
  onChangeCardColor,
  onTogglePin,
  onCreateTag,
  onDeleteTag,
  onClose,
}: CustomerTagPanelProps) {
  const [newLabel, setNewLabel] = useState('');
  const [newColor, setNewColor] = useState<CustomerTagColor>('orange');
  const [creating, setCreating] = useState(false);
  const [limitWarning, setLimitWarning] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const validSelectedTagIds = selectedTagIds.filter((id) => catalog.some((t) => t.id === id));

  const toggleTag = (tagId: string) => {
    const exists = validSelectedTagIds.includes(tagId);
    if (!exists && validSelectedTagIds.length >= MAX_CUSTOMER_TAGS) {
      setLimitWarning(`Bir müşteriye en fazla ${MAX_CUSTOMER_TAGS} etiket eklenebilir.`);
      return;
    }
    setLimitWarning('');
    const next = exists
      ? validSelectedTagIds.filter((id) => id !== tagId)
      : [...validSelectedTagIds, tagId];
    onChangeTags(next);
  };

  const handleCreate = async () => {
    const trimmed = newLabel.trim();
    if (!trimmed || creating) return;
    setCreating(true);
    try {
      const created = await onCreateTag(trimmed, newColor);
      if (created) {
        if (!validSelectedTagIds.includes(created.id)) {
          if (validSelectedTagIds.length >= MAX_CUSTOMER_TAGS) {
            setLimitWarning(
              `Etiket eklendi ancak bir müşteriye en fazla ${MAX_CUSTOMER_TAGS} etiket atanabilir.`,
            );
          } else {
            setLimitWarning('');
            onChangeTags([...validSelectedTagIds, created.id]);
          }
        }
        setNewLabel('');
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
        <span className="truncate text-xs font-bold text-zinc-800 dark:text-zinc-100">
          {title}{' '}
          <span className="font-normal text-zinc-500">
            ({validSelectedTagIds.length}/{MAX_CUSTOMER_TAGS})
          </span>
        </span>
        <button
          type="button"
          aria-label="Etiket penceresini kapat"
          onClick={onClose}
          className="shrink-0 rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Quick Pin & Full Card Color Controls */}
      {(onTogglePin || onChangeCardColor) && (
        <div className="mb-2.5 space-y-2 rounded-xl border border-zinc-100 bg-zinc-50/80 p-2 dark:border-zinc-800 dark:bg-zinc-950/60">
          {onTogglePin && (
            <button
              type="button"
              aria-pressed={pinned}
              onClick={() => onTogglePin()}
              className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                pinned
                  ? 'border-[#F39211] bg-amber-100 text-amber-950 dark:border-[#F39211] dark:bg-amber-950/70 dark:text-amber-200'
                  : 'border-zinc-200 bg-white text-zinc-800 hover:border-[#F39211] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {pinned ? (
                  <PinOff className="h-3.5 w-3.5 text-[#F39211]" />
                ) : (
                  <Pin className="h-3.5 w-3.5 text-[#F39211]" />
                )}
                <span>{pinned ? 'Sabitlemeyi Kaldır' : 'Başa Tuttur (Küçük Kare)'}</span>
              </span>
              {pinned && (
                <span className="rounded bg-[#F39211] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1D1D1D]">
                  Sabit
                </span>
              )}
            </button>
          )}

          {onChangeCardColor && (
            <div>
              <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <Palette className="h-3 w-3 text-[#F39211]" />
                <span>Kart Rengi (Tüm Kart)</span>
              </p>
              <CustomerCardColorSwatches
                value={cardColor}
                onChange={onChangeCardColor}
                size="sm"
              />
            </div>
          )}
        </div>
      )}

      {limitWarning && (
        <p
          role="status"
          className="mb-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
        >
          {limitWarning}
        </p>
      )}

      <div className="max-h-48 space-y-1 overflow-y-auto pe-0.5">
        {catalog.map((tag) => {
          const selected = validSelectedTagIds.includes(tag.id);
          const meta = getCustomerTagColorMeta(tag.color);
          const confirmingDelete = confirmDeleteId === tag.id;
          return (
            <div key={tag.id} className="flex items-center gap-1">
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => toggleTag(tag.id)}
                className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-xs font-semibold transition ${
                  selected
                    ? 'bg-amber-50/90 text-zinc-950 dark:bg-amber-950/40 dark:text-white'
                    : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Tag
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: meta.dotColor, fill: meta.dotColor }}
                  />
                  <span className="truncate">{tag.label}</span>
                </span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#F39211]" />}
              </button>
              {onDeleteTag && catalog.length > 1 && (
                confirmingDelete ? (
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      aria-label={`${tag.label} etiketini silmeyi onayla`}
                      onClick={() => {
                        onDeleteTag(tag.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-rose-700"
                    >
                      Sil
                    </button>
                    <button
                      type="button"
                      aria-label="Silmeyi iptal et"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-zinc-200"
                    >
                      İptal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`${tag.label} etiketini katalogdan sil`}
                    onClick={() => setConfirmDeleteId(tag.id)}
                    className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )
              )}
            </div>
          );
        })}
      </div>

      {/* Create new custom tag */}
      <div className="mt-2 border-t border-zinc-100 pt-2 dark:border-zinc-800">
        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
          Yeni Etiket Ekle
        </p>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newLabel}
            maxLength={32}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleCreate();
              }
            }}
            placeholder="Örn. 40HC İhracat, Villa..."
            aria-label="Yeni etiket adı"
            className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#F39211] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
          <button
            type="button"
            disabled={!newLabel.trim() || creating}
            onClick={() => void handleCreate()}
            className="kcrm-orange-btn shrink-0 rounded-lg px-2.5 py-1 text-xs disabled:opacity-50"
          >
            Ekle
          </button>
        </div>
        <div
          role="radiogroup"
          aria-label="Etiket rengi"
          className="mt-2 flex flex-wrap items-center gap-1.5"
        >
          {CUSTOMER_TAG_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={newColor === c.id}
              aria-label={c.label}
              title={c.label}
              onClick={() => setNewColor(c.id)}
              style={{ backgroundColor: c.dotColor }}
              className={`h-4 w-4 rounded-full transition ${
                newColor === c.id
                  ? 'scale-110 ring-2 ring-zinc-900 ring-offset-1 dark:ring-white dark:ring-offset-zinc-900'
                  : 'opacity-80 hover:opacity-100'
              }`}
            />
          ))}
        </div>
      </div>
    </>
  );
}

export function CustomerTagPicker({
  selectedTagIds = [],
  catalog,
  writable,
  triggerVariant = 'button',
  align = 'responsive',
  cardColor,
  pinned,
  onChangeTags,
  onChangeCardColor,
  onTogglePin,
  onCreateTag,
  onDeleteTag,
}: CustomerTagPickerProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const validSelectedTagIds = selectedTagIds.filter((id) => catalog.some((t) => t.id === id));

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!writable) return null;

  const toggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect && typeof window !== 'undefined' && window.innerHeight > 0) {
      const bottomReserve = window.innerWidth < 768 ? 76 : 16;
      const spaceBelow = window.innerHeight - rect.bottom - bottomReserve;
      const spaceAbove = rect.top - 16;
      const neededHeight = onTogglePin || onChangeCardColor ? 410 : 320;
      setOpenUpward(spaceBelow < neededHeight && spaceAbove > spaceBelow);
    } else {
      setOpenUpward(false);
    }
    setOpen(true);
  };

  const alignClass =
    align === 'start'
      ? 'start-0'
      : align === 'end'
        ? 'end-0'
        : 'start-0 sm:start-auto sm:end-0';
  const verticalClass = openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5';

  return (
    <div ref={containerRef} className="relative inline-block">
      {triggerVariant === 'icon' ? (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label="Müşteri etiketlerini düzenle"
          title="Etiket ve Kart Rengi"
          onClick={toggleOpen}
          className={`flex h-7 w-7 items-center justify-center rounded-lg border transition ${
            validSelectedTagIds.length > 0
              ? 'border-[#F39211]/60 bg-amber-50 text-[#D97706] hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-[#F39211]'
              : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
        </button>
      ) : (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label="Müşteri etiketi ekle veya düzenle"
          onClick={toggleOpen}
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-700 transition hover:border-[#F39211] hover:bg-amber-50/70 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-[#F39211] dark:hover:text-white"
        >
          <Tag className="h-3 w-3 text-[#F39211]" />
          Etiketler
          <Plus className="h-3 w-3" />
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Müşteri etiket seçici"
          data-placement={openUpward ? 'top' : 'bottom'}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className={`absolute ${alignClass} ${verticalClass} z-40 w-68 max-w-[calc(100vw-2rem)] rounded-xl border border-zinc-200 bg-white p-2.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900`}
        >
          <CustomerTagPanel
            selectedTagIds={selectedTagIds}
            catalog={catalog}
            cardColor={cardColor}
            pinned={pinned}
            onChangeTags={onChangeTags}
            onChangeCardColor={onChangeCardColor}
            onTogglePin={onTogglePin}
            onCreateTag={onCreateTag}
            onDeleteTag={onDeleteTag}
            onClose={() => setOpen(false)}
          />
        </div>
      )}
    </div>
  );
}

interface CustomerTagContextMenuProps {
  customerName: string;
  anchor: { x: number; y: number };
  selectedTagIds?: string[];
  catalog: CustomerTag[];
  cardColor?: CustomerCardColor;
  pinned?: boolean;
  onChangeTags: (nextTagIds: string[]) => void;
  onChangeCardColor?: (nextColor: CustomerCardColor) => void;
  onTogglePin?: () => void;
  onCreateTag: (label: string, color: CustomerTagColor) => Promise<CustomerTag | null>;
  onDeleteTag?: (tagId: string) => void;
  onClose: () => void;
}

export function CustomerTagContextMenu({
  customerName,
  anchor,
  selectedTagIds = [],
  catalog,
  cardColor = 'default',
  pinned = false,
  onChangeTags,
  onChangeCardColor,
  onTogglePin,
  onCreateTag,
  onDeleteTag,
  onClose,
}: CustomerTagContextMenuProps) {
  const openedAtRef = useRef<number>(Date.now());
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (Date.now() - openedAtRef.current < 400) return;
      if (dialogRef.current && event.target instanceof Node && !dialogRef.current.contains(event.target)) {
        onClose();
      }
    };
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, [onClose]);

  const isDesktop = viewport.width >= 640;
  const menuWidth = 288;
  const menuEstHeight = onTogglePin || onChangeCardColor ? 470 : 380;
  const left = Math.min(Math.max(12, anchor.x), Math.max(12, viewport.width - menuWidth - 12));
  const top = Math.min(Math.max(12, anchor.y), Math.max(12, viewport.height - menuEstHeight - 12));

  const handleBackdropClick = () => {
    // Ignore synthetic click fired immediately when finger lifts after a mobile long-press
    if (Date.now() - openedAtRef.current < 400) return;
    onClose();
  };

  const menuNode = (
    <div
      className="fixed inset-0 z-[100] bg-black/30 backdrop-blur-[1px] sm:pointer-events-none sm:bg-transparent sm:backdrop-blur-none"
      onClick={handleBackdropClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal={!isDesktop || undefined}
        aria-label={`${customerName} etiketlerini düzenle`}
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        style={isDesktop ? { left, top, width: menuWidth } : undefined}
        className={
          isDesktop
            ? 'pointer-events-auto fixed max-h-[calc(100vh-1.5rem)] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-3 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900'
            : 'pointer-events-auto fixed inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-zinc-200 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-zinc-700 dark:bg-zinc-900'
        }
      >
        {!isDesktop && (
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        )}
        <CustomerTagPanel
          title={customerName}
          selectedTagIds={selectedTagIds}
          catalog={catalog}
          cardColor={cardColor}
          pinned={pinned}
          onChangeTags={onChangeTags}
          onChangeCardColor={onChangeCardColor}
          onTogglePin={onTogglePin}
          onCreateTag={onCreateTag}
          onDeleteTag={onDeleteTag}
          onClose={onClose}
        />
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(menuNode, document.body) : menuNode;
}
