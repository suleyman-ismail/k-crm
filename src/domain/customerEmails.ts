import type { Customer, CustomerEmailRecord } from '@/types/crm';

export type CustomerEmailFilter = 'all' | 'inbound' | 'outbound';
export type CustomerEmailOrder = 'newest' | 'oldest';

export interface SequencedCustomerEmail extends CustomerEmailRecord {
  /**
   * Deterministic 1-based chronological sequence number within this customer's mailbox.
   * #1 is always the earliest email exchanged with this customer; #N is the latest.
   */
  sequenceNumber: number;
}

function parseTimestampSafe(iso: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Filters strictly to `customerId`, orders oldest-to-newest deterministically,
 * and assigns permanent `#1, #2, ... #N` sequence numbers so email order never shuffles.
 */
export function sequenceCustomerEmails(
  allEmails: CustomerEmailRecord[],
  customerId: string,
): SequencedCustomerEmail[] {
  if (!customerId) return [];
  const mine = allEmails.filter((item) => item.customerId === customerId);
  const chronological = [...mine].sort((a, b) => {
    const diff = parseTimestampSafe(a.occurredAt) - parseTimestampSafe(b.occurredAt);
    if (diff !== 0) return diff;
    const occCmp = (a.occurredAt || '').localeCompare(b.occurredAt || '');
    if (occCmp !== 0) return occCmp;
    const createdCmp = (a.createdAt || '').localeCompare(b.createdAt || '');
    if (createdCmp !== 0) return createdCmp;
    return a.id.localeCompare(b.id);
  });

  return chronological.map((email, index) => ({
    ...email,
    sequenceNumber: index + 1,
  }));
}

export function filterAndSortCustomerEmails(
  sequenced: SequencedCustomerEmail[],
  options: {
    filter?: CustomerEmailFilter;
    order?: CustomerEmailOrder;
    query?: string;
  } = {},
): SequencedCustomerEmail[] {
  const filter = options.filter ?? 'all';
  const order = options.order ?? 'newest';
  const q = (options.query ?? '').trim().toLowerCase();

  const filtered = sequenced.filter((item) => {
    if (filter !== 'all' && item.direction !== filter) return false;
    if (!q) return true;
    const attachmentBlob = (item.attachments ?? []).map((a) => a.fileName).join(' ');
    const haystack = [
      `#${item.sequenceNumber}`,
      item.subject,
      item.fromName,
      item.fromEmail,
      item.toEmail,
      item.ccEmail,
      item.bodyText,
      attachmentBlob,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  return [...filtered].sort((a, b) =>
    order === 'newest'
      ? b.sequenceNumber - a.sequenceNumber
      : a.sequenceNumber - b.sequenceNumber,
  );
}

export function formatEmailDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso.replace('T', ' ').slice(0, 16);
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function buildEmailReplyDraft(
  email: SequencedCustomerEmail,
  customer: Customer,
  senderFullName: string,
): { to: string; subject: string; body: string; replyThreadId?: string } {
  const rawTarget =
    email.direction === 'inbound'
      ? email.fromEmail || customer.email
      : email.toEmail.split(/[,;]+/)[0]?.trim() || customer.email;
  const to = (rawTarget || customer.email || '').trim();

  const baseSubject = (email.subject || `${customer.companyName}`).trim();
  const subject = /^re:\s*/i.test(baseSubject) ? baseSubject : `Re: ${baseSubject}`;

  const greeting = customer.contactName
    ? `Dear ${customer.contactName},`
    : `Dear ${customer.companyName} Team,`;

  const quotedSnippet = (email.bodyText || '').trim().slice(0, 1500);
  const quoteBlock = quotedSnippet
    ? `\n\n--- #${email.sequenceNumber} · ${formatEmailDateTime(email.occurredAt)} · ${email.fromEmail || email.toEmail} ---\n${quotedSnippet}`
    : '';

  const body = `${greeting}\n\n\n\nBest regards,\n${senderFullName}\nKadnar Group — B2B Export\nhttps://kadnargroup.com${quoteBlock}`;

  return {
    to,
    subject,
    body,
    replyThreadId: email.threadId ? email.threadId.trim() : undefined,
  };
}

const UNREAD_EMAIL_DEFAULT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function getEmailReadStorageKey(userId?: string): string {
  return `kcrm:emailReadAt:${userId || 'anon'}`;
}

export function getEmailReadIdsStorageKey(userId?: string): string {
  return `kcrm:emailReadIds:${userId || 'anon'}`;
}

export function getEmailUnreadIdsStorageKey(userId?: string): string {
  return `kcrm:emailUnreadIds:${userId || 'anon'}`;
}

export function getInboundReadIdsStorageKey(userId?: string): string {
  return `kcrm:inboundReadIds:${userId || 'anon'}`;
}

function loadStringArray(key: string): string[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === 'string' && v.length > 0);
  } catch {
    return [];
  }
}

function saveStringArray(key: string, values: string[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(values.slice(-500)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadEmailReadMap(userId?: string): Record<string, string> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(getEmailReadStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveEmailReadMap(userId: string | undefined, map: Record<string, string>): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(getEmailReadStorageKey(userId), JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadEmailReadIds(userId?: string): string[] {
  return loadStringArray(getEmailReadIdsStorageKey(userId));
}

export function saveEmailReadIds(userId: string | undefined, ids: string[]): void {
  saveStringArray(getEmailReadIdsStorageKey(userId), ids);
}

export function loadEmailUnreadIds(userId?: string): string[] {
  return loadStringArray(getEmailUnreadIdsStorageKey(userId));
}

export function saveEmailUnreadIds(userId: string | undefined, ids: string[]): void {
  saveStringArray(getEmailUnreadIdsStorageKey(userId), ids);
}

export function loadInboundReadIds(userId?: string): string[] {
  return loadStringArray(getInboundReadIdsStorageKey(userId));
}

export function saveInboundReadIds(userId: string | undefined, ids: string[]): void {
  saveStringArray(getInboundReadIdsStorageKey(userId), ids);
}

export function isInboundEmailUnread(
  em: Pick<
    CustomerEmailRecord,
    'id' | 'customerId' | 'direction' | 'occurredAt' | 'createdAt' | 'gmailRead'
  >,
  readAtMap: Record<string, string>,
  manualReadIds: string[] = [],
  manualUnreadIds: string[] = [],
  nowMs: number = Date.now(),
): boolean {
  if (em.direction !== 'inbound') return false;
  if (manualUnreadIds.includes(em.id)) return true;
  if (manualReadIds.includes(em.id)) return false;
  if (em.gmailRead === true) return false;
  const rawReadAt = readAtMap[em.customerId];
  const readMs = rawReadAt ? Date.parse(rawReadAt) : NaN;
  const cutoffMs = Number.isFinite(readMs) ? readMs : nowMs - UNREAD_EMAIL_DEFAULT_WINDOW_MS;
  const emMs = parseTimestampSafe(em.occurredAt || em.createdAt);
  return emMs > cutoffMs;
}

export interface UnreadInboundEmailSummary {
  count: number;
  hasSpam: boolean;
  latestAt: string;
}

/**
 * Returns unread inbound emails for a customer card.
 * Priority per email: explicit unread > explicit read > readAt watermark (defaults to last 7 days).
 */
export function getUnreadInboundEmailSummary(
  customerEmails: CustomerEmailRecord[],
  customerId: string,
  readAtMap: Record<string, string>,
  manualReadIds: string[] = [],
  manualUnreadIds: string[] = [],
  nowMs: number = Date.now(),
): UnreadInboundEmailSummary {
  if (!customerId) return { count: 0, hasSpam: false, latestAt: '' };

  let count = 0;
  let hasSpam = false;
  let latestMs = -1;
  let latestAt = '';

  for (const em of customerEmails) {
    if (em.customerId !== customerId) continue;
    if (!isInboundEmailUnread(em, readAtMap, manualReadIds, manualUnreadIds, nowMs)) continue;
    const emMs = parseTimestampSafe(em.occurredAt || em.createdAt);
    count++;
    if (em.isSpam) hasSpam = true;
    if (emMs > latestMs) {
      latestMs = emMs;
      latestAt = em.occurredAt || em.createdAt || '';
    }
  }

  return { count, hasSpam, latestAt };
}

/**
 * Counts unread inbound emails across all active customers, ignoring orphaned emails
 * belonging to deleted customers.
 */
export function countTotalUnreadCustomerEmails(
  customers: Pick<Customer, 'id'>[],
  customerEmails: CustomerEmailRecord[],
  readAtMap: Record<string, string>,
  manualReadIds: string[] = [],
  manualUnreadIds: string[] = [],
  nowMs: number = Date.now(),
): number {
  if (customers.length === 0 || customerEmails.length === 0) return 0;
  const activeCustomerIds = new Set(customers.map((c) => c.id));
  let count = 0;
  for (const em of customerEmails) {
    if (!activeCustomerIds.has(em.customerId)) continue;
    if (isInboundEmailUnread(em, readAtMap, manualReadIds, manualUnreadIds, nowMs)) {
      count++;
    }
  }
  return count;
}
