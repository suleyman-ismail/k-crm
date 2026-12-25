import type { Customer } from '@/types/crm';

export function normalizeSourceSite(rawSite?: string, rawUrl?: string): string {
  const cleanCandidate = (raw: string): string => {
    const trimmed = String(raw || '').trim().toLowerCase();
    if (!trimmed) return '';
    const withoutProto = trimmed.replace(/^https?:\/\//i, '');
    const hostPort = withoutProto.split(/[/?#]/)[0] || '';
    const hostOnly = hostPort.split(':')[0] || '';
    const withoutWww = hostOnly.replace(/^www\./, '');
    const sanitized = withoutWww.replace(/[^a-z0-9.-]/g, '').replace(/^\.+|\.+$/g, '');
    if (!sanitized || sanitized.indexOf('.') === -1) return '';
    return sanitized.slice(0, 120);
  };

  return cleanCandidate(rawSite || '') || cleanCandidate(rawUrl || '');
}

export function getCustomerSourceSite(
  customer: Pick<Customer, 'sourceSite' | 'sourceUrl' | 'createdBy'>,
): string {
  const normalized = normalizeSourceSite(customer.sourceSite, customer.sourceUrl);
  if (normalized) return normalized;
  if (customer.createdBy === 'website_form') return 'Web Formu';
  return '';
}

export function getCustomerSafeSourceUrl(
  customer: Pick<Customer, 'sourceUrl'>,
): string {
  const raw = String(customer.sourceUrl || '').trim();
  if (/^https?:\/\//i.test(raw)) return raw.slice(0, 300);
  return '';
}

export function getCustomerSourceLanguage(
  customer: Pick<Customer, 'sourceLanguage'>,
): string {
  const lang = String(customer.sourceLanguage || '').trim().replace(/_/g, '-').toUpperCase();
  if (!/^[A-Z]{2,5}(?:-[A-Z]{2})?$/.test(lang)) return '';
  return lang;
}
