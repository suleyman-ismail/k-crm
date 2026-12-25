import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildEmailReplyDraft,
  countTotalUnreadCustomerEmails,
  sequenceCustomerEmails,
} from '@/domain/customerEmails';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer, CustomerEmailRecord } from '@/types/crm';
import { CustomerMailboxPanel } from './CustomerMailboxPanel';

const adminUser = {
  id: 'usr_admin',
  username: 'suleyman',
  fullName: 'Süleyman İsmail',
  email: 'export@kadnargroup.com',
  phone: '',
  role: 'SUPER_ADMIN' as const,
  canViewCosts: true,
  active: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const customerA: Customer = {
  id: 'cus_a',
  companyName: 'WMG Construction',
  contactName: 'Miroslav Georgiev',
  phone: '+359888111222',
  email: 'miroslav@wmg.bg',
  country: 'Bulgaristan',
  city: 'Plovdiv',
  address: '',
  productGroup: 'light_steel',
  stage: 'quote_sent',
  rejectionReason: '',
  includesInstallation: false,
  assignedTo: 'usr_admin',
  driveFolderId: 'fld_a',
  driveFolderUrl: '',
  createdBy: 'usr_admin',
  createdAt: '2026-12-20T08:00:00.000Z',
  updatedAt: '2026-12-22T12:00:00.000Z',
};

const sampleEmails: CustomerEmailRecord[] = [
  {
    id: 'eml_2',
    customerId: 'cus_a',
    gmailMessageId: 'gm_2',
    threadId: 'th_a',
    direction: 'outbound',
    source: 'kcrm_send',
    fromName: 'Kadnar Group',
    fromEmail: 'export@kadnargroup.com',
    toEmail: 'miroslav@wmg.bg',
    ccEmail: '',
    subject: 'Re: Plovdiv Steel Hangar Inquiry',
    bodyText: 'Dear Miroslav, please find our initial offer attached.',
    attachments: [
      {
        fileName: 'WMG_Offer_v1.pdf',
        mimeType: 'application/pdf',
        fileSize: 210_000,
        workspaceItemId: 'wrk_offer_1',
        driveUrl: 'https://drive.google.com/file/d/drv_offer_1/view',
      },
    ],
    sentByUserId: 'usr_admin',
    occurredAt: '2026-12-21T14:30:00.000Z',
    createdAt: '2026-12-21T14:30:01.000Z',
  },
  {
    id: 'eml_1',
    customerId: 'cus_a',
    gmailMessageId: 'gm_1',
    threadId: 'th_a',
    direction: 'inbound',
    source: 'gmail_sync',
    fromName: 'Miroslav Georgiev',
    fromEmail: 'miroslav@wmg.bg',
    toEmail: 'export@kadnargroup.com',
    ccEmail: '',
    subject: 'Plovdiv Steel Hangar Inquiry',
    bodyText: 'Hello Kadnar Group, here is our initial DWG plan.',
    attachments: [
      {
        fileName: 'plovdiv_plan.dwg',
        mimeType: 'application/octet-stream',
        fileSize: 480_000,
        workspaceItemId: 'wrk_dwg_1',
      },
    ],
    sentByUserId: '',
    occurredAt: '2026-12-20T09:15:00.000Z',
    createdAt: '2026-12-20T09:16:00.000Z',
  },
  {
    id: 'eml_3',
    customerId: 'cus_a',
    gmailMessageId: 'gm_3',
    threadId: 'th_a',
    direction: 'inbound',
    source: 'gmail_sync',
    fromName: 'Miroslav Georgiev',
    fromEmail: 'miroslav@wmg.bg',
    toEmail: 'export@kadnargroup.com',
    ccEmail: '',
    subject: 'Re: Plovdiv Steel Hangar Inquiry',
    bodyText: 'Thank you, can we revise the roof slope to 25 degrees?',
    attachments: [],
    sentByUserId: '',
    occurredAt: '2026-12-22T11:45:00.000Z',
    createdAt: '2026-12-22T11:45:10.000Z',
  },
  {
    id: 'eml_other_customer',
    customerId: 'cus_b',
    gmailMessageId: 'gm_99',
    threadId: 'th_b',
    direction: 'inbound',
    source: 'gmail_sync',
    fromName: 'Other Buyer',
    fromEmail: 'buyer@other.fr',
    toEmail: 'export@kadnargroup.com',
    ccEmail: '',
    subject: 'SECRET OTHER CUSTOMER MAIL',
    bodyText: 'Must never bleed into customer A mailbox',
    attachments: [],
    sentByUserId: '',
    occurredAt: '2026-12-22T12:00:00.000Z',
    createdAt: '2026-12-22T12:00:00.000Z',
  },
];

describe('CustomerMailboxPanel', () => {
  beforeEach(() => {
    useCrmStore.setState({
      user: adminUser,
      users: [adminUser],
      customers: [customerA],
      customerEmails: sampleEmails,
      inboundSyncing: false,
      workspaceItems: [
        {
          id: 'wrk_dwg_1',
          customerId: 'cus_a',
          bucket: 'client_file',
          title: 'plovdiv_plan.dwg',
          content: '',
          color: 'ice',
          pinned: false,
          fileName: 'plovdiv_plan.dwg',
          mimeType: 'application/octet-stream',
          fileSize: 480_000,
          driveFileId: 'drv_dwg_1',
          driveUrl: 'https://drive.google.com/file/d/drv_dwg_1/view',
          versionLabel: '',
          createdBy: 'email_sync',
          createdAt: '2026-12-20T09:16:00.000Z',
          updatedAt: '2026-12-20T09:16:00.000Z',
        },
        {
          id: 'wrk_offer_1',
          customerId: 'cus_a',
          bucket: 'our_doc',
          title: 'WMG_Offer_v1.pdf',
          content: '',
          color: 'white',
          pinned: false,
          fileName: 'WMG_Offer_v1.pdf',
          mimeType: 'application/pdf',
          fileSize: 210_000,
          driveFileId: 'drv_offer_1',
          driveUrl: 'https://drive.google.com/file/d/drv_offer_1/view',
          versionLabel: '',
          createdBy: 'usr_admin',
          createdAt: '2026-12-21T14:30:01.000Z',
          updatedAt: '2026-12-21T14:30:01.000Z',
        },
      ],
    });
  });

  it('isolates emails strictly to the active customer and numbers them #1..#3 newest-first by default', () => {
    render(<CustomerMailboxPanel customer={customerA} />);

    // Other customer's email never bleeds in
    expect(screen.queryByText('SECRET OTHER CUSTOMER MAIL')).not.toBeInTheDocument();

    // All 3 emails of customer A appear, ordered #3 -> #2 -> #1 (newest on top)
    const cards = screen.getAllByTestId(/customer-email-card-/);
    expect(cards.map((el) => el.getAttribute('data-testid'))).toEqual([
      'customer-email-card-3',
      'customer-email-card-2',
      'customer-email-card-1',
    ]);

    expect(screen.getByText('#3')).toBeInTheDocument();
    expect(screen.getByText('#2')).toBeInTheDocument();
    expect(screen.getByText('#1')).toBeInTheDocument();

    // Toggling sort order flips display to #1 -> #2 -> #3 while preserving sequence numbers
    fireEvent.click(screen.getByLabelText('E-posta sıralama yönünü değiştir'));
    const ascCards = screen.getAllByTestId(/customer-email-card-/);
    expect(ascCards.map((el) => el.getAttribute('data-testid'))).toEqual([
      'customer-email-card-1',
      'customer-email-card-2',
      'customer-email-card-3',
    ]);
  });

  it('preserves true #sequenceNumber when filtering by Gelen / Gönderilen and triggers Reply + Dosyalarda Aç', () => {
    const onReply = vi.fn();
    const onOpenFilesTab = vi.fn();

    render(
      <CustomerMailboxPanel
        customer={customerA}
        onReply={onReply}
        onOpenFilesTab={onOpenFilesTab}
      />,
    );

    // Emails start collapsed (compact title rows only)
    expect(screen.queryByText('Dear Miroslav, please find our initial offer attached.')).not.toBeInTheDocument();
    expect(screen.queryByText('Thank you, can we revise the roof slope to 25 degrees?')).not.toBeInTheDocument();

    // Filter to Outbound only -> only #2 remains, still numbered #2!
    fireEvent.click(screen.getByRole('button', { name: /Gönderilen \(1\)/i }));
    const outCards = screen.getAllByTestId(/customer-email-card-/);
    expect(outCards).toHaveLength(1);
    expect(outCards[0]).toHaveAttribute('data-testid', 'customer-email-card-2');
    expect(outCards[0].className).toContain('border-s-slate-300');
    expect(outCards[0].className).not.toContain('border-s-[#F39211]');

    // Expand #2 by clicking its title row to reveal body, attachments & Reply
    fireEvent.click(screen.getByRole('button', { name: /#2.*Re: Plovdiv Steel Hangar Inquiry/i }));
    expect(screen.getByText('Dear Miroslav, please find our initial offer attached.')).toBeInTheDocument();

    // Open linked outbound attachment in Teklif Belgeleri
    fireEvent.click(
      screen.getByLabelText('WMG_Offer_v1.pdf dosyasını müşteri dosyalarında görüntüle'),
    );
    expect(onOpenFilesTab).toHaveBeenCalledWith('our_docs');

    // Switch back to All, expand #3, and click Reply on #3
    fireEvent.click(screen.getByRole('button', { name: /Tümü \(3\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /#3.*Re: Plovdiv Steel Hangar Inquiry/i }));
    fireEvent.click(screen.getByLabelText('#3 numaralı e-postayı yanıtla'));
    expect(onReply).toHaveBeenCalledTimes(1);
    expect(onReply.mock.calls[0][0].sequenceNumber).toBe(3);

    const sequenced = sequenceCustomerEmails(sampleEmails, 'cus_a');
    const draft = buildEmailReplyDraft(sequenced[0], customerA, 'Süleyman İsmail');
    expect(draft.to).toBe('miroslav@wmg.bg');
    expect(draft.subject).toBe('Re: Plovdiv Steel Hangar Inquiry');
    expect(draft.body).toContain('#1');
  });

  it('hides write actions (Scan, Compose, Reply) for VIEWER role', () => {
    useCrmStore.setState({
      user: {
        ...adminUser,
        role: 'VIEWER',
        canViewCosts: false,
      },
    });

    render(
      <CustomerMailboxPanel
        customer={customerA}
        onComposeNew={vi.fn()}
        onReply={vi.fn()}
      />,
    );

    expect(screen.getByText('#3')).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Bu müşteri için gelen ve gönderilen Gmail iletilerini şimdi tara'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText('WMG Construction müşterisine yeni e-posta gönder'),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText('#3 numaralı e-postayı yanıtla')).not.toBeInTheDocument();
  });

  it('shows inline note chips on collapsed email rows and opens comment bubble modal', () => {
    useCrmStore.setState({
      itemComments: [
        {
          id: 'cmt_eml_1',
          itemId: 'eml_3',
          customerId: 'cus_a',
          authorId: 'usr_admin',
          body: 'Teklif maili',
          createdAt: '2026-12-22T12:00:00.000Z',
        },
        {
          id: 'cmt_eml_2',
          itemId: 'eml_3',
          customerId: 'cus_a',
          authorId: 'usr_admin',
          body: 'Çatı eğimini kontrol et',
          createdAt: '2026-12-22T12:05:00.000Z',
        },
      ],
    });

    render(<CustomerMailboxPanel customer={customerA} />);

    // Inline note chips are immediately visible on the collapsed row next to the subject
    const chips = screen.getByTestId('email-note-chips-3');
    expect(chips).toHaveTextContent('Teklif maili');
    expect(chips).toHaveTextContent('Çatı eğimini kontrol et');

    // Expand #3 and open its comment bubble modal
    const rowBtn = screen.getByRole('button', { name: /#3.*Re: Plovdiv Steel Hangar Inquiry/i });
    expect(rowBtn).not.toHaveAttribute('aria-controls');
    fireEvent.click(rowBtn);
    expect(rowBtn).toHaveAttribute('aria-controls', 'email-panel-eml_3');

    fireEvent.click(screen.getByLabelText('#3 numaralı e-posta için yorum baloncukları (2)'));
    expect(screen.getAllByText('Teklif maili').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Çatı eğimini kontrol et').length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText('Bu e-postaya ekip içi baloncuk notları bırakın (müşteriye gönderilmez).'),
    ).toBeInTheDocument();
  });

  it('shows Spam badge and Spam Değil button for customer replies that landed in Gmail Spam', () => {
    const markEmailNotSpam = vi.fn().mockResolvedValue(undefined);
    useCrmStore.setState({
      markEmailNotSpam,
      customerEmails: useCrmStore.getState().customerEmails.map((em) =>
        em.id === 'eml_3' ? { ...em, isSpam: true } : em,
      ),
    });

    render(<CustomerMailboxPanel customer={customerA} />);

    // Badge is visible on the collapsed row
    expect(screen.getByText('Spam')).toBeInTheDocument();

    // Expand and click Spam Değil
    fireEvent.click(screen.getByRole('button', { name: /#3.*Re: Plovdiv Steel Hangar Inquiry/i }));
    fireEvent.click(screen.getByLabelText('#3 numaralı e-postayı spam değil olarak işaretle'));
    expect(markEmailNotSpam).toHaveBeenCalledWith('email', 'eml_3');
  });

  it('allows marking inbound emails as read and unread individually and via Tümünü Okundu Yap', () => {
    window.localStorage.clear();
    useCrmStore.setState({
      emailReadAtByCustomer: {},
      emailReadIds: ['eml_1'],
      emailUnreadIds: ['eml_3'],
    });

    render(<CustomerMailboxPanel customer={customerA} />);

    // Unread indicator is visible in header and on collapsed row #3
    expect(screen.getByText('1 okunmamış')).toBeInTheDocument();
    expect(screen.getByLabelText('Okunmadı')).toBeInTheDocument();

    // Expanding unread #3 automatically marks it read
    fireEvent.click(screen.getByRole('button', { name: /#3.*Re: Plovdiv Steel Hangar Inquiry/i }));
    expect(screen.queryByText('1 okunmamış')).not.toBeInTheDocument();

    // User can toggle it right back to unread
    fireEvent.click(screen.getByLabelText('#3 numaralı e-postayı okunmadı olarak işaretle'));
    expect(screen.getByText('1 okunmamış')).toBeInTheDocument();

    // And clear all with Tümünü Okundu Yap
    fireEvent.click(
      screen.getByLabelText('Bu müşterideki tüm gelen e-postaları okundu olarak işaretle'),
    );
    expect(screen.queryByText('1 okunmamış')).not.toBeInTheDocument();
  });

  it('counts unread inbound emails only for active customers respecting watermark and manual overrides', () => {
    const nowMs = Date.parse('2026-12-23T12:00:00.000Z');
    // eml_1 (cus_a, Dec 20), eml_3 (cus_a, Dec 22), eml_other_customer (cus_b, deleted/inactive)
    expect(countTotalUnreadCustomerEmails([customerA], sampleEmails, {}, [], [], nowMs)).toBe(2);
    expect(
      countTotalUnreadCustomerEmails(
        [customerA],
        sampleEmails,
        { cus_a: '2026-12-21T00:00:00.000Z' },
        [],
        [],
        nowMs,
      ),
    ).toBe(1);
    expect(
      countTotalUnreadCustomerEmails(
        [customerA],
        sampleEmails,
        { cus_a: '2026-12-23T00:00:00.000Z' },
        [],
        ['eml_1'],
        nowMs,
      ),
    ).toBe(1);
    expect(
      countTotalUnreadCustomerEmails([customerA], sampleEmails, {}, ['eml_1', 'eml_3'], [], nowMs),
    ).toBe(0);
  });

  it('treats emails already read in Gmail as read unless manually marked unread', () => {
    const nowMs = Date.parse('2026-12-23T12:00:00.000Z');
    const gmailReadEmails = sampleEmails.map((em) =>
      em.id === 'eml_1' ? { ...em, gmailRead: true } : em,
    );
    expect(countTotalUnreadCustomerEmails([customerA], gmailReadEmails, {}, [], [], nowMs)).toBe(1);
    expect(
      countTotalUnreadCustomerEmails([customerA], gmailReadEmails, {}, [], ['eml_1'], nowMs),
    ).toBe(2);
  });

  it('keeps only one email expanded at a time (accordion behavior)', () => {
    render(<CustomerMailboxPanel customer={customerA} />);

    const row3Btn = screen.getByRole('button', { name: /#3.*Re: Plovdiv Steel Hangar Inquiry/i });
    const row2Btn = screen.getByRole('button', { name: /#2.*Re: Plovdiv Steel Hangar Inquiry/i });

    fireEvent.click(row3Btn);
    expect(row3Btn).toHaveAttribute('aria-expanded', 'true');
    expect(row2Btn).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.getByText('Thank you, can we revise the roof slope to 25 degrees?'),
    ).toBeInTheDocument();

    fireEvent.click(row2Btn);
    expect(row2Btn).toHaveAttribute('aria-expanded', 'true');
    expect(row3Btn).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.getByText('Dear Miroslav, please find our initial offer attached.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Thank you, can we revise the roof slope to 25 degrees?'),
    ).not.toBeInTheDocument();

    fireEvent.click(row2Btn);
    expect(row2Btn).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.queryByText('Dear Miroslav, please find our initial offer attached.'),
    ).not.toBeInTheDocument();
  });

  it('supports Gmail-style multi-select, bulk read/unread toggle, and confirmed delete', async () => {
    const deleteCustomerEmails = vi.fn().mockResolvedValue(2);
    useCrmStore.setState({
      emailReadAtByCustomer: {},
      emailReadIds: ['eml_1'],
      emailUnreadIds: ['eml_3'],
      deleteCustomerEmails,
    });

    render(<CustomerMailboxPanel customer={customerA} />);

    // Read vs unread distinction
    expect(screen.getByTestId('customer-email-card-3')).toHaveAttribute('data-read', 'false');
    expect(screen.getByTestId('customer-email-card-1')).toHaveAttribute('data-read', 'true');

    // Select #3 and #1 without expanding either
    fireEvent.click(screen.getByLabelText('#3 numaralı e-postayı seç'));
    fireEvent.click(screen.getByLabelText('#1 numaralı e-postayı seç'));
    expect(screen.getByText('2 seçildi')).toBeInTheDocument();
    expect(
      screen.queryByText('Thank you, can we revise the roof slope to 25 degrees?'),
    ).not.toBeInTheDocument();

    // Mark selected inbound emails as read
    fireEvent.click(screen.getByLabelText('Seçili gelen e-postaları okundu olarak işaretle'));
    expect(screen.getByTestId('customer-email-card-3')).toHaveAttribute('data-read', 'true');

    // Delete with confirmation
    fireEvent.click(screen.getByLabelText('Seçili müşteri e-postalarını sil'));
    expect(screen.getByText('2 e-posta silinsin mi?')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Seçili müşteri e-postalarını silmeyi onayla'));
    await waitFor(() => {
      expect(deleteCustomerEmails).toHaveBeenCalledWith(['eml_3', 'eml_1']);
    });
  });

  it('keeps single-row delete confirmation isolated from bulk selection', async () => {
    const deleteCustomerEmails = vi.fn().mockResolvedValue(1);
    useCrmStore.setState({ deleteCustomerEmails });

    render(<CustomerMailboxPanel customer={customerA} />);

    // Check #1 in bulk selection, then expand #3 and click its single delete button
    fireEvent.click(screen.getByLabelText('#1 numaralı e-postayı seç'));
    expect(screen.getByText('1 seçildi')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /#3.*Re: Plovdiv Steel Hangar Inquiry/i }));
    fireEvent.click(screen.getByLabelText('#3 numaralı e-postayı sil'));

    // Top bulk bar must NOT show bulk confirmation for #1
    expect(screen.queryByText('1 e-posta silinsin mi?')).not.toBeInTheDocument();
    expect(screen.getByText('Silinsin mi?')).toBeInTheDocument();

    // Confirming the inline prompt deletes #3, not selected #1
    const confirmRowBtn = screen.getByText('Silinsin mi?').closest('div')!.querySelector('button')!;
    fireEvent.click(confirmRowBtn);
    await waitFor(() => {
      expect(deleteCustomerEmails).toHaveBeenCalledWith(['eml_3']);
    });
  });
});
