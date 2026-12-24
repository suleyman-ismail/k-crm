import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerEmailModal } from './CustomerEmailModal';
import { crmApi } from '@/data/apiClient';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer, WorkspaceItem } from '@/types/crm';

const mockCustomer: Customer = {
  id: 'cus_mail_1',
  companyName: 'Berlin Modular GmbH',
  contactName: 'Hans Weber',
  phone: '+49 170 5550199',
  email: 'hans@berlinmodular.de',
  country: 'Almanya',
  city: 'Berlin',
  address: '',
  productGroup: 'flatpack_container',
  stage: 'quote_preparing',
  rejectionReason: '',
  includesInstallation: false,
  assignedTo: 'usr_1',
  driveFolderId: 'fld_1',
  driveFolderUrl: 'https://drive.google.com/drive/folders/fld_1',
  createdBy: 'usr_1',
  createdAt: '2026-12-21T10:00:00.000Z',
  updatedAt: '2026-12-21T10:00:00.000Z',
};

const mockDriveItem: WorkspaceItem = {
  id: 'wrk_doc_1',
  customerId: 'cus_mail_1',
  bucket: 'our_doc',
  title: 'Kadnar_Offer_v1.pdf',
  content: '',
  color: 'white',
  pinned: false,
  fileName: 'Kadnar_Offer_v1.pdf',
  mimeType: 'application/pdf',
  fileSize: 256_000,
  driveFileId: 'drv_offer_1',
  driveUrl: 'https://drive.google.com/file/d/drv_offer_1/view',
  versionLabel: 'v1',
  createdBy: 'usr_1',
  createdAt: '2026-12-21T10:05:00.000Z',
  updatedAt: '2026-12-21T10:05:00.000Z',
};

describe('CustomerEmailModal', () => {
  const sendCustomerEmailSpy = vi.fn();

  beforeEach(() => {
    sendCustomerEmailSpy.mockReset();
    sendCustomerEmailSpy.mockResolvedValue({
      sentAt: '2026-12-22T00:00:00.000Z',
      from: 'export@kadnargroup.com',
      to: 'hans@berlinmodular.de',
      cc: '',
      subject: 'Kadnar Group — Quotation for Berlin Modular GmbH',
      attachmentNames: ['Kadnar_Offer_v1.pdf'],
      remainingQuota: 99,
    });

    vi.spyOn(crmApi, 'getEmailSenderInfo').mockResolvedValue({
      senders: ['export@kadnargroup.com', 'owner@gmail.com'],
      defaultFrom: 'export@kadnargroup.com',
      accountEmail: 'owner@gmail.com',
      remainingQuota: 100,
      gmailAvailable: true,
      gmailWarning: '',
      defaultSenderName: 'Kadnar Group',
      actorEmail: 'export@kadnargroup.com',
    });

    useCrmStore.setState({
      user: {
        id: 'usr_1',
        username: 'admin',
        fullName: 'Süleyman İsmail',
        email: 'export@kadnargroup.com',
        role: 'SUPER_ADMIN',
        canViewCosts: true,
        active: true,
        createdAt: '2026-12-20T00:00:00.000Z',
      },
      workspaceItems: [mockDriveItem],
      sendCustomerEmail: sendCustomerEmailSpy,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('loads kadnargroup alias, preselects initial Drive file, and sends email', async () => {
    const onClose = vi.fn();
    render(
      <CustomerEmailModal
        open
        customer={mockCustomer}
        initialAttachmentId="wrk_doc_1"
        onClose={onClose}
      />,
    );

    const senderSelect = await screen.findByLabelText('Gönderici e-posta adresi');
    expect((senderSelect as HTMLSelectElement).value).toBe('export@kadnargroup.com');
    expect(screen.getByText('Bugün kalan: 100')).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /E-postayı Gönder \(1 ek\)/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(sendCustomerEmailSpy).toHaveBeenCalledTimes(1);
    });

    expect(sendCustomerEmailSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        customerId: 'cus_mail_1',
        to: 'hans@berlinmodular.de',
        from: 'export@kadnargroup.com',
        workspaceItemIds: ['wrk_doc_1'],
        logAsNote: false,
      }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('switches to Turkish quote template and validates invalid recipient addresses', async () => {
    render(<CustomerEmailModal open customer={mockCustomer} onClose={vi.fn()} />);

    await screen.findByLabelText('Gönderici e-posta adresi');
    fireEvent.click(screen.getByRole('button', { name: 'TR: Teklif Gönderimi' }));

    const subjectInput = screen.getByLabelText('Konu') as HTMLInputElement;
    expect(subjectInput.value).toContain('Proje Teklifi');

    const toInput = screen.getByLabelText('Alıcı (Kime)');
    fireEvent.change(toInput, { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: /E-postayı Gönder/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Geçerli bir/i);
    expect(sendCustomerEmailSpy).not.toHaveBeenCalled();
  });

  it('preserves user draft when background sync updates workspaceItems while modal is open', async () => {
    render(<CustomerEmailModal open customer={mockCustomer} onClose={vi.fn()} />);

    await screen.findByLabelText('Gönderici e-posta adresi');
    const subjectInput = screen.getByLabelText('Konu') as HTMLInputElement;
    fireEvent.change(subjectInput, { target: { value: 'Özel Taslak Konusu' } });

    useCrmStore.setState({
      workspaceItems: [
        mockDriveItem,
        {
          ...mockDriveItem,
          id: 'wrk_doc_2',
          title: 'Yeni_Senkron_Belge.pdf',
          fileName: 'Yeni_Senkron_Belge.pdf',
          driveFileId: 'drv_offer_2',
        },
      ],
    });

    await waitFor(() => {
      expect(screen.getByText('Yeni_Senkron_Belge.pdf')).toBeInTheDocument();
    });
    expect((screen.getByLabelText('Konu') as HTMLInputElement).value).toBe('Özel Taslak Konusu');
    expect(crmApi.getEmailSenderInfo).toHaveBeenCalledTimes(1);
  });

  it('keeps replyThreadId for matching reply and clears it on template/recipient/subject change', async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <CustomerEmailModal
        open
        customer={mockCustomer}
        initialDraft={{
          to: 'hans@berlinmodular.de',
          subject: 'Re: Container Offer',
          body: 'Hello Hans,',
          replyThreadId: 'thr_abc123',
        }}
        onClose={onClose}
      />,
    );

    await screen.findByLabelText('Gönderici e-posta adresi');
    fireEvent.click(screen.getByRole('button', { name: /E-postayı Gönder/i }));
    await waitFor(() => expect(sendCustomerEmailSpy).toHaveBeenCalledTimes(1));
    expect(sendCustomerEmailSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ replyThreadId: 'thr_abc123' }),
    );

    // Changing recipient clears replyThreadId
    sendCustomerEmailSpy.mockClear();
    rerender(
      <CustomerEmailModal
        open={false}
        customer={mockCustomer}
        onClose={onClose}
      />,
    );
    rerender(
      <CustomerEmailModal
        open
        customer={mockCustomer}
        initialDraft={{
          to: 'hans@berlinmodular.de',
          subject: 'Re: Container Offer',
          body: 'Hello Hans,',
          replyThreadId: 'thr_abc123',
        }}
        onClose={onClose}
      />,
    );
    await screen.findByLabelText('Gönderici e-posta adresi');
    fireEvent.change(screen.getByLabelText('Alıcı (Kime)'), {
      target: { value: 'other@berlinmodular.de' },
    });
    fireEvent.click(screen.getByRole('button', { name: /E-postayı Gönder/i }));
    await waitFor(() => expect(sendCustomerEmailSpy).toHaveBeenCalledTimes(1));
    expect(sendCustomerEmailSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ replyThreadId: undefined }),
    );

    // Selecting a template clears replyThreadId
    sendCustomerEmailSpy.mockClear();
    rerender(
      <CustomerEmailModal
        open={false}
        customer={mockCustomer}
        onClose={onClose}
      />,
    );
    rerender(
      <CustomerEmailModal
        open
        customer={mockCustomer}
        initialDraft={{
          to: 'hans@berlinmodular.de',
          subject: 'Re: Container Offer',
          body: 'Hello Hans,',
          replyThreadId: 'thr_abc123',
        }}
        onClose={onClose}
      />,
    );
    await screen.findByLabelText('Gönderici e-posta adresi');
    fireEvent.click(screen.getByRole('button', { name: 'TR: Teklif Gönderimi' }));
    fireEvent.click(screen.getByRole('button', { name: /E-postayı Gönder/i }));
    await waitFor(() => expect(sendCustomerEmailSpy).toHaveBeenCalledTimes(1));
    expect(sendCustomerEmailSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ replyThreadId: undefined }),
    );
  });
});
