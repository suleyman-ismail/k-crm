import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Flag,
  Milestone,
  Pin,
  PinOff,
  Plus,
  Trash2,
} from 'lucide-react';
import { CARD_COLORS } from '@/domain/constants';
import { canWrite } from '@/domain/permissions';
import { ColorPicker } from '@/components/ui/ColorPicker/ColorPicker';
import { Modal } from '@/components/ui/Modal/Modal';
import { useCrmStore } from '@/store/useCrmStore';
import type {
  CardColor,
  DecisionStatus,
  JournalDecision,
  ManagementJournalEntry,
} from '@/types/crm';

export function JournalView() {
  const user = useCrmStore((s) => s.user);
  const users = useCrmStore((s) => s.users);
  const entries = useCrmStore((s) => s.managementJournal);
  const saveJournalEntry = useCrmStore((s) => s.saveJournalEntry);
  const deleteJournalEntry = useCrmStore((s) => s.deleteJournalEntry);

  const writable = canWrite(user);
  const [viewMode, setViewMode] = useState<'records' | 'timeline'>('records');
  const [modalOpen, setModalOpen] = useState(false);

  // Form state
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [attendees, setAttendees] = useState<string[]>([]);
  const [decisions, setDecisions] = useState<JournalDecision[]>([]);
  const [draftDecision, setDraftDecision] = useState('');
  const [draftOwner, setDraftOwner] = useState(user?.id ?? '');
  const [draftDue, setDraftDue] = useState('');
  const [isMilestone, setIsMilestone] = useState(false);
  const [milestoneTag, setMilestoneTag] = useState('');
  const [pinned, setPinned] = useState(false);
  const [color, setColor] = useState<CardColor>('white');

  const sorted = useMemo(() => {
    return [...entries].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.date.localeCompare(a.date);
    });
  }, [entries]);

  const timelineEntries = useMemo(
    () =>
      [...entries]
        .filter((e) => e.isMilestone || e.decisions.length > 0)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [entries],
  );

  const resetForm = () => {
    setEditingId(undefined);
    setDate(new Date().toISOString().slice(0, 10));
    setTitle('');
    setSummary('');
    setAttendees(user ? [user.id] : []);
    setDecisions([]);
    setDraftDecision('');
    setDraftDue('');
    setIsMilestone(false);
    setMilestoneTag('');
    setPinned(false);
    setColor('white');
  };

  const openEdit = (entry: ManagementJournalEntry) => {
    setEditingId(entry.id);
    setDate(entry.date);
    setTitle(entry.title);
    setSummary(entry.summary);
    setAttendees(entry.attendees);
    setDecisions(entry.decisions);
    setIsMilestone(entry.isMilestone);
    setMilestoneTag(entry.milestoneTag);
    setPinned(entry.pinned);
    setColor(entry.color);
    setModalOpen(true);
  };

  const addDraftDecision = () => {
    if (!draftDecision.trim()) return;
    setDecisions((prev) => [
      ...prev,
      {
        id: `dec_${Date.now()}`,
        text: draftDecision.trim(),
        ownerId: draftOwner || user?.id || '',
        dueDate: draftDue,
        status: 'open',
      },
    ]);
    setDraftDecision('');
    setDraftDue('');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await saveJournalEntry({
      id: editingId,
      date,
      title: title.trim(),
      attendees,
      summary: summary.trim(),
      decisions,
      isMilestone,
      milestoneTag: milestoneTag.trim(),
      pinned,
      color,
    });
    resetForm();
    setModalOpen(false);
  };

  const cycleDecisionStatus = async (entry: ManagementJournalEntry, decId: string) => {
    if (!writable) return;
    const order: DecisionStatus[] = ['open', 'in_progress', 'done'];
    const nextDecisions = entry.decisions.map((d) => {
      if (d.id !== decId) return d;
      const next = order[(order.indexOf(d.status) + 1) % order.length];
      return { ...d, status: next };
    });
    await saveJournalEntry({ ...entry, decisions: nextDecisions });
  };

  const statusBadge = (status: DecisionStatus) => {
    if (status === 'done') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
          <CheckCircle2 className="h-3 w-3" /> Tamamlandı
        </span>
      );
    }
    if (status === 'in_progress') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          <Clock className="h-3 w-3" /> Devam Ediyor
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-zinc-200 px-2 py-0.5 text-[10px] font-bold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
        <Circle className="h-3 w-3" /> Açık
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">
            Yönetim Günlüğü
          </h1>
          <p className="text-xs text-zinc-500">
            Toplantı tutanakları, alınan kararlar ve şirket tutanak geçmişi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setViewMode('records')}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold ${
                viewMode === 'records'
                  ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Tutanaklar ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold ${
                viewMode === 'timeline'
                  ? 'bg-[#1D1D1D] text-white dark:bg-zinc-100 dark:text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Milestone className="h-3.5 w-3.5 shrink-0" />
              Tutanak Geçmişi
            </button>
          </div>

          {writable && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setModalOpen(true);
              }}
              className="kcrm-orange-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs"
            >
              <Plus className="h-4 w-4 shrink-0 stroke-[2.5]" />
              Yeni Karar / Tutanak
            </button>
          )}
        </div>
      </div>

      {viewMode === 'records' ? (
        sorted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-14 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
              Yönetim Günlüğünde henüz kayıt yok.
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Toplantılarda aldığınız kararları burada tutarak hem iş takibini hem şirket yolculuğunu kalıcı hale getirin.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {sorted.map((entry) => {
              const colorMeta = CARD_COLORS[entry.color] ?? CARD_COLORS.white;
              return (
                <article
                  key={entry.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 shadow-xs ${colorMeta.bgClass} ${colorMeta.borderClass}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-[#1D1D1D] px-2 py-0.5 text-[11px] font-bold text-[#F39211]">
                            {entry.date}
                          </span>
                          {entry.isMilestone && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-200 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
                              <Flag className="h-3 w-3" />
                              {entry.milestoneTag || 'Dönüm Noktası'}
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1.5 text-base font-extrabold text-zinc-900 dark:text-white">
                          {entry.title}
                        </h2>
                      </div>

                      {writable && (
                        <button
                          type="button"
                          onClick={() => void saveJournalEntry({ ...entry, pinned: !entry.pinned })}
                          aria-label={entry.pinned ? 'Başa tutturmayı kaldır' : 'Başa tuttur'}
                          className={`rounded-lg p-1.5 ${
                            entry.pinned
                              ? 'bg-[#F39211] text-[#1D1D1D]'
                              : 'text-zinc-500 hover:bg-black/5'
                          }`}
                        >
                          {entry.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                        </button>
                      )}
                    </div>

                    {entry.summary && (
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                        {entry.summary}
                      </p>
                    )}

                    {entry.decisions.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                          Alınan Kararlar (Durumu değiştirmek için tıklayın)
                        </p>
                        {entry.decisions.map((dec) => {
                          const owner = users.find((u) => u.id === dec.ownerId);
                          return (
                            <button
                              key={dec.id}
                              type="button"
                              onClick={() => void cycleDecisionStatus(entry, dec.id)}
                              className="flex w-full items-start justify-between gap-2 rounded-xl border border-black/10 bg-white/75 p-2.5 text-start text-xs transition hover:border-[#F39211] dark:border-white/10 dark:bg-zinc-950/70"
                            >
                              <div className="min-w-0">
                                <p
                                  className={`font-semibold ${
                                    dec.status === 'done'
                                      ? 'line-through text-zinc-500'
                                      : 'text-zinc-900 dark:text-white'
                                  }`}
                                >
                                  {dec.text}
                                </p>
                                <p className="mt-0.5 text-[11px] text-zinc-500">
                                  {owner ? owner.fullName : 'Ekip'}
                                  {dec.dueDate ? ` · Hedef: ${dec.dueDate}` : ''}
                                </p>
                              </div>
                              <div className="shrink-0">{statusBadge(dec.status)}</div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {writable && (
                    <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-2.5 dark:border-white/10">
                      <ColorPicker
                        size="sm"
                        value={entry.color}
                        onChange={(c) => void saveJournalEntry({ ...entry, color: c })}
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(entry)}
                          className="rounded-lg px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-black/5 dark:text-zinc-300"
                        >
                          Düzenle
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteJournalEntry(entry.id)}
                          aria-label="Günlük kaydını sil"
                          className="rounded-lg p-1.5 text-zinc-500 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : (
        /* Tutanak Geçmişi Vertical Milestone Timeline */
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-base font-extrabold text-zinc-900 dark:text-white">
            Kadnar Group — Tutanak Geçmişi
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Kronolojik karar ve dönüm noktası arşivi (eskiden yeniye).
          </p>

          {timelineEntries.length === 0 ? (
            <p className="py-10 text-center text-xs text-zinc-500">
              Henüz dönüm noktası veya karar eklenmedi. Tutanak eklerken &quot;Dönüm Noktası olarak işaretle&quot; seçeneğini açabilirsiniz.
            </p>
          ) : (
            <ol className="relative mt-6 space-y-6 border-s-2 border-[#F39211] ps-6">
              {timelineEntries.map((item) => {
                const doneCount = item.decisions.filter((d) => d.status === 'done').length;
                return (
                  <li key={item.id} className="relative">
                    <span className="absolute -start-[33px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#F39211] ring-4 ring-white dark:ring-zinc-900" />
                    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="kcrm-orange-text text-xs font-extrabold">
                          {item.date}
                        </span>
                        {item.isMilestone && (
                          <span className="rounded-full bg-[#1D1D1D] px-2.5 py-0.5 text-[10px] font-bold text-[#F39211]">
                            {item.milestoneTag || 'Dönüm Noktası'}
                          </span>
                        )}
                        {item.decisions.length > 0 && (
                          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            {doneCount}/{item.decisions.length} karar tamamlandı
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-zinc-900 dark:text-white">
                        {item.title}
                      </h3>
                      {item.summary && (
                        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                          {item.summary}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}

      {/* Create / Edit Journal Entry Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Yönetim Günlüğü Kaydını Düzenle' : 'Yeni Toplantı Tutanağı / Karar'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="jrn-date" className="mb-1 block text-xs font-semibold">
                Tarih *
              </label>
              <input
                id="jrn-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="jrn-title" className="mb-1 block text-xs font-semibold">
                Toplantı / Karar Başlığı *
              </label>
              <input
                id="jrn-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn. 2026 Avrupa İhracat Fiyat ve Bayi Stratejisi"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="jrn-summary" className="mb-1 block text-xs font-semibold">
              Gündem &amp; Özet Notlar
            </label>
            <textarea
              id="jrn-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Toplantıda konuşulan ana konular ve mevcut durum..."
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
          </div>

          {/* Decisions Builder */}
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-950 space-y-2.5">
            <p className="text-xs font-bold text-zinc-900 dark:text-white">
              Alınan Kararlar &amp; Aksiyon Maddeleri
            </p>
            <div className="grid gap-2 sm:grid-cols-12">
              <input
                type="text"
                value={draftDecision}
                onChange={(e) => setDraftDecision(e.target.value)}
                placeholder="Karar maddesi yazın..."
                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900 sm:col-span-6"
              />
              <select
                aria-label="Karar sorumlusu"
                value={draftOwner}
                onChange={(e) => setDraftOwner(e.target.value)}
                className="rounded-lg border border-zinc-300 bg-white px-2 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900 sm:col-span-3"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={draftDue}
                onChange={(e) => setDraftDue(e.target.value)}
                aria-label="Karar hedef tarihi"
                className="rounded-lg border border-zinc-300 bg-white px-2 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900 sm:col-span-2"
              />
              <button
                type="button"
                onClick={addDraftDecision}
                aria-label="Karar maddesi ekle"
                className="kcrm-orange-btn flex items-center justify-center rounded-lg px-2 py-2 text-xs sm:col-span-1"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {decisions.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {decisions.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs dark:bg-zinc-900"
                  >
                    <span className="font-medium">{d.text}</span>
                    <button
                      type="button"
                      onClick={() => setDecisions((prev) => prev.filter((x) => x.id !== d.id))}
                      aria-label="Karar maddesini çıkar"
                      className="text-zinc-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={isMilestone}
                onChange={(e) => setIsMilestone(e.target.checked)}
                className="accent-[#F39211]"
              />
              Tutanak Geçmişi Dönüm Noktası olarak işaretle
            </label>
            {isMilestone && (
              <input
                type="text"
                value={milestoneTag}
                onChange={(e) => setMilestoneTag(e.target.value)}
                placeholder="Etiket (örn. Yeni Fabrika / Hedef 2026)"
                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-3 dark:border-zinc-800">
            <ColorPicker value={color} onChange={setColor} />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold dark:border-zinc-700"
              >
                Vazgeç
              </button>
              <button type="submit" className="kcrm-orange-btn rounded-xl px-5 py-2 text-xs">
                Kaydet
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
