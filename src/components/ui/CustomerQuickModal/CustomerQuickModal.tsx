import {
  useEffect,
  useRef,
  useState,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { Mail, Maximize2, MessageCircle, MessageSquare, Phone, Pin, X } from 'lucide-react';
import { CustomerEmailModal } from '@/components/ui/CustomerEmailModal/CustomerEmailModal';
import { getStageDef } from '@/domain/constants';
import { lockBodyScroll } from '@/domain/bodyScrollLock';
import { triggerHaptic } from '@/domain/haptics';
import { getUnreadCustomerChatCount } from '@/domain/permissions';
import { buildWhatsAppUrl } from '@/domain/pricing';
import { CustomerDetailView } from '@/features/customers/CustomerDetailView';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer } from '@/types/crm';

export const SWIPE_CLOSE_THRESHOLD = 110;

export interface CustomerQuickModalProps {
  customer: Customer | null;
  open: boolean;
  onClose: () => void;
  onExpandToPage: () => void;
}

export function CustomerQuickModal({
  customer,
  open,
  onClose,
  onExpandToPage,
}: CustomerQuickModalProps) {
  const user = useCrmStore((s) => s.user);
  const customerMessages = useCrmStore((s) => s.customerMessages);
  const setChatDrawerOpen = useCrmStore((s) => s.setChatDrawerOpen);
  const toggleCustomerPin = useCrmStore((s) => s.toggleCustomerPin);

  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const dragStartYRef = useRef<number | null>(null);
  const dragOffsetRef = useRef(0);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || !customer) return;

    const releaseScrollLock = lockBodyScroll();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Only close this balloon when no inner modal/drawer/menu is open above it
      const openDialogs = document.querySelectorAll('[role="dialog"]');
      const openMenus = document.querySelectorAll('[role="menu"]');
      if (openDialogs.length > 1 || openMenus.length > 0) return;
      onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      releaseScrollLock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, customer, onClose]);

  useEffect(() => {
    if (!open) {
      dragStartYRef.current = null;
      dragOffsetRef.current = 0;
      setDragOffset(0);
      setIsDragging(false);
      setEmailModalOpen(false);
    }
  }, [open]);

  if (!open || !customer) return null;

  const stageDef = getStageDef(customer.stage);
  const writable = user?.role !== 'VIEWER';
  const unreadChat = getUnreadCustomerChatCount(customerMessages, customer.id, user?.id);
  const hasPhone = Boolean(customer.phone && customer.phone.trim().length > 0);
  const whatsAppUrl = hasPhone ? buildWhatsAppUrl(customer.phone) : '';
  const sanitizedTel = hasPhone
    ? customer.phone.replace(/[^\d+*#]/g, '') || customer.phone.trim()
    : '';

  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    dragStartYRef.current = e.touches[0].clientY;
    dragOffsetRef.current = 0;
    setIsDragging(true);
  };

  const handleTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - dragStartYRef.current;
    const nextOffset = dy > 0 ? Math.min(360, Math.round(dy)) : 0;
    dragOffsetRef.current = nextOffset;
    setDragOffset(nextOffset);
  };

  const handleTouchEnd = () => {
    if (dragStartYRef.current === null) return;
    const shouldClose = dragOffsetRef.current >= SWIPE_CLOSE_THRESHOLD;
    dragStartYRef.current = null;
    dragOffsetRef.current = 0;
    setIsDragging(false);
    setDragOffset(0);
    if (shouldClose) {
      triggerHaptic('light');
      onClose();
    }
  };

  const handleOverlayWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    const scroller = bodyScrollRef.current;
    if (!scroller) return;
    if (e.target instanceof Node && scroller.contains(e.target)) return;
    scroller.scrollBy({ top: e.deltaY, left: e.deltaX });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-quick-modal-title"
        onClick={onClose}
        onWheel={handleOverlayWheel}
      >
      <div
        data-testid="customer-quick-sheet"
        style={
          dragOffset > 0
            ? { transform: `translateY(${dragOffset}px)` }
            : undefined
        }
        className={`flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border border-zinc-200 bg-zinc-50 shadow-2xl dark:border-zinc-800 dark:bg-[#0D0E10] sm:max-h-[90dvh] sm:rounded-3xl ${
          isDragging ? '' : 'transition-transform duration-200 ease-out'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Swipe-to-Dismiss Grab Handle + Header */}
        <div
          data-testid="customer-quick-drag-area"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          className="shrink-0 touch-none border-b border-zinc-200 bg-white sm:touch-auto dark:border-zinc-800 dark:bg-[#16171A]"
        >
          <div className="flex justify-center pt-2 pb-1 sm:hidden" aria-hidden="true">
            <span className="h-1.5 w-11 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>

          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 sm:px-5 sm:py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2
                    id="customer-quick-modal-title"
                    className="truncate text-sm font-extrabold text-zinc-900 dark:text-white sm:text-base"
                  >
                    {customer.companyName}
                  </h2>
                  <span
                    className={`hidden shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-semibold sm:inline-flex ${stageDef.badgeClass}`}
                  >
                    {stageDef.shortLabel}
                  </span>
                </div>
                <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                  {[customer.contactName, customer.city, customer.country].filter(Boolean).join(' · ') ||
                    'Hızlı müşteri önizlemesi'}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {writable && (
                <button
                  type="button"
                  aria-pressed={Boolean(customer.pinned)}
                  aria-label={
                    customer.pinned
                      ? `${customer.companyName} sabitlemesini kaldır`
                      : `${customer.companyName} müşterisini başa tuttur`
                  }
                  title={customer.pinned ? 'Sabitlemeyi kaldır' : 'Başa Tuttur (Küçük Kare)'}
                  onClick={() => void toggleCustomerPin(customer.id)}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                    customer.pinned
                      ? 'border-[#F39211] bg-amber-100 text-[#9A5200] dark:bg-amber-950/70 dark:text-[#F39211]'
                      : 'border-zinc-200 bg-white text-zinc-600 hover:border-[#F39211] hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  <Pin className={`h-4 w-4 ${customer.pinned ? 'fill-current' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={onExpandToPage}
                title="Tam Sayfa Aç"
                aria-label="Müşteriyi tam sayfa aç"
                className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 sm:w-auto sm:px-3"
              >
                <Maximize2 className="h-4 w-4 stroke-[2.25] sm:h-3.5 sm:w-3.5" />
                <span className="hidden sm:inline">Tam Sayfa Aç</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Müşteri önizlemesini kapat"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Full Customer Access Inside Balloon */}
        <div
          ref={bodyScrollRef}
          data-testid="customer-quick-scroller"
          className="kcrm-thin-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-3.5 sm:p-5"
        >
          <CustomerDetailView customer={customer} mode="modal" />
        </div>

        {/* Mobile Thumb-Friendly Quick Action Bar */}
        <div
          role="toolbar"
          aria-label="Hızlı müşteri aksiyonları"
          className="flex shrink-0 items-center gap-1.5 border-t border-zinc-200 bg-white/95 px-2.5 pt-2 pb-safe backdrop-blur dark:border-zinc-800 dark:bg-[#16171A]/95 sm:hidden"
        >
          {hasPhone && (
            <>
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Müşteriye WhatsApp ile yaz"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-2.5 text-xs font-bold text-white shadow-xs transition active:scale-95 hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>WhatsApp</span>
              </a>
              <a
                href={`tel:${sanitizedTel}`}
                aria-label="Müşteriyi telefonla ara"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-bold text-zinc-800 transition active:scale-95 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <Phone className="h-4 w-4 shrink-0" />
                <span>Ara</span>
              </a>
            </>
          )}
          {writable && (
            <button
              type="button"
              onClick={() => setEmailModalOpen(true)}
              aria-label="Müşteriye e-posta gönder"
              className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-bold text-zinc-800 transition active:scale-95 hover:border-[#F39211] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <Mail className="h-4 w-4 shrink-0 text-[#F39211]" />
              <span>Mail</span>
            </button>
          )}
          {(hasPhone || writable) && (
            <span
              aria-hidden="true"
              className="mx-0.5 h-6 w-px shrink-0 bg-zinc-200 dark:bg-zinc-700"
            />
          )}
          <button
            type="button"
            onClick={() => setChatDrawerOpen(true)}
            aria-label={`Ekip Sohbet (${unreadChat} okunmamış)`}
            title="Ekip Sohbeti"
            className="relative inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-zinc-300 bg-zinc-100/90 px-2.5 text-xs font-bold text-zinc-900 transition active:scale-95 hover:bg-zinc-200/80 dark:border-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-100 dark:hover:bg-zinc-700"
          >
            <MessageSquare className="h-4 w-4 shrink-0 text-zinc-700 dark:text-zinc-200" aria-hidden="true" />
            <span>Ekip</span>
            {unreadChat > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F39211] px-1 text-[10px] font-extrabold text-[#1D1D1D]">
                {unreadChat > 9 ? '9+' : unreadChat}
              </span>
            )}
          </button>
        </div>
      </div>
      </div>

      <CustomerEmailModal
        open={emailModalOpen}
        customer={customer}
        onClose={() => setEmailModalOpen(false)}
      />
    </>
  );
}
