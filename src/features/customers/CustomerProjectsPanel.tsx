import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  FolderKanban,
  History,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  EXPORT_COUNTRIES,
  PRODUCT_GROUP_LABELS,
  getStageDef,
  getVisibleStages,
} from '@/domain/constants';
import { formatMoney } from '@/domain/pricing';
import { canWrite } from '@/domain/permissions';
import { isLostStage, isPassiveStage } from '@/domain/stages';
import { customerProjectInputSchema } from '@/schemas/crmSchemas';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer, CustomerProject, CustomerStage, ProductGroup } from '@/types/crm';

interface CustomerProjectsPanelProps {
  customer: Customer;
}

export function CustomerProjectsPanel({ customer }: CustomerProjectsPanelProps) {
  const user = useCrmStore((s) => s.user);
  const users = useCrmStore((s) => s.users);
  const allProjects = useCrmStore((s) => s.customerProjects);
  const allActivities = useCrmStore((s) => s.activityLogs);
  const saveCustomerProject = useCrmStore((s) => s.saveCustomerProject);
  const deleteCustomerProject = useCrmStore((s) => s.deleteCustomerProject);

  const writable = canWrite(user);

  const projects = useMemo(
    () =>
      allProjects
        .filter((p) => p.customerId === customer.id)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [allProjects, customer.id],
  );

  const customerHistory = useMemo(
    () =>
      allActivities
        .filter((a) => a.customerId === customer.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 30),
    [allActivities, customer.id],
  );

  const activeProjects = useMemo(
    () => projects.filter((p) => p.stage !== 'completed' && !isLostStage(p.stage) && !isPassiveStage(p.stage)),
    [projects],
  );
  const pastProjects = useMemo(
    () => projects.filter((p) => p.stage === 'completed' || isLostStage(p.stage) || isPassiveStage(p.stage)),
    [projects],
  );
  const totalProjectValueEur = useMemo(
    () => projects.reduce((sum, p) => sum + (Number(p.estimatedValueEur) || 0), 0),
    [projects],
  );

  const [formOpen, setFormOpen] = useState(projects.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('');
  const [productGroup, setProductGroup] = useState<ProductGroup>(customer.productGroup);
  const [modelName, setModelName] = useState('');
  const [country, setCountry] = useState(customer.country);
  const [city, setCity] = useState(customer.city);
  const [deliveryAddress, setDeliveryAddress] = useState(customer.address);
  const [stage, setStage] = useState<CustomerStage>('new_lead');
  const [estimatedValueEur, setEstimatedValueEur] = useState('');
  const [includesInstallation, setIncludesInstallation] = useState(customer.includesInstallation);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const lastCustomerIdRef = useRef(customer.id);

  useEffect(() => {
    if (lastCustomerIdRef.current === customer.id) return;
    lastCustomerIdRef.current = customer.id;
    setEditingId(null);
    setProjectName('');
    setProductGroup(customer.productGroup);
    setModelName('');
    setCountry(customer.country);
    setCity(customer.city);
    setDeliveryAddress(customer.address);
    setStage('new_lead');
    setEstimatedValueEur('');
    setIncludesInstallation(customer.includesInstallation);
    setNotes('');
    setError('');
    setFormOpen(projects.length === 0);
  }, [
    customer.id,
    customer.productGroup,
    customer.country,
    customer.city,
    customer.address,
    customer.includesInstallation,
    projects.length,
  ]);

  const resetForm = () => {
    setEditingId(null);
    setProjectName('');
    setProductGroup(customer.productGroup);
    setModelName('');
    setCountry(customer.country);
    setCity(customer.city);
    setDeliveryAddress(customer.address);
    setStage('new_lead');
    setEstimatedValueEur('');
    setIncludesInstallation(customer.includesInstallation);
    setNotes('');
    setError('');
  };

  const startEdit = (p: CustomerProject) => {
    setEditingId(p.id);
    setProjectName(p.projectName);
    setProductGroup(p.productGroup);
    setModelName(p.modelName);
    setCountry(p.country);
    setCity(p.city);
    setDeliveryAddress(p.deliveryAddress);
    setStage(p.stage);
    setEstimatedValueEur(p.estimatedValueEur > 0 ? String(p.estimatedValueEur) : '');
    setIncludesInstallation(p.includesInstallation);
    setNotes(p.notes);
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = customerProjectInputSchema.safeParse({
      id: editingId ?? undefined,
      customerId: customer.id,
      projectName,
      productGroup,
      modelName,
      country,
      city,
      deliveryAddress,
      stage,
      estimatedValueEur: Math.max(0, Number(estimatedValueEur) || 0),
      includesInstallation,
      notes,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Proje bilgilerini kontrol edin.');
      return;
    }
    setSaving(true);
    try {
      await saveCustomerProject(parsed.data);
      resetForm();
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Proje kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStageChange = async (p: CustomerProject, nextStage: CustomerStage) => {
    if (!writable || nextStage === p.stage) return;
    await saveCustomerProject({
      id: p.id,
      customerId: p.customerId,
      projectName: p.projectName,
      productGroup: p.productGroup,
      modelName: p.modelName,
      country: p.country,
      city: p.city,
      deliveryAddress: p.deliveryAddress,
      stage: nextStage,
      estimatedValueEur: p.estimatedValueEur,
      includesInstallation: p.includesInstallation,
      notes: p.notes,
    });
  };

  const renderProjectCard = (p: CustomerProject) => {
    const st = getStageDef(p.stage);
    return (
      <div
        key={p.id}
        className="space-y-2.5 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-extrabold text-zinc-900 dark:text-white">
                {p.projectName}
              </h4>
              <span className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${st.badgeClass}`}>
                {st.label}
              </span>
              {p.estimatedValueEur > 0 && (
                <span className="rounded-lg bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                  {formatMoney(p.estimatedValueEur, 'EUR')}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {PRODUCT_GROUP_LABELS[p.productGroup]}
              {p.modelName ? ` · ${p.modelName}` : ''}
              {p.includesInstallation ? ' · Montaj Dahil' : ' · Sadece Tedarik'}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-zinc-600 dark:text-zinc-400">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#F39211]" />
              <span>
                {[p.city, p.country].filter(Boolean).join(', ')}
                {p.deliveryAddress ? ` — ${p.deliveryAddress}` : ''}
              </span>
            </p>
            {p.notes && (
              <p className="mt-1.5 rounded-lg bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-600 dark:bg-zinc-950 dark:text-zinc-300">
                {p.notes}
              </p>
            )}
          </div>

          {writable && (
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                aria-label={`${p.projectName} aşamasını değiştir`}
                value={p.stage}
                onChange={(e) => void handleQuickStageChange(p, e.target.value as CustomerStage)}
                className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {getVisibleStages(p.includesInstallation).map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
                <option value="lost_quote">Kayıp Teklif</option>
                <option value="lost_customer">Kayıp Müşteri</option>
              </select>
              <button
                type="button"
                onClick={() => startEdit(p)}
                aria-label={`${p.projectName} projesini düzenle`}
                className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:border-[#F39211] dark:border-zinc-700 dark:text-zinc-300"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void deleteCustomerProject(p.id)}
                aria-label={`${p.projectName} projesini sil`}
                className="rounded-lg border border-zinc-200 p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500">
            <FolderKanban className="h-3.5 w-3.5 text-[#F39211]" /> Aktif Proje
          </p>
          <p className="mt-1 text-xl font-extrabold text-zinc-900 dark:text-white">
            {activeProjects.length}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Geçmiş Sipariş
          </p>
          <p className="mt-1 text-xl font-extrabold text-zinc-900 dark:text-white">
            {pastProjects.length}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500">
            <Building2 className="h-3.5 w-3.5 text-sky-600" /> Toplam Proje Hacmi
          </p>
          <p className="mt-1 text-lg font-extrabold text-zinc-900 dark:text-white sm:text-xl">
            {formatMoney(totalProjectValueEur, 'EUR')}
          </p>
        </div>
      </div>

      {/* Add / Edit Project Toggle & Form */}
      {writable && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                {editingId ? 'Proje / Siparişi Düzenle' : 'Aynı Müşteriye Yeni Proje / Teslimat Adresi Ekle'}
              </h3>
              <p className="text-xs text-zinc-500">
                Bu müşterinin farklı adreslere veya farklı zamanlarda verdiği tüm projeleri ayrı ayrı takip edin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (formOpen && editingId) {
                  resetForm();
                } else {
                  setFormOpen((v) => !v);
                }
              }}
              className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
            >
              <Plus className="h-4 w-4" />
              {formOpen ? 'Formu Gizle' : 'Yeni Proje Ekle'}
            </button>
          </div>

          {formOpen && (
            <form onSubmit={handleSubmit} className="mt-4 space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="prj-name" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Proje / Sipariş Adı *
                  </label>
                  <input
                    id="prj-name"
                    type="text"
                    required
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Örn. Münih Şantiye #2 (8x Konteyner)"
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="prj-group" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Ürün Grubu
                  </label>
                  <select
                    id="prj-group"
                    value={productGroup}
                    onChange={(e) => setProductGroup(e.target.value as ProductGroup)}
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  >
                    {Object.entries(PRODUCT_GROUP_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prj-model" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Model / Ürün Tipi
                  </label>
                  <input
                    id="prj-model"
                    type="text"
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    placeholder="Örn. Flat-Pack 20ft / LGS Villa"
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="prj-country" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Teslimat Ülkesi *
                  </label>
                  <input
                    id="prj-country"
                    list="project-countries-list"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                  <datalist id="project-countries-list">
                    {EXPORT_COUNTRIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor="prj-city" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Teslimat Şehri
                  </label>
                  <input
                    id="prj-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Örn. Hamburg / Bükreş"
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="prj-value" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Tahmini / Sözleşme Tutarı (EUR)
                  </label>
                  <input
                    id="prj-value"
                    type="number"
                    min="0"
                    step="any"
                    value={estimatedValueEur}
                    onChange={(e) => setEstimatedValueEur(e.target.value)}
                    placeholder="Örn. 48000"
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prj-address" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Şantiye / Teslimat Adresi
                </label>
                <input
                  id="prj-address"
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Farklı şantiye, liman veya depo teslimat adresi"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="prj-stage" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Proje Aşaması
                  </label>
                  <select
                    id="prj-stage"
                    value={stage}
                    onChange={(e) => setStage(e.target.value as CustomerStage)}
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  >
                    {getVisibleStages(includesInstallation).map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="mt-5 flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={includesInstallation}
                    onChange={(e) => setIncludesInstallation(e.target.checked)}
                    className="accent-[#F39211]"
                  />
                  Bu projede kurulum / montaj Kadnar ekibine ait
                </label>
              </div>

              <div>
                <label htmlFor="prj-notes" className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Proje Notları
                </label>
                <textarea
                  id="prj-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Termin, özel teknik talep, saha sorumlusu vb."
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-semibold text-rose-600">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setFormOpen(false);
                    }}
                    className="rounded-xl border border-zinc-300 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
                  >
                    Vazgeç
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="kcrm-orange-btn rounded-xl px-4 py-2 text-xs disabled:opacity-60"
                >
                  {saving ? 'Kaydediliyor...' : editingId ? 'Projeyi Güncelle' : 'Projeyi Kaydet'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Active Simultaneous Projects */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
          Devam Eden Projeler ({activeProjects.length})
        </h3>
        {activeProjects.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-zinc-200 bg-white p-5 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
            Henüz ayrı proje eklenmedi. Aynı müşterinin birden fazla adresi veya siparişi olduğunda buradan ekleyebilirsiniz.
          </p>
        ) : (
          <div className="space-y-2.5">{activeProjects.map(renderProjectCard)}</div>
        )}
      </section>

      {/* Past / Completed Orders */}
      {pastProjects.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
            Tamamlanan / Kapanan Siparişler ({pastProjects.length})
          </h3>
          <div className="space-y-2.5">{pastProjects.map(renderProjectCard)}</div>
        </section>
      )}

      {/* Full Customer Activity History Timeline */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-3 flex items-center gap-2">
          <History className="h-4 w-4 text-[#F39211]" />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
            Müşteri Geçmişi &amp; İşlem Zaman Çizelgesi ({customerHistory.length})
          </h3>
        </div>
        {customerHistory.length === 0 ? (
          <p className="text-xs text-zinc-500">Henüz kaydedilmiş işlem geçmişi bulunmuyor.</p>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {customerHistory.map((log) => {
              const actor = users.find((u) => u.id === log.actorId);
              return (
                <div key={log.id} className="flex items-start justify-between gap-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-zinc-800 dark:text-zinc-200">{log.detail}</p>
                    <p className="text-[11px] text-zinc-500">
                      {actor?.fullName ?? 'Sistem'}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-zinc-400">
                    <Clock className="h-3 w-3" />
                    {new Date(log.createdAt).toLocaleString('tr-TR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
