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

export type InboundEmailCategory = 'customer' | 'supplier';

const SUPPLIER_PATTERNS: RegExp[] = [
  /\b(we are|i am|we're|i'm)\b.{0,50}\b(manufacturer|supplier|factory|exporter|producer|wholesaler|freelance|independent engineer|agency)\b/i,
  /\b(chinese|china|foshan|guangdong|zhejiang|ningbo|shanghai|yiwu|shenzhen|qingdao|suzhou)\b.{0,50}\b(manufacturer|supplier|factory|mill|extrusion|producer)\b/i,
  /\b(supporting your production|supply your|custom extrusions|our factory|factory direct|direct from factory|oem\/odm|work samples|remote cad support|cad drafting|seo services|link building|guest post|web design services|lead generation services|digital marketing agency)\b/i,
  /\b(fiber çimento levha tedarikçi|tedarikçisi|üreticiyiz|üretimimizden|ürünlerimizi.*sunmak|hizmetlerimizi.*sunmak|bilgilerinize sunmak isteriz|satış sürecini yürüttüğümüz|satılık.*fabrika|fabrika.*satılık|komisyon karşılığı|komisyonlu temsilcilik|iş birliği teklifi|işbirliği teklifi|b2b tedarik)\b/i,
  /\b(we can supply|we produce|we manufacture|specialis(ing|ed) in|specializ(ing|ed) in|competitive factory prices|ex-factory price list|become your supplier|potential supplier|raw material supplier)\b/i,
  /\b(unsubscribe|opt[- ]?out|marketing newsletter|promotional offer)\b/i,
];

const CUSTOMER_PATTERNS: RegExp[] = [
  /\b(rfq|request for quotation|request for quote|export inquiry|price inquiry|quote request|need a quote|please send.{0,20}(quote|quotation|fob|cif|ddp|price)|looking to buy|want to purchase|order inquiry|container load|project inquiry|please quote|send us your price|price list for our project|house kits?)\b/i,
  /\b(teklif (istiyoruz|istiyorum|talebi|verebilir misiniz|gönderebilir misiniz)|fiyat teklifi|fiyat listesi istiyorum|satın almak istiyoruz|sipariş vermek|proje talebi|konteyner fiyatı|ev fiyatı|metrekare fiyatı)\b/i,
  /\b(preisanfrage|angebot anfordern|wir suchen|wir benötigen)\b/i,
  /\b(запитване|оферта за|търсим|нуждаем се|запрос цены|коммерческое предложение)\b/i,
];

/**
 * Classifies an inbound candidate email as likely 'supplier' (vendor/factory/pitch/freelance)
 * or 'customer' (buyer/RFQ/project inquiry). Fails safe to 'customer' so real leads are never hidden.
 */
export function classifyInboundEmail(
  item: Pick<InboundEmailItem, 'fromName' | 'fromEmail' | 'subject' | 'snippet'>,
): InboundEmailCategory {
  const haystack = [item.fromName, item.fromEmail, item.subject, item.snippet]
    .filter(Boolean)
    .join('\n');

  let supplierScore = 0;
  for (const re of SUPPLIER_PATTERNS) {
    if (re.test(haystack)) supplierScore += 2;
  }

  let customerScore = 0;
  for (const re of CUSTOMER_PATTERNS) {
    if (re.test(haystack)) customerScore += 2;
  }

  // Mild secondary cue for "for Kadnar's ... systems" style cold outreach pitches
  if (/\bfor kadnar'?s?\b/i.test(item.subject || '') && customerScore === 0) {
    supplierScore += 1;
  }

  if (supplierScore >= 2 && supplierScore > customerScore) {
    return 'supplier';
  }
  return 'customer';
}

export function countPendingInboundEmails(items: InboundEmailItem[]): number {
  return items.filter(
    (item) =>
      item.status === 'pending' &&
      !item.isSpam &&
      classifyInboundEmail(item) === 'customer',
  ).length;
}

export function countSupplierInboundEmails(items: InboundEmailItem[]): number {
  return items.filter(
    (item) =>
      item.status === 'pending' &&
      !item.isSpam &&
      classifyInboundEmail(item) === 'supplier',
  ).length;
}

export function countSpamInboundEmails(items: InboundEmailItem[]): number {
  return items.filter((item) => item.status === 'pending' && Boolean(item.isSpam)).length;
}
