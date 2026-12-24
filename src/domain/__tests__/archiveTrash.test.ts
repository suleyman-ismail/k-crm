import { describe, expect, it } from 'vitest';
import {
  getArchiveReasonMeta,
  isActiveListCustomer,
  isArchivedCustomer,
  isDeletedCustomer,
} from '@/domain/stages';

describe('archive and trash customer helpers', () => {
  it('separates active, archived (passive, lost, expired, out_of_scope), and deleted customers', () => {
    const active = { stage: 'quote_sent' as const, rejectionReason: '', deletedAt: '' };
    const passive = { stage: 'passive' as const, rejectionReason: 'Bütçe bekleniyor' };
    const lost = { stage: 'lost_quote' as const, rejectionReason: 'Fiyat yüksek' };
    const expired = {
      stage: 'new_lead' as const,
      archivedReason: 'expired' as const,
      archivedAt: '2026-12-24T12:00:00.000Z',
      rejectionReason: 'Geçerlilik doldu',
    };
    const outOfScope = {
      stage: 'new_lead' as const,
      archivedReason: 'out_of_scope' as const,
      archivedAt: '2026-12-24T12:00:00.000Z',
      rejectionReason: 'Alüminyum doğrama',
    };
    const deleted = {
      stage: 'new_lead' as const,
      archivedReason: 'expired' as const,
      archivedAt: '2026-12-24T12:00:00.000Z',
      deletedAt: '2026-12-24T13:00:00.000Z',
      rejectionReason: '',
    };

    expect(isActiveListCustomer(active)).toBe(true);
    expect(isArchivedCustomer(active)).toBe(false);
    expect(isDeletedCustomer(active)).toBe(false);

    expect(isActiveListCustomer(passive)).toBe(false);
    expect(isArchivedCustomer(passive)).toBe(true);
    expect(getArchiveReasonMeta(passive).label).toBe('Pasif');

    expect(isActiveListCustomer(lost)).toBe(false);
    expect(isArchivedCustomer(lost)).toBe(true);
    expect(getArchiveReasonMeta(lost).label).toBe('Kaybedilen Teklif');

    expect(isActiveListCustomer(expired)).toBe(false);
    expect(isArchivedCustomer(expired)).toBe(true);
    expect(getArchiveReasonMeta(expired).label).toBe('Süresi Doldu');

    expect(isActiveListCustomer(outOfScope)).toBe(false);
    expect(isArchivedCustomer(outOfScope)).toBe(true);
    expect(getArchiveReasonMeta(outOfScope).label).toBe('Üretim Dışı');

    expect(isDeletedCustomer(deleted)).toBe(true);
    expect(isArchivedCustomer(deleted)).toBe(false);
    expect(isActiveListCustomer(deleted)).toBe(false);
  });
});
