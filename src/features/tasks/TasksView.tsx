import { useMemo, useState, type FormEvent } from 'react';
import {
  BellRing,
  Building2,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { canWrite } from '@/domain/permissions';
import { isDeletedCustomer } from '@/domain/stages';
import { useCrmStore } from '@/store/useCrmStore';

type TaskFilter = 'assigned_to_me' | 'assigned_by_me' | 'all';

interface TasksViewProps {
  embedded?: boolean;
}

export function TasksView({ embedded = false }: TasksViewProps) {
  const user = useCrmStore((s) => s.user);
  const users = useCrmStore((s) => s.users);
  const customers = useCrmStore((s) => s.customers);
  const tasks = useCrmStore((s) => s.tasks);
  const saveTask = useCrmStore((s) => s.saveTask);
  const toggleTask = useCrmStore((s) => s.toggleTask);
  const deleteTask = useCrmStore((s) => s.deleteTask);
  const openCustomer = useCrmStore((s) => s.openCustomer);
  const setActiveTab = useCrmStore((s) => s.setActiveTab);

  const writable = canWrite(user);
  const activeUsers = useMemo(() => users.filter((u) => u.active), [users]);

  const [filter, setFilter] = useState<TaskFilter>('assigned_to_me');
  const [showCompleted, setShowCompleted] = useState(false);

  // New task form state
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [assignedTo, setAssignedTo] = useState(() => {
    const firstTeammate = activeUsers.find((u) => u.id !== user?.id);
    return firstTeammate?.id ?? user?.id ?? '';
  });

  const assignedToMeCount = tasks.filter(
    (t) => !t.completed && t.assignedTo === user?.id,
  ).length;
  const assignedByMeCount = tasks.filter(
    (t) => !t.completed && t.createdBy === user?.id && t.assignedTo !== user?.id,
  ).length;
  const allOpenCount = tasks.filter((t) => !t.completed).length;

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        if (!showCompleted && t.completed) return false;
        if (filter === 'assigned_to_me') return t.assignedTo === user?.id;
        if (filter === 'assigned_by_me') return t.createdBy === user?.id && t.assignedTo !== user?.id;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
        if (a.dueAt && b.dueAt) return a.dueAt.localeCompare(b.dueAt);
        if (a.dueAt) return -1;
        if (b.dueAt) return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [tasks, filter, showCompleted, user?.id]);

  const assigningToTeammate = Boolean(assignedTo && user && assignedTo !== user.id);

  const handleCreateTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const targetUserId = assignedTo || user?.id || '';
    await saveTask({
      customerId,
      title: title.trim(),
      notes: notes.trim(),
      dueAt,
      assignedTo: targetUserId,
      notifyUsers: [targetUserId],
    });
    setTitle('');
    setNotes('');
    setDueAt('');
    setCustomerId('');
  };

  return (
    <div className="space-y-4">
      {!embedded && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">Görevler</h1>
            <p className="text-xs text-zinc-500">
              Kendinize veya ekip arkadaşlarınıza görev verin; atanan kişiye anlık ve telefon bildirimi gider.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900 lg:hidden">
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-zinc-600 dark:text-zinc-400"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Takvim
            </button>
            <button
              type="button"
              className="rounded-lg bg-[#1D1D1D] px-3 py-1.5 text-xs font-bold text-[#F39211]"
            >
              Görevler ({allOpenCount})
            </button>
          </div>
        </div>
      )}

      {/* Assign New Task to Team Member Form */}
      {writable && (
        <form
          onSubmit={handleCreateTask}
          className="kcrm-card rounded-2xl p-4 shadow-xs  space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Yeni Görev Oluştur / Ekip Üyesine Görev Ver
            </h2>
            {assigningToTeammate && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-950 dark:bg-amber-950 dark:text-amber-200">
                <BellRing className="h-3.5 w-3.5" />
                Seçilen ekip üyesine bildirim gider
              </span>
            )}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label htmlFor="tsk-title" className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Görev Başlığı *
              </label>
              <input
                id="tsk-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn. Almanya projesi revize teklifini gönder"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="tsk-assignee" className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Kime Atansın?
              </label>
              <select
                id="tsk-assignee"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-950"
              >
                {activeUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} {u.id === user?.id ? '(Ben)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="tsk-due" className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Tarih &amp; Saat (Opsiyonel)
              </label>
              <input
                id="tsk-due"
                type="datetime-local"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label htmlFor="tsk-cus" className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                İlgili Müşteri (Opsiyonel)
              </label>
              <select
                id="tsk-cus"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="">Genel Ekip Görevi</option>
                {customers.filter((c) => !isDeletedCustomer(c)).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} ({c.country})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-5">
              <label htmlFor="tsk-notes" className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Açıklama / Not
              </label>
              <input
                id="tsk-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ek bilgi veya öncelik notu..."
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>

            <div className="flex items-end sm:col-span-3">
              <button
                type="submit"
                className="kcrm-orange-btn flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs"
              >
                <Plus className="h-4 w-4" />
                {assigningToTeammate ? 'Görev Ver ve Bildir' : 'Görevi Kaydet'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="grid w-full grid-cols-3 rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900 sm:inline-flex sm:w-auto">
          {(
            [
              { id: 'assigned_to_me', label: `Bana (${assignedToMeCount})`, fullLabel: `Bana Atananlar (${assignedToMeCount})` },
              { id: 'assigned_by_me', label: `Verdiklerim (${assignedByMeCount})`, fullLabel: `Benim Verdiklerim (${assignedByMeCount})` },
              { id: 'all', label: `Tüm Ekip (${allOpenCount})`, fullLabel: `Tüm Ekip (${allOpenCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                filter === tab.id
                  ? 'bg-[#1D1D1D] text-[#F39211]'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <span className="sm:hidden">{tab.label}</span>
              <span className="hidden sm:inline">{tab.fullLabel}</span>
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="accent-[#F39211]"
          />
          Tamamlananları göster
        </label>
      </div>

      {/* Tasks List */}
      <div className="space-y-2">
        {filteredTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
              Bu görünümde bekleyen görev yok.
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Yukarıdaki formdan kendinize veya ekip arkadaşlarınıza yeni görev atayabilirsiniz.
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const owner = users.find((u) => u.id === task.assignedTo);
            const creator = users.find((u) => u.id === task.createdBy);
            const customer = task.customerId
              ? customers.find((c) => c.id === task.customerId)
              : undefined;
            const canDelete =
              writable &&
              (user?.role === 'SUPER_ADMIN' ||
                user?.role === 'ADMIN' ||
                task.createdBy === user?.id ||
                task.assignedTo === user?.id);

            return (
              <div
                key={task.id}
                className={`flex items-start justify-between gap-3 rounded-2xl border bg-white p-4 shadow-xs transition dark:bg-zinc-900 ${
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
                    className="mt-0.5 shrink-0"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <Circle className="h-5 w-5 text-zinc-400 hover:text-[#F39211]" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <p
                      className={`text-sm font-bold ${
                        task.completed ? 'line-through text-zinc-500' : 'text-zinc-900 dark:text-white'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.notes && (
                      <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">{task.notes}</p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                      {owner && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                          <UserCheck className="h-3 w-3 text-[#F39211]" />
                          Sorumlu: {owner.fullName}
                        </span>
                      )}
                      {creator && creator.id !== task.assignedTo && (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                          Atayan: {creator.fullName}
                        </span>
                      )}
                      {task.dueAt && (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-800 dark:text-amber-300">
                          <Clock className="h-3 w-3" />
                          {task.dueAt.replace('T', ' ')}
                        </span>
                      )}
                      {customer && (
                        <button
                          type="button"
                          onClick={() => openCustomer(customer.id, false, 'tasks')}
                          className="kcrm-orange-text inline-flex items-center gap-1 font-semibold hover:underline"
                        >
                          <Building2 className="h-3 w-3" />
                          {customer.companyName}
                        </button>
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
