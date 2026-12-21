import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { lockBodyScroll } from '@/domain/bodyScrollLock';
import { canWrite, getUnreadCustomerChatCount } from '@/domain/permissions';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer } from '@/types/crm';

interface CustomerChatWidgetProps {
  customer: Customer;
  inModal?: boolean;
}

export function CustomerChatWidget({ customer, inModal = false }: CustomerChatWidgetProps) {
  const user = useCrmStore((s) => s.user);
  const users = useCrmStore((s) => s.users);
  const messages = useCrmStore((s) => s.customerMessages);
  const open = useCrmStore((s) => s.chatDrawerOpen);
  const setOpen = useCrmStore((s) => s.setChatDrawerOpen);
  const sendCustomerMessage = useCrmStore((s) => s.sendCustomerMessage);
  const markCustomerMessagesRead = useCrmStore((s) => s.markCustomerMessagesRead);

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const customerMsgs = messages
    .filter((m) => m.customerId === customer.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const unread = getUnreadCustomerChatCount(messages, customer.id, user?.id);
  const writable = canWrite(user);

  useEffect(() => {
    if (!open) return;
    const releaseScrollLock = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      releaseScrollLock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, setOpen]);

  useEffect(() => {
    if (open) {
      if (unread > 0) void markCustomerMessagesRead(customer.id);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  }, [open, customerMsgs.length, unread, customer.id, markCustomerMessagesRead]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    const mentionedIds = users
      .filter((u) => text.toLowerCase().includes(`@${u.username.toLowerCase()}`))
      .map((u) => u.id);
    setSending(true);
    try {
      await sendCustomerMessage(customer.id, text.trim(), mentionedIds);
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Always-visible Bottom-Right Floating Chat Button inside Customer Profile */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${customer.companyName} ekip sohbetini aç (${unread} okunmamış)`}
        title="Ekip Sohbeti"
        className={`fixed flex h-12 w-12 items-center justify-center gap-2 rounded-full bg-[#1D1D1D] text-xs font-bold text-white shadow-xl ring-2 ring-[#F39211] transition hover:scale-105 active:scale-95 sm:h-auto sm:w-auto sm:px-4 sm:py-3 ${
          inModal
            ? 'end-3.5 bottom-20 z-[45] sm:bottom-6 sm:end-6'
            : 'end-3.5 bottom-22 z-30 lg:bottom-6 lg:end-6'
        }`}
      >
        <MessageSquare className="h-5 w-5 text-[#F39211]" />
        <span className="hidden sm:inline">Ekip Sohbeti</span>
        {unread > 0 && (
          <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F39211] px-1 text-[11px] font-extrabold text-[#1D1D1D] sm:static">
            {unread}
          </span>
        )}
      </button>

      {/* Slide-Over Team Chat Drawer for this Customer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`${customer.companyName} Ekip Sohbeti`}
          onClick={() => setOpen(false)}
        >
          <div
            className="flex h-dvh w-full max-w-md flex-col border-s border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 bg-[#1D1D1D] px-4 py-3.5 pt-safe text-white dark:border-zinc-800">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{customer.companyName}</p>
                <p className="text-[11px] text-[#F39211]">
                  Sadece ekip içi müşteri sohbeti · {customerMsgs.length} mesaj
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Sohbeti kapat"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-y-contain bg-zinc-50 p-4 dark:bg-[#0D0E10]">
              {customerMsgs.length === 0 ? (
                <div className="py-16 text-center text-xs text-zinc-500">
                  Bu müşteri için henüz ekip mesajı yok. Ekip arkadaşlarınızla fiyat, teknik detay veya sevkiyat konuşmalarını buradan yürütün.
                </div>
              ) : (
                customerMsgs.map((m) => {
                  const mine = m.authorId === user?.id;
                  const author = users.find((u) => u.id === m.authorId);
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <span className="mb-1 px-1 text-[10px] font-semibold text-zinc-500">
                        {mine ? 'Siz' : author?.fullName ?? 'Ekip'} ·{' '}
                        {new Date(m.createdAt).toLocaleTimeString('tr-TR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                          mine
                            ? 'rounded-tr-sm bg-[#F39211] font-medium text-[#1D1D1D]'
                            : 'rounded-tl-sm border border-zinc-200 bg-white text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {writable && (
              <div className="shrink-0 space-y-2 border-t border-zinc-200 bg-white p-3 pb-safe dark:border-zinc-800 dark:bg-zinc-950">
                {/* Quick @mention chips */}
                {users.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {users
                      .filter((u) => u.id !== user?.id && u.active)
                      .slice(0, 6)
                      .map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => setText((prev) => `${prev}${prev ? ' ' : ''}@${u.username} `)}
                          className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 hover:bg-amber-100 dark:bg-zinc-800 dark:text-zinc-300"
                        >
                          @{u.username}
                        </button>
                      ))}
                  </div>
                )}

                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Ekip arkadaşlarına mesaj yaz..."
                    aria-label="Ekip içi mesaj"
                    className="flex-1 rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#F39211] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={!text.trim() || sending}
                    aria-label="Mesaj gönder"
                    className="kcrm-orange-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
