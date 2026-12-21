import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Eye,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { CALENDAR_TYPE_META } from '@/domain/constants';
import { canWrite } from '@/domain/permissions';
import { Modal } from '@/components/ui/Modal/Modal';
import { TasksView } from '@/features/tasks/TasksView';
import { useCrmStore } from '@/store/useCrmStore';
import type { CalendarEventType } from '@/types/crm';

const WEEKDAYS_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

interface CalendarViewProps {
  initialSection?: 'calendar' | 'tasks';
}

export function CalendarView({ initialSection = 'calendar' }: CalendarViewProps) {
  const user = useCrmStore((s) => s.user);
  const users = useCrmStore((s) => s.users);
  const customers = useCrmStore((s) => s.customers);
  const events = useCrmStore((s) => s.calendarEvents);
  const saveCalendarEvent = useCrmStore((s) => s.saveCalendarEvent);
  const deleteCalendarEvent = useCrmStore((s) => s.deleteCalendarEvent);
  const openCustomer = useCrmStore((s) => s.openCustomer);
  const setActiveTab = useCrmStore((s) => s.setActiveTab);
  const openTasksCount = useCrmStore((s) => s.tasks.filter((t) => !t.completed).length);

  const [section, setSection] = useState<'calendar' | 'tasks'>(initialSection);
  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const writable = canWrite(user);
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0..11
  const [selectedDate, setSelectedDate] = useState(now.toISOString().slice(0, 10));
  const [modalOpen, setModalOpen] = useState(false);

  // Event form state
  const [title, setTitle] = useState('');
  const [type, setType] = useState<CalendarEventType>('shipment');
  const [customerId, setCustomerId] = useState('');
  const [startAt, setStartAt] = useState(`${now.toISOString().slice(0, 10)}T10:00`);
  const [description, setDescription] = useState('');
  const [visibilityMode, setVisibilityMode] = useState<'ALL' | 'CUSTOM' | 'ONLY_ME'>('ALL');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [notifyEmail, setNotifyEmail] = useState(true);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('tr-TR', {
    month: 'long',
    year: 'numeric',
  });

  const calendarDays = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ iso: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startOffset; i++) cells.push({ iso: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(viewMonth + 1).padStart(2, '0');
      const day = String(d).padStart(2, '0');
      cells.push({ iso: `${viewYear}-${m}-${day}`, dayNum: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, typeof events>();
    for (const ev of events) {
      const day = ev.startAt.slice(0, 10);
      const list = map.get(day) ?? [];
      list.push(ev);
      map.set(day, list);
    }
    return map;
  }, [events]);

  const selectedDayEvents = (eventsByDay.get(selectedDate) ?? []).sort((a, b) =>
    a.startAt.localeCompare(b.startAt),
  );

  const upcomingEvents = [...events]
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .slice(0, 12);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const toggleUserTarget = (uid: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid],
    );
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startAt) return;

    let visibleTo: string[] = ['ALL'];
    if (visibilityMode === 'ONLY_ME' && user) {
      visibleTo = [user.id];
    } else if (visibilityMode === 'CUSTOM') {
      const merged = new Set(selectedUserIds);
      if (user) merged.add(user.id);
      visibleTo = [...merged];
    }

    await saveCalendarEvent({
      title: title.trim(),
      type,
      customerId,
      startAt,
      endAt: '',
      description: description.trim(),
      visibleTo,
      notifyEmail,
    });

    setTitle('');
    setDescription('');
    setCustomerId('');
    setVisibilityMode('ALL');
    setSelectedUserIds([]);
    setModalOpen(false);
  };

  const formatAudience = (visibleTo: string[]) => {
    if (visibleTo.includes('ALL')) return 'Tüm Ekip';
    const names = visibleTo
      .map((id) => users.find((u) => u.id === id)?.fullName.split(' ')[0])
      .filter(Boolean);
    return names.length > 0 ? names.join(', ') : 'Özel';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">
            Takvim &amp; Görevler
          </h1>
          <p className="text-xs text-zinc-500">
            Sevkiyatlar, toplantılar ve ekip görevlerini tek ekrandan yönetin.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Takvim ve Görevler görünüm seçici"
            className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === 'calendar'}
              onClick={() => {
                setSection('calendar');
                setActiveTab('calendar');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                section === 'calendar'
                  ? 'bg-[#1D1D1D] text-[#F39211]'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Takvim
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'tasks'}
              onClick={() => {
                setSection('tasks');
                setActiveTab('tasks');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                section === 'tasks'
                  ? 'bg-[#1D1D1D] text-[#F39211]'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              Görevler ({openTasksCount})
            </button>
          </div>
          {writable && section === 'calendar' && (
            <button
              type="button"
              onClick={() => {
                setStartAt(`${selectedDate}T10:00`);
                setModalOpen(true);
              }}
              className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Etkinlik / Bildirim Kur
            </button>
          )}
        </div>
      </div>

      {section === 'tasks' ? (
        <TasksView embedded />
      ) : (
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Monthly Calendar Grid */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Önceki ay"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="text-sm font-extrabold capitalize text-zinc-900 dark:text-white">
              {monthLabel}
            </h2>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Sonraki ay"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-zinc-500 mb-1.5">
            {WEEKDAYS_TR.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, idx) => {
              if (!cell.iso) return <div key={idx} className="h-12 sm:h-14" />;
              const dayEvents = eventsByDay.get(cell.iso) ?? [];
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === now.toISOString().slice(0, 10);

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso!)}
                  className={`flex h-12 sm:h-14 flex-col items-center justify-between rounded-xl border p-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? 'border-[#F39211] bg-[#1D1D1D] text-white'
                      : isToday
                        ? 'border-amber-400 bg-amber-50 text-zinc-900 dark:bg-amber-950/30 dark:text-white'
                        : 'border-zinc-100 bg-zinc-50/70 text-zinc-800 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200'
                  }`}
                >
                  <span>{cell.dayNum}</span>
                  <div className="flex flex-wrap justify-center gap-0.5">
                    {dayEvents.slice(0, 4).map((ev) => (
                      <span
                        key={ev.id}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: CALENDAR_TYPE_META[ev.type].dotColor }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day + Upcoming Agenda */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                Seçili Gün: {selectedDate}
              </h2>
              <span className="text-xs text-zinc-500">{selectedDayEvents.length} kayıt</span>
            </div>

            {selectedDayEvents.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">
                Bu tarihte planlı etkinlik yok.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayEvents.map((ev) => {
                  const meta = CALENDAR_TYPE_META[ev.type];
                  const customer = customers.find((c) => c.id === ev.customerId);
                  return (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                          <h3 className="mt-1 text-sm font-bold text-zinc-900 dark:text-white">
                            {ev.title}
                          </h3>
                        </div>
                        {writable &&
                          (user?.role === 'SUPER_ADMIN' ||
                            user?.role === 'ADMIN' ||
                            ev.createdBy === user?.id) && (
                          <button
                            type="button"
                            onClick={() => void deleteCalendarEvent(ev.id)}
                            aria-label="Etkinliği sil"
                            className="rounded p-1 text-zinc-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        Saat: {ev.startAt.slice(11, 16) || 'Tüm gün'}
                      </p>
                      {ev.description && (
                        <p className="text-xs text-zinc-700 dark:text-zinc-300">{ev.description}</p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                        <span className="inline-flex items-center gap-1 font-semibold text-zinc-600 dark:text-zinc-400">
                          <Eye className="h-3.5 w-3.5 text-[#F39211]" />
                          Görünür: {formatAudience(ev.visibleTo)}
                        </span>
                        {customer && (
                          <button
                            type="button"
                            onClick={() => openCustomer(customer.id)}
                            className="kcrm-orange-text font-semibold hover:underline"
                          >
                            {customer.companyName}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-2.5">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Tüm Planlananlar</h3>
            {upcomingEvents.length === 0 ? (
              <p className="py-4 text-center text-xs text-zinc-500">Takvim henüz boş.</p>
            ) : (
              upcomingEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedDate(ev.startAt.slice(0, 10))}
                  className="flex w-full items-center justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-start text-xs hover:bg-zinc-100 dark:bg-zinc-950 dark:hover:bg-zinc-800"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-zinc-900 dark:text-white">{ev.title}</p>
                    <p className="text-[11px] text-zinc-500">
                      {ev.startAt.replace('T', ' ')} · {formatAudience(ev.visibleTo)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${CALENDAR_TYPE_META[ev.type].badgeClass}`}
                  >
                    {CALENDAR_TYPE_META[ev.type].label}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
      )}

      {/* Create Targeted Calendar Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Yeni Takvim Etkinliği & Hedefli Bildirim"
        subtitle="Bu bildirimi kimlerin göreceğini aşağıdan belirleyin."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="cal-title" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Başlık *
            </label>
            <input
              id="cal-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn. Almanya 2x40ft HC Sevkiyat Yüklemesi"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cal-type" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Kategori
              </label>
              <select
                id="cal-type"
                value={type}
                onChange={(e) => setType(e.target.value as CalendarEventType)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              >
                {Object.entries(CALENDAR_TYPE_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cal-start" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Tarih &amp; Saat *
              </label>
              <input
                id="cal-start"
                type="datetime-local"
                required
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cal-cus" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              İlgili Müşteri (Opsiyonel)
            </label>
            <select
              id="cal-cus"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            >
              <option value="">Genel Ekip Etkinliği</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName} ({c.country})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cal-desc" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Not / Detay
            </label>
            <textarea
              id="cal-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Yükleme saati, toplantı gündemi veya şantiye notu..."
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
          </div>

          {/* Audience / Who Can See This Notification */}
          <div className="rounded-xl border border-amber-300/70 bg-amber-50/50 p-3.5 dark:border-amber-800/60 dark:bg-amber-950/20 space-y-2.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-white">
              <Users className="h-4 w-4 text-[#F39211]" />
              Bu Bildirimi Kimler Görsün?
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'ALL', label: 'Tüm Ekip' },
                  { id: 'CUSTOM', label: 'Seçili Kişiler' },
                  { id: 'ONLY_ME', label: 'Sadece Ben' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVisibilityMode(opt.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    visibilityMode === opt.id
                      ? 'bg-[#1D1D1D] text-[#F39211]'
                      : 'border border-zinc-300 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {visibilityMode === 'CUSTOM' && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {users.map((u) => (
                  <label
                    key={u.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <input
                      type="checkbox"
                      checked={selectedUserIds.includes(u.id) || u.id === user?.id}
                      disabled={u.id === user?.id}
                      onChange={() => toggleUserTarget(u.id)}
                      className="accent-[#F39211]"
                    />
                    <span className="truncate font-medium">{u.fullName}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={notifyEmail}
              onChange={(e) => setNotifyEmail(e.target.checked)}
              className="accent-[#F39211]"
            />
            Seçilen kişilere zamanı gelince Gmail / Telefon Push hatırlatması gönder
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold dark:border-zinc-700"
            >
              Vazgeç
            </button>
            <button type="submit" className="kcrm-orange-btn rounded-xl px-5 py-2 text-xs">
              Kaydet ve Bildir
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
