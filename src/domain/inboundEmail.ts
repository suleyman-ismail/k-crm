import type { Customer, CustomerEmailRecord, InboundEmailItem } from '@/types/crm';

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

export function extractEmailDomain(email: string): string {
  const clean = email.trim().toLowerCase();
  const at = clean.lastIndexOf('@');
  if (at === -1) return '';
  return clean.slice(at + 1).trim();
}

export function isGenericEmailDomain(emailOrDomain: string): boolean {
  const domain = emailOrDomain.includes('@')
    ? extractEmailDomain(emailOrDomain)
    : emailOrDomain.trim().toLowerCase();
  if (!domain) return true;
  return GENERIC_EMAIL_DOMAINS.has(domain);
}

export type CustomerMatchReason = 'email' | 'thread' | 'domain';

export interface SuggestedCustomerMatch {
  customer: Customer;
  reason: CustomerMatchReason;
}

/**
 * Finds an unambiguous existing customer match for an inbound email using:
 * 1) exact email address (customer.email)
 * 2) exact Gmail threadId already linked to a single customer
 * 3) corporate email domain (excluding generic providers like gmail/hotmail) belonging to a single customer
 */
export function findSuggestedCustomerForInbound(
  item: Pick<InboundEmailItem, 'fromEmail' | 'threadId'>,
  customers: Customer[],
  customerEmails: CustomerEmailRecord[],
): SuggestedCustomerMatch | null {
  const fromEmail = item.fromEmail.trim().toLowerCase();
  if (!fromEmail && !item.threadId) return null;

  const customerById = new Map<string, Customer>();
  const emailOwners = new Map<string, Set<string>>();
  const domainOwners = new Map<string, Set<string>>();

  for (const c of customers) {
    customerById.set(c.id, c);
    const ce = c.email.trim().toLowerCase();
    if (!ce || !ce.includes('@')) continue;
    if (!emailOwners.has(ce)) emailOwners.set(ce, new Set());
    emailOwners.get(ce)!.add(c.id);
    const dom = extractEmailDomain(ce);
    if (dom && !GENERIC_EMAIL_DOMAINS.has(dom)) {
      if (!domainOwners.has(dom)) domainOwners.set(dom, new Set());
      domainOwners.get(dom)!.add(c.id);
    }
  }

  // 1) Exact email address
  if (fromEmail) {
    const owners = emailOwners.get(fromEmail);
    if (owners && owners.size === 1) {
      const onlyId = Array.from(owners)[0];
      const cust = customerById.get(onlyId);
      if (cust) return { customer: cust, reason: 'email' };
    }
  }

  // 2) Same Gmail threadId already attached to a single customer
  const threadId = (item.threadId || '').trim();
  if (threadId) {
    const threadOwners = new Set<string>();
    for (const em of customerEmails) {
      if ((em.threadId || '').trim() === threadId && customerById.has(em.customerId)) {
        threadOwners.add(em.customerId);
      }
    }
    if (threadOwners.size === 1) {
      const onlyId = Array.from(threadOwners)[0];
      const cust = customerById.get(onlyId);
      if (cust) return { customer: cust, reason: 'thread' };
    }
  }

  // 3) Same non-generic corporate domain belonging to a single customer
  const senderDomain = extractEmailDomain(fromEmail);
  if (senderDomain && !GENERIC_EMAIL_DOMAINS.has(senderDomain)) {
    const owners = domainOwners.get(senderDomain);
    if (owners && owners.size === 1) {
      const onlyId = Array.from(owners)[0];
      const cust = customerById.get(onlyId);
      if (cust) return { customer: cust, reason: 'domain' };
    }
  }

  return null;
}

export type InboundEmailCategory = 'customer' | 'supplier';

function uBoundary(source: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})(?![\\p{L}\\p{N}])`, 'iu');
}

const SUPPLIER_PATTERNS: RegExp[] = [
  uBoundary("(?:we are|i am|we're|i'm).{0,50}(?:manufacturer|supplier|factory|exporter|producer|wholesaler|freelance|independent engineer|agency)"),
  uBoundary('(?:chinese|china|foshan|guangdong|zhejiang|ningbo|shanghai|yiwu|shenzhen|qingdao|suzhou).{0,50}(?:manufacturer|supplier|factory|mill|extrusion|producer)'),
  uBoundary('supporting your production|supply your|custom extrusions|our factory|factory direct|direct from factory|oem\\/odm|work samples|remote cad support|cad drafting|seo services|link building|guest post|web design services|lead generation services|digital marketing agency'),
  uBoundary('fiber çimento levha tedarikçi|tedarikçisi|üreticiyiz|üretimimizden|ürünlerimizi.*sunmak|hizmetlerimizi.*sunmak|bilgilerinize sunmak isteriz|satış sürecini yürüttüğümüz|satılık.*fabrika|fabrika.*satılık|komisyon karşılığı|komisyonlu temsilcilik|iş birliği teklifi|işbirliği teklifi|b2b tedarik'),
  uBoundary('we can supply|we produce|we manufacture|specialis(?:ing|ed) in|specializ(?:ing|ed) in|competitive factory prices|ex-factory price list|become your supplier|potential supplier|raw material supplier'),
  uBoundary('unsubscribe|opt[- ]?out|marketing newsletter|promotional offer'),
];

const CUSTOMER_PATTERNS: RegExp[] = [
  uBoundary('rfq|request for quotation|request for quote|export inquiry|price inquiry|quote request|need a quote|please send.{0,20}(?:quote|quotation|fob|cif|ddp|price)|looking to buy|want to purchase|order inquiry|container load|project inquiry|please quote|send us your price|price list for our project|house kits?'),
  uBoundary('teklif (?:istiyoruz|istiyorum|talebi|verebilir misiniz|gönderebilir misiniz)|fiyat teklifi|fiyat listesi istiyorum|satın almak istiyoruz|sipariş vermek|proje talebi|konteyner fiyatı|ev fiyatı|metrekare fiyatı'),
  uBoundary('preisanfrage|angebot anfordern|wir suchen|wir benötigen'),
  uBoundary('запитване|оферта за|търсим|нуждаем се|запрос цены|коммерческое предложение'),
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
  if (/(?<![\p{L}\p{N}])for kadnar['’]?s?(?![\p{L}\p{N}])/iu.test(item.subject || '') && customerScore === 0) {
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

export function countUnreadInboundItems(items: InboundEmailItem[], readIds: string[]): number {
  if (items.length === 0) return 0;
  const readSet = new Set(readIds);
  let count = 0;
  for (const item of items) {
    if (!readSet.has(item.id)) count++;
  }
  return count;
}

export function countUnreadPendingInboundEmails(
  items: InboundEmailItem[],
  readIds: string[],
): number {
  if (items.length === 0) return 0;
  const readSet = new Set(readIds);
  let count = 0;
  for (const item of items) {
    if (
      item.status === 'pending' &&
      !item.isSpam &&
      classifyInboundEmail(item) === 'customer' &&
      !readSet.has(item.id)
    ) {
      count++;
    }
  }
  return count;
}
