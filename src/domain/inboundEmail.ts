import type { InboundEmailItem } from '@/types/crm';

const GENERIC_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'yahoo.de',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'aol.com',
  'gmx.com',
  'gmx.de',
  'gmx.eu',
  'gmx.net',
  'web.de',
  'proton.me',
  'protonmail.com',
  'yandex.com',
  'yandex.ru',
  'mail.ru',
  'abv.bg',
  'seznam.cz',
]);

const TLD_COUNTRY_MAP: Record<string, string> = {
  de: 'Almanya',
  bg: 'Bulgaristan',
  ro: 'Romanya',
  cz: 'Çekya',
  sk: 'Slovakya',
  gr: 'Yunanistan',
  tr: 'Türkiye',
  uk: 'Birleşik Krallık',
  fr: 'Fransa',
  nl: 'Hollanda',
  be: 'Belçika',
  pl: 'Polonya',
  at: 'Avusturya',
  ch: 'İsviçre',
  it: 'İtalya',
  es: 'İspanya',
  pt: 'Portekiz',
  hu: 'Macaristan',
  hr: 'Hırvatistan',
  rs: 'Sırbistan',
  si: 'Slovenya',
  am: 'Ermenistan',
  ge: 'Gürcistan',
  az: 'Azerbaycan',
  sa: 'Suudi Arabistan',
  ae: 'BAE',
  qa: 'Katar',
  kw: 'Kuveyt',
  jo: 'Ürdün',
  il: 'İsrail',
  eg: 'Mısır',
  ma: 'Fas',
  us: 'ABD',
  ca: 'Kanada',
};

function titleCaseWords(raw: string): string {
  return raw
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((w) =>
      (w.length <= 3 || (/\d/.test(w) && w.length <= 6)) && /^[a-z0-9]+$/i.test(w)
        ? w.toUpperCase()
        : w[0].toUpperCase() + w.slice(1),
    )
    .join(' ')
    .trim();
}

export function guessCompanyFromEmail(fromName: string, fromEmail: string): string {
  const cleanName = fromName.trim();
  const cleanEmail = fromEmail.trim().toLowerCase();
  const parts = cleanEmail.split('@');
  const domain = parts[1] ?? '';

  if (domain && !GENERIC_EMAIL_DOMAINS.has(domain)) {
    const stem = domain
      .replace(/\.(co|com|org|net)\.[a-z]{2}$/i, '')
      .replace(/\.[a-z]{2,6}$/i, '');
    const company = titleCaseWords(stem);
    if (company.length >= 2) {
      return company.slice(0, 140);
    }
  }

  if (cleanName.length >= 2) {
    return cleanName.slice(0, 140);
  }
  const prefix = titleCaseWords(parts[0] ?? '');
  return (prefix.length >= 2 ? prefix : cleanEmail || 'Yeni E-posta Talebi').slice(0, 140);
}

export function guessCountryFromEmail(fromEmail: string): string {
  const domain = (fromEmail.trim().toLowerCase().split('@')[1] ?? '').trim();
  if (!domain) return 'Belirtilmedi';
  const segments = domain.split('.');
  const tld = segments[segments.length - 1] ?? '';
  return TLD_COUNTRY_MAP[tld] ?? 'Belirtilmedi';
}

export function countPendingInboundEmails(items: InboundEmailItem[]): number {
  return items.filter((item) => item.status === 'pending').length;
}
