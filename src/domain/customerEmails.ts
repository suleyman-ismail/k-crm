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
): { to: string; subject: string; body: string } {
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

  return { to, subject, body };
}
