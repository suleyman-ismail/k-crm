import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCrmStore } from '@/store/useCrmStore';
import { InboundEmailInboxModal, InboundEmailInboxPage } from './InboundEmailInboxModal';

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

const samplePendingEmail = {
  id: 'inb_pending_1',
  gmailMessageId: 'gm_1',
  threadId: 'th_1',
  fromName: 'Kristine Faberová',
  fromEmail: 'kristine@jk90.cz',
  toEmail: 'export@kadnargroup.com',
  subject: 'Pergola & Panel Layout Inquiry',
  snippet: 'Hello Kadnar Group, please check our attached layout PDF and DWG.',
  attachments: [
    {
      index: 0,
      fileName: 'jk90_layout.pdf',
      mimeType: 'application/pdf',
      fileSize: 245000,
      supported: true,
    },
    {
      index: 1,
      fileName: 'jk90_section.dwg',
      mimeType: 'application/octet-stream',
      fileSize: 512000,
      supported: true,
    },
  ],
  status: 'pending' as const,
  matchedCustomerId: '',
  receivedAt: '2026-12-22T12:15:00.000Z',
  processedAt: '2026-12-22T12:15:05.000Z',
};

describe('InboundEmailInboxModal', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useCrmStore.setState({
      inboundInboxOpen: true,
      inboundSyncing: false,
      inboundReadIds: [],
      user: adminUser,
      users: [adminUser],
      customers: [
        {
          id: 'cus_existing',
          companyName: 'WMG Construction',
          contactName: 'Miroslav Georgiev',
          phone: '+359888111222',
          email: 'office@wmg.bg',
          country: 'Bulgaristan',
          city: 'Plovdiv',
          address: '',
          productGroup: 'light_steel',
          stage: 'quote_preparing',
          rejectionReason: '',
          includesInstallation: false,
          tags: [],
          assignedTo: 'usr_admin',
          driveFolderId: '',
          driveFolderUrl: '',
          createdBy: 'usr_admin',
          createdAt: '2026-12-20T10:00:00.000Z',
          updatedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
      inboundEmails: [samplePendingEmail],
    });
  });

  it('renders pending candidate emails with attachment chips and approves into a new customer', async () => {
    const approveInboundEmail = vi.fn().mockResolvedValue({
      inboundEmail: { ...samplePendingEmail, status: 'approved', matchedCustomerId: 'cus_new' },
      customer: {
        id: 'cus_new',
        companyName: 'JK90',
        contactName: 'Kristine Faberová',
        phone: '',
        email: 'kristine@jk90.cz',
        country: 'Çekya',
        city: '',
        address: '',
        productGroup: 'prefab_materials',
        stage: 'new_lead',
        rejectionReason: '',
        includesInstallation: false,
        assignedTo: 'usr_admin',
        driveFolderId: 'fld_1',
        driveFolderUrl: '',
        createdBy: 'usr_admin',
        createdAt: '2026-12-22T12:20:00.000Z',
        updatedAt: '2026-12-22T12:20:00.000Z',
      },
      savedItems: [
        {
          id: 'wrk_note',
          customerId: 'cus_new',
          bucket: 'note',
          title: '📩 Gelen E-posta: Pergola & Panel Layout Inquiry',
          content: 'Hello',
          color: 'ice',
          pinned: false,
          fileName: '',
          mimeType: '',
          fileSize: 0,
          driveFileId: '',
          driveUrl: '',
          versionLabel: '',
          createdBy: 'usr_admin',
          createdAt: '2026-12-22T12:20:00.000Z',
          updatedAt: '2026-12-22T12:20:00.000Z',
        },
        {
          id: 'wrk_file',
          customerId: 'cus_new',
          bucket: 'client_file',
          title: 'jk90_layout.pdf',
          content: '',
          color: 'ice',
          pinned: false,
          fileName: 'jk90_layout.pdf',
          mimeType: 'application/pdf',
          fileSize: 245000,
          driveFileId: 'drv_1',
          driveUrl: '',
          versionLabel: '',
          createdBy: 'usr_admin',
          createdAt: '2026-12-22T12:20:00.000Z',
          updatedAt: '2026-12-22T12:20:00.000Z',
        },
      ],
    });
    const openCustomer = vi.fn();
    useCrmStore.setState({ approveInboundEmail, openCustomer });

    render(<InboundEmailInboxModal />);

    // Collapsed by default: subject visible, body & attachments hidden until clicked
    expect(screen.getByText('Pergola & Panel Layout Inquiry')).toBeInTheDocument();
    expect(screen.queryByText(/please check our attached layout/i)).not.toBeInTheDocument();
    expect(screen.queryByText('jk90_layout.pdf')).not.toBeInTheDocument();

    // Expand mail row (also auto-marks as read)
    const rowToggle = screen.getByRole('button', { name: /Pergola & Panel Layout Inquiry/i });
    expect(rowToggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(rowToggle);
    expect(rowToggle).toHaveAttribute('aria-expanded', 'true');
    expect(useCrmStore.getState().inboundReadIds).toContain('inb_pending_1');

    expect(screen.getByText('jk90_layout.pdf')).toBeInTheDocument();
    expect(screen.getByText('jk90_section.dwg')).toBeInTheDocument();

    fireEvent.click(
      screen.getByLabelText('kristine@jk90.cz adresini yeni müşteri olarak ekle'),
    );

    // Smart TLD + domain guesses pre-populated
    expect(screen.getByLabelText('Firma veya müşteri adı')).toHaveValue('JK90');
    expect(screen.getByLabelText('Müşteri ülkesi')).toHaveValue('Çekya');

    fireEvent.click(screen.getByText('Onayla & Müşteri Kartını Aç'));

    await waitFor(() => {
      expect(approveInboundEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'inb_pending_1',
          companyName: 'JK90',
          country: 'Çekya',
        }),
      );
      expect(openCustomer).toHaveBeenCalledWith('cus_new', false, 'emails');
    });
  });

  it('links a pending email and its attachments to an existing customer', async () => {
    const linkInboundEmail = vi.fn().mockResolvedValue({
      inboundEmail: {
        ...samplePendingEmail,
        status: 'linked',
        matchedCustomerId: 'cus_existing',
      },
      savedItems: [
        {
          id: 'wrk_file',
          customerId: 'cus_existing',
          bucket: 'client_file',
          title: 'jk90_layout.pdf',
          content: '',
          color: 'ice',
          pinned: false,
          fileName: 'jk90_layout.pdf',
          mimeType: 'application/pdf',
          fileSize: 245000,
          driveFileId: 'drv_1',
          driveUrl: '',
          versionLabel: '',
          createdBy: 'usr_admin',
          createdAt: '2026-12-22T12:20:00.000Z',
          updatedAt: '2026-12-22T12:20:00.000Z',
        },
      ],
    });
    const openCustomer = vi.fn();
    useCrmStore.setState({ linkInboundEmail, openCustomer });

    render(<InboundEmailInboxModal />);

    fireEvent.click(screen.getByRole('button', { name: /Pergola & Panel Layout Inquiry/i }));
    fireEvent.click(
      screen.getByLabelText('kristine@jk90.cz e-postasını mevcut bir müşteriye bağla'),
    );
    fireEvent.click(screen.getByText('Seçili Müşteriye Aktar'));

    await waitFor(() => {
      expect(linkInboundEmail).toHaveBeenCalledWith('inb_pending_1', 'cus_existing');
      expect(openCustomer).toHaveBeenCalledWith('cus_existing', false, 'emails');
    });
  });

  it('clears targetCustomerId and disables transfer when search matches 0 customers', () => {
    const linkInboundEmail = vi.fn();
    useCrmStore.setState({ linkInboundEmail });

    render(<InboundEmailInboxModal />);

    fireEvent.click(screen.getByRole('button', { name: /Pergola & Panel Layout Inquiry/i }));
    fireEvent.click(
      screen.getByLabelText('kristine@jk90.cz e-postasını mevcut bir müşteriye bağla'),
    );

    const searchInput = screen.getByLabelText('Bağlanacak müşteriyi ara');
    const selectEl = screen.getByLabelText('Aktarılacak müşteri') as HTMLSelectElement;
    const transferBtn = screen.getByRole('button', { name: /Seçili Müşteriye Aktar/i });

    expect(selectEl.value).toBe('cus_existing');
    expect(transferBtn).not.toBeDisabled();

    fireEvent.change(searchInput, { target: { value: 'olmayan-firma-xyz' } });

    expect(selectEl.value).toBe('');
    expect(selectEl).toBeDisabled();
    expect(screen.getByText('Eşleşen müşteri bulunamadı')).toBeInTheDocument();
    expect(transferBtn).toBeDisabled();

    fireEvent.submit(transferBtn.closest('form')!);
    expect(linkInboundEmail).not.toHaveBeenCalled();

    // Re-matching restores selection cleanly (including city match)
    fireEvent.change(searchInput, { target: { value: 'Plovdiv' } });
    expect(selectEl.value).toBe('cus_existing');
    expect(selectEl).not.toBeDisabled();
    expect(transferBtn).not.toBeDisabled();
  });

  it('hides write controls for VIEWER role', () => {
    useCrmStore.setState({
      user: {
        ...adminUser,
        role: 'VIEWER',
        canViewCosts: false,
      },
    });

    render(<InboundEmailInboxModal />);

    expect(screen.getByText('Pergola & Panel Layout Inquiry')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Pergola & Panel Layout Inquiry/i }));
    expect(
      screen.queryByLabelText('kristine@jk90.cz adresini yeni müşteri olarak ekle'),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Gelen e-postaları şimdi tara')).not.toBeInTheDocument();
  });

  it('separates spam candidates into the Spam tab and supports one-click Spam Değil rescue', async () => {
    const markEmailNotSpam = vi.fn().mockResolvedValue(undefined);
    useCrmStore.setState({
      markEmailNotSpam,
      inboundEmails: [
        ...useCrmStore.getState().inboundEmails,
        {
          id: 'inb_spam_1',
          gmailMessageId: 'gm_spam_1',
          threadId: 'th_spam_1',
          fromName: 'New Lead',
          fromEmail: 'lead@spamtest.example',
          toEmail: 'export@kadnargroup.com',
          subject: 'Container quote request (spam)',
          snippet: 'Need 5 flat-pack containers.',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-22T15:00:00.000Z',
          processedAt: '2026-12-22T15:00:05.000Z',
          isSpam: true,
        },
      ],
    });

    render(<InboundEmailInboxModal />);

    // Spam item does NOT pollute the normal Onay Bekleyenler tab
    expect(screen.queryByText('Container quote request (spam)')).not.toBeInTheDocument();

    // Switch to Spama Düşen Mailler tab
    fireEvent.click(screen.getByRole('tab', { name: /Spama Düşen Mailler/i }));
    expect(screen.getByRole('heading', { name: 'Spama Düşen Mailler' })).toBeInTheDocument();
    expect(screen.getByText('Container quote request (spam)')).toBeInTheDocument();

    // Expand collapsed row before acting
    fireEvent.click(screen.getByRole('button', { name: /Container quote request \(spam\)/i }));

    // Mark as not spam
    fireEvent.click(screen.getByLabelText('lead@spamtest.example adresini spam değil olarak işaretle'));
    await waitFor(() => {
      expect(markEmailNotSpam).toHaveBeenCalledWith('candidate', 'inb_spam_1');
    });
  });

  it('separates supplier emails into the Tedarikçi tab with badge while keeping actions available', () => {
    useCrmStore.setState({
      inboundEmails: [
        ...useCrmStore.getState().inboundEmails,
        {
          id: 'inb_sup_1',
          gmailMessageId: 'gm_sup_1',
          threadId: 'th_sup_1',
          fromName: 'Luna Zhao | Unionalum',
          fromEmail: 'luna@unionalum.com',
          toEmail: 'export@kadnargroup.com',
          subject: '6063-T6 aluminium profiles for Kadnar’s pergola systems',
          snippet: 'A Chinese manufacturer specialising in custom extrusions and supporting your production.',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-22T06:30:00.000Z',
          processedAt: '2026-12-22T06:30:05.000Z',
        },
      ],
    });

    render(<InboundEmailInboxModal />);

    // Supplier pitch is NOT in Onay Bekleyenler
    expect(
      screen.queryByText('6063-T6 aluminium profiles for Kadnar’s pergola systems'),
    ).not.toBeInTheDocument();

    // Switch to Tedarikçi tab
    fireEvent.click(screen.getByRole('tab', { name: /Tedarikçi/i }));
    expect(
      screen.getByText('6063-T6 aluminium profiles for Kadnar’s pergola systems'),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', {
        name: /6063-T6 aluminium profiles for Kadnar’s pergola systems/i,
      }),
    );
    expect(
      screen.getByLabelText('luna@unionalum.com adresini yeni müşteri olarak ekle'),
    ).toBeInTheDocument();
  });

  it('shows Genel Mailler title, triggers rematch, and displays suggested existing customer match', async () => {
    const rematchInboundEmails = vi.fn().mockResolvedValue({ matchedCount: 1 });
    const linkInboundEmail = vi.fn().mockResolvedValue({});
    useCrmStore.setState({
      rematchInboundEmails,
      linkInboundEmail,
      customers: [
        {
          id: 'cus_reway',
          companyName: 'REWAY GmbH',
          contactName: 'Elies',
          phone: '',
          email: 'elies@reway.de',
          country: 'Almanya',
          city: 'Berlin',
          address: '',
          productGroup: 'prefab_materials',
          stage: 'quote_sent',
          rejectionReason: '',
          includesInstallation: false,
          assignedTo: 'usr_1',
          driveFolderId: '',
          driveFolderUrl: '',
          createdBy: 'usr_1',
          createdAt: '2026-12-01T10:00:00.000Z',
          updatedAt: '2026-12-01T10:00:00.000Z',
        },
      ],
      inboundEmails: [
        {
          id: 'inb_colleague',
          gmailMessageId: 'gm_col_1',
          threadId: 'th_col_1',
          fromName: 'Finance',
          fromEmail: 'finance@reway.de',
          toEmail: 'export@kadnargroup.com',
          subject: 'RE: Payment confirmation',
          snippet: 'Hello from REWAY finance.',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-23T10:00:00.000Z',
          processedAt: '2026-12-23T10:00:05.000Z',
        },
      ],
    });

    render(<InboundEmailInboxModal />);
    expect(screen.getByRole('heading', { name: 'Genel Mailler' })).toBeInTheDocument();
    const pendingTab = screen.getByRole('tab', { name: /Onay Bekleyenler/i });
    expect(pendingTab).toHaveAttribute('aria-controls', 'modal-inbound-panel');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', pendingTab.id);

    // Compact row shows match badge; expand to see detailed match banner & link button
    expect(screen.getByText('Eşleşme')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /RE: Payment confirmation/i }));
    expect(screen.getByText(/aynı şirket alan adı/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Bekleyen mailleri mevcut müşterilerle otomatik eşleştir' }),
    );
    await waitFor(() => expect(rematchInboundEmails).toHaveBeenCalledTimes(1));

    fireEvent.click(
      screen.getByRole('button', { name: 'finance@reway.de mailini REWAY GmbH müşterisine bağla' }),
    );
    await waitFor(() => expect(linkInboundEmail).toHaveBeenCalledWith('inb_colleague', 'cus_reway'));
    expect(screen.queryByText('Yeni Müşteri')).not.toBeInTheDocument();
  });

  it('auto-marks unread email as read on expand, supports manual Okunmadı toggle, Tümünü Okundu Yap, and compact history', () => {
    window.localStorage.clear();
    useCrmStore.setState({
      inboundReadIds: [],
      customers: [
        {
          id: 'cus_hist',
          companyName: 'History Corp',
          contactName: 'Anna',
          phone: '',
          email: 'anna@history.de',
          country: 'Almanya',
          city: 'Köln',
          address: '',
          productGroup: 'prefab_materials',
          stage: 'new_lead',
          rejectionReason: '',
          includesInstallation: false,
          assignedTo: 'usr_admin',
          driveFolderId: '',
          driveFolderUrl: '',
          createdBy: 'usr_admin',
          createdAt: '2026-12-01T10:00:00.000Z',
          updatedAt: '2026-12-01T10:00:00.000Z',
        },
      ],
      inboundEmails: [
        {
          id: 'inb_new_lead',
          gmailMessageId: 'gm_new_1',
          threadId: 'th_new_1',
          fromName: 'Mark',
          fromEmail: 'mark@newbuyer.nl',
          toEmail: 'export@kadnargroup.com',
          subject: 'Need quote for 5 containers',
          snippet: 'Please quote 5 flat-pack units.',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-23T12:00:00.000Z',
          processedAt: '2026-12-23T12:00:05.000Z',
        },
        {
          id: 'inb_hist_1',
          gmailMessageId: 'gm_hist_1',
          threadId: 'th_hist_1',
          fromName: 'Anna',
          fromEmail: 'anna@history.de',
          toEmail: 'export@kadnargroup.com',
          subject: 'Archive inquiry subject',
          snippet: 'Archived message body details.',
          attachments: [],
          status: 'matched',
          matchedCustomerId: 'cus_hist',
          receivedAt: '2026-12-20T09:00:00.000Z',
          processedAt: '2026-12-20T09:05:00.000Z',
        },
      ],
    });

    render(<InboundEmailInboxModal />);
    expect(screen.getByText('Yeni Müşteri')).toBeInTheDocument();
    expect(screen.getByLabelText('Okunmadı')).toBeInTheDocument();

    // Expanding unread row automatically marks it as read
    fireEvent.click(screen.getByRole('button', { name: /Need quote for 5 containers/i }));
    expect(screen.queryByLabelText('Okunmadı')).not.toBeInTheDocument();
    expect(screen.getByText('Please quote 5 flat-pack units.')).toBeInTheDocument();

    // Manual toggle back to Okunmadı works
    fireEvent.click(screen.getByLabelText('mark@newbuyer.nl mailini okunmadı olarak işaretle'));
    expect(screen.getByLabelText('Okunmadı')).toBeInTheDocument();

    // Tümünü Okundu Yap clears unread state in active tab
    fireEvent.click(
      screen.getByRole('button', { name: 'Bu sekmedeki tüm e-postaları okundu olarak işaretle' }),
    );
    expect(screen.queryByLabelText('Okunmadı')).not.toBeInTheDocument();
    expect(useCrmStore.getState().inboundReadIds).toContain('inb_new_lead');

    // History tab rows start collapsed and expand cleanly on click
    fireEvent.click(screen.getByRole('tab', { name: /Eşleşen & Arşiv/i }));
    expect(screen.getByText('Archive inquiry subject')).toBeInTheDocument();
    expect(screen.queryByText('Archived message body details.')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Archive inquiry subject/i }));
    expect(screen.getByText('Archived message body details.')).toBeInTheDocument();
  });

  it('uses distinct mode-prefixed DOM IDs when page and modal shells are mounted simultaneously', () => {
    render(
      <>
        <InboundEmailInboxPage />
        <InboundEmailInboxModal />
      </>,
    );

    expect(document.getElementById('page-inbound-tab-pending')).toBeInTheDocument();
    expect(document.getElementById('page-inbound-panel')).toBeInTheDocument();
    expect(document.getElementById('modal-inbound-tab-pending')).toBeInTheDocument();
    expect(document.getElementById('modal-inbound-panel')).toBeInTheDocument();

    // Expand both shells on the same item to prove item panel IDs do not collide
    const toggles = screen.getAllByRole('button', { name: /Pergola & Panel Layout Inquiry/i });
    fireEvent.click(toggles[0]);
    fireEvent.click(toggles[1]);
    expect(document.getElementById('page-inbound-item-inb_pending_1')).toBeInTheDocument();
    expect(document.getElementById('modal-inbound-item-inb_pending_1')).toBeInTheDocument();

    const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps only one email expanded at a time in pending and history tabs and closes stale inline forms', () => {
    useCrmStore.setState({
      inboundReadIds: [],
      inboundEmails: [
        {
          id: 'inb_p1',
          gmailMessageId: 'gm_p1',
          threadId: 'th_p1',
          fromName: 'Lead One',
          fromEmail: 'one@alpha.de',
          toEmail: 'export@kadnargroup.com',
          subject: 'First Pending Quote',
          snippet: 'First pending body text.',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-23T11:00:00.000Z',
          processedAt: '2026-12-23T11:00:05.000Z',
        },
        {
          id: 'inb_p2',
          gmailMessageId: 'gm_p2',
          threadId: 'th_p2',
          fromName: 'Lead Two',
          fromEmail: 'two@beta.fr',
          toEmail: 'export@kadnargroup.com',
          subject: 'Second Pending Quote',
          snippet: 'Second pending body text.',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-23T10:00:00.000Z',
          processedAt: '2026-12-23T10:00:05.000Z',
        },
        {
          id: 'inb_h1',
          gmailMessageId: 'gm_h1',
          threadId: 'th_h1',
          fromName: 'Hist One',
          fromEmail: 'h1@gamma.de',
          toEmail: 'export@kadnargroup.com',
          subject: 'First Archived Mail',
          snippet: 'First archived body text.',
          attachments: [],
          status: 'dismissed',
          matchedCustomerId: '',
          receivedAt: '2026-12-20T11:00:00.000Z',
          processedAt: '2026-12-20T11:05:00.000Z',
        },
        {
          id: 'inb_h2',
          gmailMessageId: 'gm_h2',
          threadId: 'th_h2',
          fromName: 'Hist Two',
          fromEmail: 'h2@delta.de',
          toEmail: 'export@kadnargroup.com',
          subject: 'Second Archived Mail',
          snippet: 'Second archived body text.',
          attachments: [],
          status: 'dismissed',
          matchedCustomerId: '',
          receivedAt: '2026-12-19T11:00:00.000Z',
          processedAt: '2026-12-19T11:05:00.000Z',
        },
      ],
    });

    render(<InboundEmailInboxModal />);

    const p1Toggle = screen.getByRole('button', { name: /First Pending Quote/i });
    const p2Toggle = screen.getByRole('button', { name: /Second Pending Quote/i });

    fireEvent.click(p1Toggle);
    expect(p1Toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('First pending body text.')).toBeInTheDocument();

    // Open inline approve form on item 1
    fireEvent.click(screen.getByLabelText('one@alpha.de adresini yeni müşteri olarak ekle'));
    expect(screen.getByLabelText('Firma veya müşteri adı')).toBeInTheDocument();

    // Opening item 2 collapses item 1 and clears its inline form
    fireEvent.click(p2Toggle);
    expect(p1Toggle).toHaveAttribute('aria-expanded', 'false');
    expect(p2Toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByText('First pending body text.')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Firma veya müşteri adı')).not.toBeInTheDocument();
    expect(screen.getByText('Second pending body text.')).toBeInTheDocument();

    // Clicking item 2 again closes it
    fireEvent.click(p2Toggle);
    expect(p2Toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Second pending body text.')).not.toBeInTheDocument();

    // History tab enforces the same single-open accordion
    fireEvent.click(screen.getByRole('tab', { name: /Eşleşen & Arşiv/i }));
    const h1Toggle = screen.getByRole('button', { name: /First Archived Mail/i });
    const h2Toggle = screen.getByRole('button', { name: /Second Archived Mail/i });

    fireEvent.click(h1Toggle);
    expect(h1Toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('First archived body text.')).toBeInTheDocument();

    fireEvent.click(h2Toggle);
    expect(h1Toggle).toHaveAttribute('aria-expanded', 'false');
    expect(h2Toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByText('First archived body text.')).not.toBeInTheDocument();
    expect(screen.getByText('Second archived body text.')).toBeInTheDocument();
  });

  it('supports Gmail-style multi-select, bulk read/unread toggle, and confirmed delete', async () => {
    const deleteInboundEmails = vi.fn().mockResolvedValue(2);
    useCrmStore.setState({
      deleteInboundEmails,
      inboundReadIds: [],
      inboundEmails: [
        {
          id: 'inb_m1',
          gmailMessageId: 'gm_m1',
          threadId: 'th_m1',
          fromName: 'Lead One',
          fromEmail: 'one@example.com',
          toEmail: 'export@kadnargroup.com',
          subject: 'First Inquiry Subject',
          snippet: 'First inquiry body.',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-23T12:00:00.000Z',
          processedAt: '2026-12-23T12:00:05.000Z',
        },
        {
          id: 'inb_m2',
          gmailMessageId: 'gm_m2',
          threadId: 'th_m2',
          fromName: 'Lead Two',
          fromEmail: 'two@example.com',
          toEmail: 'export@kadnargroup.com',
          subject: 'Second Inquiry Subject',
          snippet: 'Second inquiry body.',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-23T11:00:00.000Z',
          processedAt: '2026-12-23T11:00:05.000Z',
        },
      ],
    });

    render(<InboundEmailInboxModal />);

    expect(screen.getByTestId('inbound-email-row-inb_m1')).toHaveAttribute('data-read', 'false');
    expect(screen.getByTestId('inbound-email-row-inb_m2')).toHaveAttribute('data-read', 'false');

    // Select all via bulk toolbar checkbox
    fireEvent.click(screen.getByLabelText('Bu sekmedeki tüm e-postaları seç'));
    expect(screen.getByText('2 seçildi')).toBeInTheDocument();

    // Mark selected read, then unread
    fireEvent.click(screen.getByLabelText('Seçili e-postaları okundu olarak işaretle'));
    expect(screen.getByTestId('inbound-email-row-inb_m1')).toHaveAttribute('data-read', 'true');
    expect(screen.getByTestId('inbound-email-row-inb_m2')).toHaveAttribute('data-read', 'true');

    fireEvent.click(screen.getByLabelText('Seçili e-postaları okunmadı olarak işaretle'));
    expect(screen.getByTestId('inbound-email-row-inb_m1')).toHaveAttribute('data-read', 'false');

    // Bulk delete with confirmation
    fireEvent.click(screen.getByLabelText('Seçili e-postaları sil'));
    expect(screen.getByText('2 e-posta silinsin mi?')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Seçili e-postaları kalıcı olarak silmeyi onayla'));
    await waitFor(() => {
      expect(deleteInboundEmails).toHaveBeenCalledWith(['inb_m1', 'inb_m2']);
    });
  });

  it('keeps single-row delete confirmation isolated from bulk selection', async () => {
    const deleteInboundEmails = vi.fn().mockResolvedValue(1);
    useCrmStore.setState({
      deleteInboundEmails,
      inboundReadIds: [],
      inboundEmails: [
        {
          id: 'inb_a',
          gmailMessageId: 'gm_a',
          threadId: 'th_a',
          fromName: 'Lead A',
          fromEmail: 'a@example.com',
          toEmail: 'export@kadnargroup.com',
          subject: 'Mail A Subject',
          snippet: 'Mail A body.',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-23T12:00:00.000Z',
          processedAt: '2026-12-23T12:00:05.000Z',
        },
        {
          id: 'inb_b',
          gmailMessageId: 'gm_b',
          threadId: 'th_b',
          fromName: 'Lead B',
          fromEmail: 'b@example.com',
          toEmail: 'export@kadnargroup.com',
          subject: 'Mail B Subject',
          snippet: 'Mail B body.',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-23T11:00:00.000Z',
          processedAt: '2026-12-23T11:00:05.000Z',
        },
      ],
    });

    render(<InboundEmailInboxModal />);

    fireEvent.click(screen.getByLabelText('Mail A Subject e-postasını seç'));
    expect(screen.getByText('1 seçildi')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mail B Subject/i }));
    fireEvent.click(screen.getByLabelText('b@example.com e-postasını sil'));

    // Top bulk bar must NOT show bulk confirmation for A
    expect(screen.queryByText('1 e-posta silinsin mi?')).not.toBeInTheDocument();
    expect(screen.getByText('Silinsin mi?')).toBeInTheDocument();

    const confirmRowBtn = screen.getByText('Silinsin mi?').closest('div')!.querySelector('button')!;
    fireEvent.click(confirmRowBtn);
    await waitFor(() => {
      expect(deleteInboundEmails).toHaveBeenCalledWith(['inb_b']);
    });
  });
});
