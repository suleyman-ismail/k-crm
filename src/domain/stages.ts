import { STAGE_DEFINITIONS, type StageDefinition } from '@/domain/constants';
import type {
  Customer,
  CustomerArchiveReason,
  CustomerStage,
  LostCustomerStage,
} from '@/types/crm';

export const LOST_STAGE_IDS: ReadonlyArray<CustomerStage> = [
  'lost_customer',
  'lost_quote',
  'rejected',
];

export const WON_STAGE_IDS: ReadonlyArray<CustomerStage> = [
  'accepted',
  'in_production',
  'delivered',
  'in_installation',
  'completed',
];

export const LOSS_REASON_PRESETS: Record<LostCustomerStage, string[]> = {
  lost_customer: [
    'Ulaşılamadı / yanıt yok',
    'Teklif öncesi vazgeçti',
    'Bütçe uygun değil',
    'Proje ertelendi',
    'Kapsam / ürün uyuşmadı',
  ],
  lost_quote: [
    'Fiyat yüksek bulundu',
    'Teslim süresi / termin',
    'Rakip firma tercih edildi',
    'Proje iptal edildi',
    'Ödeme koşulları uymadı',
  ],
};

export const PASSIVE_REASON_PRESETS: string[] = [
  'Proje / arsa bekleniyor',
  'Bütçe / finansman bekleniyor',
  'Gelecek sezon planlıyor',
  'Şimdilik fiyat araştırıyor',
  'Henüz yanıt alınamadı',
];

export const ARCHIVE_REASON_OPTIONS: Array<{
  id: CustomerArchiveReason;
  label: string;
  description: string;
  badgeClass: string;
}> = [
  {
    id: 'expired',
    label: 'Süresi Doldu',
    description: 'Talebin veya teklifin geçerlilik süresi sona erdi.',
    badgeClass: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200',
  },
  {
    id: 'out_of_scope',
    label: 'Üretim Dışı',
    description: 'Üretim/ürün kapsamımız dışında kalan talep.',
    badgeClass: 'bg-violet-100 text-violet-900 dark:bg-violet-950/60 dark:text-violet-200',
  },
  {
    id: 'other',
    label: 'Diğer',
    description: 'Ana ekranda tutulması gerekmeyen diğer kayıtlar.',
    badgeClass: 'bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200',
  },
];

export type ArchiveCategory = 'passive' | 'lost' | CustomerArchiveReason;

export function isDeletedCustomer(c: Pick<Customer, 'deletedAt'>): boolean {
  return Boolean(c.deletedAt && String(c.deletedAt).trim());
}

export function isArchivedCustomer(
  c: Pick<Customer, 'deletedAt' | 'archivedAt' | 'archivedReason' | 'stage'>,
): boolean {
  if (isDeletedCustomer(c)) return false;
  return (
    Boolean(c.archivedAt && String(c.archivedAt).trim()) ||
    Boolean(c.archivedReason && String(c.archivedReason).trim()) ||
    isPassiveStage(c.stage) ||
    isLostStage(c.stage)
  );
}

export function isActiveListCustomer(
  c: Pick<Customer, 'deletedAt' | 'archivedAt' | 'archivedReason' | 'stage'>,
): boolean {
  return !isDeletedCustomer(c) && !isArchivedCustomer(c);
}

export function getArchiveCategory(
  c: Pick<Customer, 'archivedReason' | 'stage'>,
): ArchiveCategory {
  if (c.archivedReason === 'expired') return 'expired';
  if (c.archivedReason === 'out_of_scope') return 'out_of_scope';
  if (c.archivedReason === 'other') return 'other';
  if (isPassiveStage(c.stage)) return 'passive';
  if (isLostStage(c.stage)) return 'lost';
  return 'other';
}

export function getArchiveReasonMeta(
  c: Pick<Customer, 'archivedReason' | 'stage' | 'rejectionReason'>,
): {
  category: ArchiveCategory;
  label: string;
  badgeClass: string;
  detail: string;
} {
  const category = getArchiveCategory(c);
  if (category === 'expired' || category === 'out_of_scope' || category === 'other') {
    const opt = ARCHIVE_REASON_OPTIONS.find((o) => o.id === category) ?? ARCHIVE_REASON_OPTIONS[2];
    return {
      category,
      label: opt.label,
      badgeClass: opt.badgeClass,
      detail: (c.rejectionReason || '').trim(),
    };
  }
  if (category === 'passive') {
    return {
      category: 'passive',
      label: 'Pasif',
      badgeClass: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200',
      detail: (c.rejectionReason || '').trim(),
    };
  }
  const lostLabel =
    c.stage === 'lost_quote'
      ? 'Kaybedilen Teklif'
      : c.stage === 'lost_customer'
        ? 'Kaybedilen Müşteri'
        : 'Kaybedildi';
  return {
    category: 'lost',
    label: lostLabel,
    badgeClass: 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200',
    detail: (c.rejectionReason || '').trim(),
  };
}

export function isPassiveStage(stage: CustomerStage): boolean {
  return stage === 'passive';
}

export function isLostStage(stage: CustomerStage): boolean {
  return LOST_STAGE_IDS.includes(stage);
}

export function isWonStage(stage: CustomerStage): boolean {
  return WON_STAGE_IDS.includes(stage);
}

export function isActivePipelineStage(stage: CustomerStage): boolean {
  return !isLostStage(stage) && !isPassiveStage(stage) && stage !== 'completed';
}

export function getActivePipelineStages(includesInstallation: boolean): StageDefinition[] {
  return STAGE_DEFINITIONS.filter(
    (s) => !s.isLost && !s.isPassive && (!s.optionalInstallation || includesInstallation),
  );
}

export function getLostStageDefinitions(): StageDefinition[] {
  return STAGE_DEFINITIONS.filter((s) => s.isLost && !s.legacy);
}

export function getStageStepIndex(stage: CustomerStage, includesInstallation: boolean): number {
  if (isLostStage(stage) || isPassiveStage(stage)) return -1;
  const active = getActivePipelineStages(includesInstallation);
  return active.findIndex((s) => s.id === stage);
}

export function getNextActiveStage(
  currentStage: CustomerStage,
  includesInstallation: boolean,
): StageDefinition | null {
  const active = getActivePipelineStages(includesInstallation);
  const idx = active.findIndex((s) => s.id === currentStage);
  if (idx === -1 || idx >= active.length - 1) return null;
  return active[idx + 1];
}

export function getDefaultLossTypeForStage(stage: CustomerStage): LostCustomerStage {
  if (stage === 'lost_customer') return 'lost_customer';
  if (stage === 'lost_quote') return 'lost_quote';
  if (stage === 'new_lead' || stage === 'quote_preparing') return 'lost_customer';
  return 'lost_quote';
}

export function getReopenStageForLost(stage: CustomerStage): CustomerStage {
  return stage === 'lost_quote' ? 'quote_preparing' : 'new_lead';
}

export function getReopenStageForPassive(): CustomerStage {
  return 'new_lead';
}

export function buildFollowUpDueDate(baseDate: Date = new Date(), daysAhead = 3): string {
  const target = new Date(baseDate.getTime());
  target.setDate(target.getDate() + daysAhead);
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T10:00`;
}

export interface LossAnalyticsSummary {
  totalLost: number;
  lostCustomerCount: number;
  lostQuoteCount: number;
  legacyRejectedCount: number;
  topReasons: Array<{ reason: string; count: number }>;
}

export function computeLossAnalytics(customers: Customer[]): LossAnalyticsSummary {
  let lostCustomerCount = 0;
  let lostQuoteCount = 0;
  let legacyRejectedCount = 0;
  const reasonMap = new Map<string, number>();

  for (const c of customers) {
    if (!isLostStage(c.stage)) continue;
    if (c.stage === 'lost_customer') lostCustomerCount += 1;
    else if (c.stage === 'lost_quote') lostQuoteCount += 1;
    else legacyRejectedCount += 1;

    const cleanReason = c.rejectionReason.trim() || 'Belirtilmedi';
    reasonMap.set(cleanReason, (reasonMap.get(cleanReason) ?? 0) + 1);
  }

  const topReasons = [...reasonMap.entries()]
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason, 'tr'))
    .slice(0, 5);

  return {
    totalLost: lostCustomerCount + lostQuoteCount + legacyRejectedCount,
    lostCustomerCount,
    lostQuoteCount,
    legacyRejectedCount,
    topReasons,
  };
}
