import { useMemo, useState, type FormEvent } from 'react';
import {
  BellRing,
  CheckCircle2,
  Circle,
  Clock,
  Container,
  CreditCard,
  Plus,
  Save,
  Trash2,
  Truck,
  UserCheck,
} from 'lucide-react';
import { LOGISTICS_OWNER_META } from '@/domain/constants';
import { calculatePaymentSummary, calculatePricingSummary, formatMoney } from '@/domain/pricing';
import { canWrite } from '@/domain/permissions';
import { useCrmStore } from '@/store/useCrmStore';
import type {
  Customer,
  IncotermsCode,
  LogisticsResponsibility,
  PaymentMilestone,
} from '@/types/crm';

interface LogisticsPanelProps {
  customer: Customer;
}

export function LogisticsPanel({ customer }: LogisticsPanelProps) {
  const user = useCrmStore((s) => s.user);
  const allLogistics = useCrmStore((s) => s.logisticsPayments);
  const allPricing = useCrmStore((s) => s.pricingItems);
  const saveLogisticsPayment = useCrmStore((s) => s.saveLogisticsPayment);
  const writable = canWrite(user);

  const existing = allLogistics.find((l) => l.customerId === customer.id);
  const sellTotal = calculatePricingSummary(
    allPricing.filter((p) => p.customerId === customer.id),
    false,
  ).totalSellEur;

  const [logisticsOwner, setLogisticsOwner] = useState<LogisticsResponsibility>(
    existing?.logisticsOwner ?? 'customer',
  );
  const [incoterms, setIncoterms] = useState<IncotermsCode>(existing?.incoterms ?? 'EXW');
  const [container40hcCount, setContainer40hcCount] = useState(
    String(existing?.container40hcCount ?? 1),
  );
  const [truckCount, setTruckCount] = useState(String(existing?.truckCount ?? 0));
  const [destinationPort, setDestinationPort] = useState(
    existing?.destinationPort ?? customer.city ?? '',
  );
  const [leadTimeDays, setLeadTimeDays] = useState(String(existing?.leadTimeDays ?? 21));
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [milestones, setMilestones] = useState<PaymentMilestone[]>(
    existing?.milestones ?? [
      {
        id: 'ms_1',
        label: 'Sözleşme / Kapora',
        percentage: 50,
        amountEur: Math.round(sellTotal * 0.5),
        dueDate: '',
        paid: false,
        paidAt: '',
      },
      {
        id: 'ms_2',
        label: 'Sevkiyat / Yükleme Öncesi',
        percentage: 40,
        amountEur: Math.round(sellTotal * 0.4),
        dueDate: '',
        paid: false,
        paidAt: '',
      },
      {
        id: 'ms_3',
        label: 'Teslimat / Montaj Sonrası',
        percentage: 10,
        amountEur: Math.round(sellTotal * 0.1),
        dueDate: '',
        paid: false,
        paidAt: '',
      },
    ],
  );

  const paymentSummary = calculatePaymentSummary(
    {
      id: existing?.id ?? '',
      customerId: customer.id,
      logisticsOwner,
      incoterms,
      container40hcCount: Number(container40hcCount) || 0,
      truckCount: Number(truckCount) || 0,
      destinationPort,
      leadTimeDays: Number(leadTimeDays) || 21,
      notes,
      milestones,
      updatedAt: '',
    },
    sellTotal,
  );

  const handleSelectLogisticsOwner = (nextOwner: LogisticsResponsibility) => {
    setLogisticsOwner(nextOwner);
    setIncoterms(LOGISTICS_OWNER_META[nextOwner].defaultIncoterms);
  };

  const handleToggleMilestonePaid = (id: string) => {
    setMilestones((prev) =>
      prev.map((m) =>
        m.id === id
          ? { ...m, paid: !m.paid, paidAt: !m.paid ? new Date().toISOString().slice(0, 10) : '' }
          : m,
      ),
    );
  };

  const handleUpdateMilestone = (id: string, patch: Partial<PaymentMilestone>) => {
    setMilestones((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleAddMilestone = () => {
    setMilestones((prev) => [
      ...prev,
      {
        id: `ms_${Date.now()}`,
        label: 'Ek Ödeme Dilimi',
        percentage: 0,
        amountEur: 0,
        dueDate: '',
        paid: false,
        paidAt: '',
      },
    ]);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    await saveLogisticsPayment({
      id: existing?.id,
      customerId: customer.id,
      logisticsOwner,
      incoterms,
      container40hcCount: Math.max(0, Number(container40hcCount) || 0),
      truckCount: Math.max(0, Number(truckCount) || 0),
      destinationPort: destinationPort.trim(),
      leadTimeDays: Math.max(1, Number(leadTimeDays) || 21),
      notes: notes.trim(),
      milestones,
    });
  };

  const ownerMeta = LOGISTICS_OWNER_META[logisticsOwner];

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Container className="h-4 w-4 text-[#F39211]" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              İhracat Lojistik &amp; Konteyner / TIR Planı
            </h3>
          </div>
          <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${ownerMeta.badgeClass}`}>
            <Truck className="h-3.5 w-3.5" />
            {ownerMeta.label}
          </span>
        </div>

        {/* Logistics Ownership Selector */}
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950 space-y-2">
          <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
            Lojistik Kime Ait?
          </p>
          <div
            role="radiogroup"
            aria-label="Lojistik sorumluluğu"
            className="grid gap-2 sm:grid-cols-3"
          >
            {(['customer', 'kadnar', 'shared'] as LogisticsResponsibility[]).map((key) => {
              const meta = LOGISTICS_OWNER_META[key];
              const active = logisticsOwner === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={!writable}
                  onClick={() => handleSelectLogisticsOwner(key)}
                  className={`rounded-xl border px-3 py-2 text-start text-xs transition ${
                    active
                      ? 'border-[#F39211] bg-[#1D1D1D] text-white shadow-xs'
                      : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200'
                  }`}
                >
                  <span className={`block font-bold ${active ? 'text-[#F39211]' : ''}`}>
                    {meta.label}
                  </span>
                  <span className={`mt-0.5 block text-[11px] ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                    Varsayılan: {meta.defaultIncoterms}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{ownerMeta.description}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="log-inco" className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Incoterms
            </label>
            <select
              id="log-inco"
              disabled={!writable}
              value={incoterms}
              onChange={(e) => setIncoterms(e.target.value as IncotermsCode)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-950"
            >
              {(['EXW', 'FOB', 'CIF', 'DAP', 'DDP'] as IncotermsCode[]).map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="log-40hc" className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              40ft HC Konteyner
            </label>
            <input
              id="log-40hc"
              type="number"
              min={0}
              disabled={!writable}
              value={container40hcCount}
              onChange={(e) => setContainer40hcCount(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label htmlFor="log-tir" className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              13.6 m TIR Adedi
            </label>
            <input
              id="log-tir"
              type="number"
              min={0}
              disabled={!writable}
              value={truckCount}
              onChange={(e) => setTruckCount(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label htmlFor="log-port" className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Hedef Liman / Şehir
            </label>
            <input
              id="log-port"
              type="text"
              disabled={!writable}
              value={destinationPort}
              onChange={(e) => setDestinationPort(e.target.value)}
              placeholder="Hamburg / Varna"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
          <div>
            <label htmlFor="log-days" className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              Üretim Süresi (Gün)
            </label>
            <input
              id="log-days"
              type="number"
              min={1}
              disabled={!writable}
              value={leadTimeDays}
              onChange={(e) => setLeadTimeDays(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
        </div>
        <textarea
          rows={2}
          disabled={!writable}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Gümrük, yükleme listesi, vinç veya şantiye notları..."
          className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>

      {/* Payment Milestones */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              Tahsilat &amp; Ödeme Dilimleri
            </h3>
          </div>
          {writable && (
            <button
              type="button"
              onClick={handleAddMilestone}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-semibold hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" /> Dilim Ekle
            </button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <span className="text-emerald-700 dark:text-emerald-400">
              Tahsil Edilen: {formatMoney(paymentSummary.totalPaidEur, 'EUR')} (%{paymentSummary.paidPercent})
            </span>
            <span className="text-zinc-700 dark:text-zinc-300">
              Kalan Bakiye: {formatMoney(paymentSummary.remainingEur, 'EUR')}
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${paymentSummary.paidPercent}%` }}
            />
          </div>
        </div>

        <div className="space-y-2">
          {milestones.map((m) => (
            <div
              key={m.id}
              className="grid grid-cols-12 items-center gap-2 rounded-xl border border-zinc-200 p-2.5 text-xs dark:border-zinc-800"
            >
              <button
                type="button"
                disabled={!writable}
                onClick={() => handleToggleMilestonePaid(m.id)}
                aria-label={`${m.label} tahsil edildi işareti`}
                className="col-span-1 flex justify-center text-emerald-600"
              >
                {m.paid ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5 text-zinc-400" />}
              </button>
              <input
                type="text"
                disabled={!writable}
                value={m.label}
                onChange={(e) => handleUpdateMilestone(m.id, { label: e.target.value })}
                className="col-span-4 rounded-lg border border-zinc-200 bg-transparent px-2 py-1 font-semibold dark:border-zinc-700"
              />
              <input
                type="number"
                disabled={!writable}
                value={m.percentage}
                onChange={(e) => handleUpdateMilestone(m.id, { percentage: Number(e.target.value) || 0 })}
                aria-label="Yüzde"
                className="col-span-2 rounded-lg border border-zinc-200 bg-transparent px-2 py-1 text-end dark:border-zinc-700"
              />
              <input
                type="number"
                disabled={!writable}
                value={m.amountEur}
                onChange={(e) => handleUpdateMilestone(m.id, { amountEur: Number(e.target.value) || 0 })}
                aria-label="Tutar EUR"
                className="col-span-3 rounded-lg border border-zinc-200 bg-transparent px-2 py-1 text-end font-bold dark:border-zinc-700"
              />
              <div className="col-span-2 flex items-center justify-end gap-1">
                <input
                  type="date"
                  disabled={!writable}
                  value={m.dueDate}
                  onChange={(e) => handleUpdateMilestone(m.id, { dueDate: e.target.value })}
                  aria-label="Vade tarihi"
                  className="w-full rounded-lg border border-zinc-200 bg-transparent px-1 py-1 text-[11px] dark:border-zinc-700"
                />
                {writable && (
                  <button
                    type="button"
                    onClick={() => setMilestones((prev) => prev.filter((x) => x.id !== m.id))}
                    aria-label="Ödeme dilimini sil"
                    className="text-zinc-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {writable && (
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs"
            >
              <Save className="h-4 w-4" />
              Lojistik ve Ödeme Planını Kaydet
            </button>
          </div>
        )}
      </div>
    </form>
  );
}

interface CustomerTasksPanelProps {
  customer: Customer;
}

export function CustomerTasksPanel({ customer }: CustomerTasksPanelProps) {
  const user = useCrmStore((s) => s.user);
  const users = useCrmStore((s) => s.users);
  const allTasks = useCrmStore((s) => s.tasks);
  const saveTask = useCrmStore((s) => s.saveTask);
  const toggleTask = useCrmStore((s) => s.toggleTask);
  const deleteTask = useCrmStore((s) => s.deleteTask);
  const writable = canWrite(user);

  const tasks = useMemo(
    () =>
      allTasks
        .filter((t) => t.customerId === customer.id)
        .sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueAt.localeCompare(b.dueAt)),
    [allTasks, customer.id],
  );

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [assignedTo, setAssignedTo] = useState(user?.id ?? '');

  const activeUsers = useMemo(() => users.filter((u) => u.active), [users]);
  const assigningToTeammate = Boolean(assignedTo && user && assignedTo !== user.id);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const targetUserId = assignedTo || user?.id || '';
    await saveTask({
      customerId: customer.id,
      title: title.trim(),
      notes: notes.trim(),
      dueAt,
      assignedTo: targetUserId,
      notifyUsers: [targetUserId],
    });
    setTitle('');
    setNotes('');
    setDueAt('');
  };

  return (
    <div className="space-y-4">
      {writable && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Görevler</h2>
              <p className="text-[11px] text-zinc-500">
                Kendinize veya bir ekip arkadaşınıza bu müşteri için görev atayın.
              </p>
            </div>
            {assigningToTeammate && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-950 dark:bg-amber-950 dark:text-amber-200">
                <BellRing className="h-3.5 w-3.5" />
                Atanan kişiye bildirim gider
              </span>
            )}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-12">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn. Müşteriyi revize fiyat için ara..."
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white sm:col-span-5"
            />
            <input
              type="datetime-local"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              aria-label="Görev hatırlatma tarih ve saati"
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white sm:col-span-3"
            />
            <select
              aria-label="Görevi kime atayacaksınız"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-950 sm:col-span-4"
            >
              {activeUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} {u.id === user?.id ? '(Ben)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Kısa görev notu (opsiyonel)..."
              className="min-w-44 flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
            <button
              type="submit"
              className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Plus className="h-4 w-4" />
              {assigningToTeammate ? 'Görev Ver ve Bildir' : 'Görevi Ekle'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 py-10 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/50">
            Bu müşteri için planlanmış görev yok.
          </div>
        ) : (
          tasks.map((task) => {
            const owner = users.find((u) => u.id === task.assignedTo);
            const creator = users.find((u) => u.id === task.createdBy);
            const canDelete =
              writable &&
              (user?.role === 'SUPER_ADMIN' ||
                user?.role === 'ADMIN' ||
                task.createdBy === user?.id ||
                task.assignedTo === user?.id);
            return (
              <div
                key={task.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-3.5 transition dark:bg-zinc-900 ${
                  task.completed
                    ? 'border-zinc-200 opacity-60 dark:border-zinc-800'
                    : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <button
                    type="button"
                    disabled={!writable}
                    onClick={() => void toggleTask(task.id, !task.completed)}
                    aria-label={task.completed ? 'Görevi tekrar aç' : 'Görevi tamamlandı işaretle'}
                    className="mt-0.5 shrink-0 text-[#F39211]"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <Circle className="h-5 w-5 text-zinc-400 hover:text-[#F39211]" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold ${
                        task.completed ? 'line-through text-zinc-500' : 'text-zinc-900 dark:text-white'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.notes && (
                      <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">{task.notes}</p>
                    )}
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                      {task.dueAt && (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-800 dark:text-amber-300">
                          <Clock className="h-3 w-3" />
                          {task.dueAt.replace('T', ' ')}
                        </span>
                      )}
                      {owner && (
                        <span className="inline-flex items-center gap-1 font-semibold text-zinc-700 dark:text-zinc-300">
                          <UserCheck className="h-3 w-3 text-[#F39211]" />
                          Sorumlu: {owner.fullName}
                        </span>
                      )}
                      {creator && creator.id !== task.assignedTo && (
                        <span>· Atayan: {creator.fullName}</span>
                      )}
                    </div>
                  </div>
                </div>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => void deleteTask(task.id)}
                    aria-label="Görevi sil"
                    className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/60"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
