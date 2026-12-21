import { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  MapPin,
  MessageCircle,
  MessageSquare,
  Plus,
  Search,
  Wrench,
} from 'lucide-react';
import {
  PRODUCT_GROUP_LABELS,
  STAGE_DEFINITIONS,
  getStageDef,
} from '@/domain/constants';
import { buildWhatsAppUrl } from '@/domain/pricing';
import { getUnreadCustomerChatCount } from '@/domain/permissions';
import { useCrmStore } from '@/store/useCrmStore';
import type { CustomerStage } from '@/types/crm';

interface CustomersListViewProps {
  onOpenExcelImport: () => void;
}

export function CustomersListView({ onOpenExcelImport }: CustomersListViewProps) {
  const customers = useCrmStore((s) => s.customers);
  const users = useCrmStore((s) => s.users);
  const currentUser = useCrmStore((s) => s.user);
  const customerMessages = useCrmStore((s) => s.customerMessages);
  const tasks = useCrmStore((s) => s.tasks);
  const openCustomer = useCrmStore((s) => s.openCustomer);
  const setNewCustomerModalOpen = useCrmStore((s) => s.setNewCustomerModalOpen);

  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<CustomerStage | 'all'>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [onlyInstallation, setOnlyInstallation] = useState(false);

  const countries = useMemo(() => {
    const set = new Set(customers.map((c) => c.country).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b, 'tr'));
  }, [customers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      if (stageFilter !== 'all' && c.stage !== stageFilter) return false;
      if (countryFilter !== 'all' && c.country !== countryFilter) return false;
      if (onlyInstallation && !c.includesInstallation) return false;
      if (!q) return true;
      return [c.companyName, c.contactName, c.phone, c.email, c.country, c.city]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [customers, query, stageFilter, countryFilter, onlyInstallation]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">Müşteriler</h1>
          <p className="text-xs text-zinc-500">
            {filtered.length} / {customers.length} müşteri gösteriliyor
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenExcelImport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Excel İçe Aktar
          </button>
          <button
            type="button"
            onClick={() => setNewCustomerModalOpen(true)}
            className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Yeni Müşteri
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Firma, yetkili, telefon, ülke veya şehir ara..."
            aria-label="Müşteri ara"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 ps-9 pe-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#F39211] focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Aşamaya göre filtrele"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as CustomerStage | 'all')}
            className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
          >
            <option value="all">Tüm Aşamalar</option>
            {STAGE_DEFINITIONS.map((st) => (
              <option key={st.id} value={st.id}>
                {st.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Ülkeye göre filtrele"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
          >
            <option value="all">Tüm Ülkeler</option>
            {countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyInstallation((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              onlyInstallation
                ? 'border-[#F39211] bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            Montaj Dahil
          </button>
        </div>
      </div>

      {/* Customer Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-14 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            Eşleşen müşteri kaydı bulunamadı.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Alttaki <strong>+</strong> butonundan yeni müşteri ekleyebilir veya Excel listesi yükleyebilirsiniz.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const st = getStageDef(c.stage);
            const unread = getUnreadCustomerChatCount(customerMessages, c.id, currentUser?.id);
            const openTaskCount = tasks.filter((t) => t.customerId === c.id && !t.completed).length;
            const owner = users.find((u) => u.id === c.assignedTo);

            return (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs transition hover:border-[#F39211] dark:border-zinc-800 dark:bg-zinc-900"
              >
                <button
                  type="button"
                  onClick={() => openCustomer(c.id)}
                  className="text-start focus-visible:outline-2 focus-visible:outline-[#F39211]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-zinc-900 dark:text-white">
                        {c.companyName}
                      </h2>
                      {c.contactName && (
                        <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                          {c.contactName}
                        </p>
                      )}
                    </div>
                    <span className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-bold ${st.badgeClass}`}>
                      {st.shortLabel}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 font-medium dark:bg-zinc-800">
                      <MapPin className="h-3 w-3 text-[#F39211]" />
                      {[c.city, c.country].filter(Boolean).join(', ')}
                    </span>
                    {c.includesInstallation && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                        <Wrench className="h-3 w-3" /> Montajlı
                      </span>
                    )}
                    {openTaskCount > 0 && (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                        {openTaskCount} görev
                      </span>
                    )}
                  </div>

                  <p className="mt-2 truncate text-[11px] text-zinc-500">
                    {PRODUCT_GROUP_LABELS[c.productGroup]} {owner ? `· ${owner.fullName.split(' ')[0]}` : ''}
                  </p>
                </button>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                  <a
                    href={buildWhatsAppUrl(c.phone)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${c.companyName} ile WhatsApp üzerinden yazış`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openCustomer(c.id, true)}
                      aria-label={`${c.companyName} ekip sohbetini aç`}
                      className="relative inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-[#F39211]" />
                      Sohbet
                      {unread > 0 && (
                        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F39211] px-1 text-[10px] font-extrabold text-[#1D1D1D]">
                          {unread}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openCustomer(c.id)}
                      className="rounded-xl bg-[#1D1D1D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                    >
                      Aç
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
