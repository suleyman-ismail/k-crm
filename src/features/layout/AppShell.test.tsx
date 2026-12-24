import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppShell } from './AppShell';
import { DASHBOARD_TAB_ID, makeSectionTab } from '@/domain/workspaceTabs';
import { useCrmStore } from '@/store/useCrmStore';

describe('AppShell mobile bottom navigation permissions', () => {
  beforeEach(() => {
    localStorage.clear();
    useCrmStore.setState({
      activeTab: 'dashboard',
      workspaceTabs: [makeSectionTab('dashboard')],
      activeWorkspaceTabId: DASHBOARD_TAB_ID,
      customers: [],
      notifications: [],
      customerMessages: [],
      inboundEmails: [],
      tasks: [],
      user: {
        id: 'usr_1',
        username: 'suleyman',
        fullName: 'Süleyman İsmail',
        email: 'suleyman@kadnargroup.com',
        role: 'SALES',
        canViewCosts: false,
        active: true,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    });
  });

  it('shows mobile + FAB inside a 5-column bottom bar for writers', () => {
    render(
      <AppShell>
        <div>Content</div>
      </AppShell>,
    );

    const nav = screen.getByRole('navigation', { name: 'Mobil alt hızlı erişim menüsü' });
    const grid = nav.firstElementChild;
    expect(grid?.className).toContain('grid-cols-5');
    expect(screen.getByRole('button', { name: 'Hızlı Yeni Müşteri Ekle' })).toBeInTheDocument();
  });

  it('hides mobile + FAB and uses a 4-column bottom bar for VIEWER role', () => {
    useCrmStore.setState({
      user: {
        ...useCrmStore.getState().user!,
        role: 'VIEWER',
      },
    });

    render(
      <AppShell>
        <div>Content</div>
      </AppShell>,
    );

    const nav = screen.getByRole('navigation', { name: 'Mobil alt hızlı erişim menüsü' });
    const grid = nav.firstElementChild;
    expect(grid?.className).toContain('grid-cols-4');
    expect(screen.queryByRole('button', { name: 'Hızlı Yeni Müşteri Ekle' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Alt menü: Pano' })).toBeInTheDocument();
    const moreBtn = screen.getByRole('button', { name: 'Alt menü: Daha' });
    expect(moreBtn).toBeInTheDocument();
    fireEvent.click(moreBtn);
    expect(screen.getByRole('dialog', { name: 'Diğer sayfalar ve araçlar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yönetim Günlüğü' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Görevler' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Genel Mailler' })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Diğer sayfalar ve araçlar' })).not.toBeInTheDocument();
  });

  it('shows unread inbound email badge on mobile Daha button and drawer Genel Mailler row', () => {
    useCrmStore.setState({
      inboundEmails: [
        {
          id: 'inb_mob_1',
          gmailMessageId: 'gm_inb_1',
          threadId: 'th_inb_1',
          fromEmail: 'lead@example.com',
          fromName: 'Lead Co',
          toEmail: 'export@kadnargroup.com',
          subject: 'Container quote',
          snippet: 'Hello',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: new Date().toISOString(),
          processedAt: '',
        },
      ],
      inboundReadIds: [],
    });

    render(
      <AppShell>
        <div>Content</div>
      </AppShell>,
    );

    const moreBtn = screen.getByRole('button', {
      name: 'Alt menü: Daha (1 okunmamış e-posta)',
    });
    expect(moreBtn).toBeInTheDocument();
    expect(moreBtn.innerHTML).toContain('bg-sky-600');
    fireEvent.click(moreBtn);

    const inboxRow = screen.getByRole('button', {
      name: 'Genel Mailler (1 okunmamış e-posta)',
    });
    expect(inboxRow).toBeInTheDocument();
    expect(inboxRow.innerHTML).toContain('bg-sky-600');
  });

  it('shows unread customer email badge on mobile bottom nav Müşteriler item', () => {
    useCrmStore.setState({
      customers: [
        {
          id: 'cus_mob_1',
          companyName: 'Mobile Co',
          contactName: 'Ali',
          phone: '',
          email: 'ali@mobile.de',
          country: 'Almanya',
          city: '',
          address: '',
          productGroup: 'prefab_materials',
          stage: 'new_lead',
          includesInstallation: false,
          rejectionReason: '',
          tags: [],
          assignedTo: 'usr_1',
          driveFolderId: '',
          driveFolderUrl: '',
          createdBy: 'usr_1',
          createdAt: '2026-12-20T10:00:00.000Z',
          updatedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
      customerEmails: [
        {
          id: 'em_mob_1',
          customerId: 'cus_mob_1',
          gmailMessageId: 'gm_mob_1',
          threadId: 'th_mob_1',
          direction: 'inbound',
          source: 'gmail_sync',
          fromEmail: 'ali@mobile.de',
          fromName: 'Ali',
          toEmail: 'export@kadnargroup.com',
          ccEmail: '',
          subject: 'Need quote',
          bodyText: 'Hello',
          attachments: [],
          sentByUserId: '',
          occurredAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        },
      ],
      emailReadAtByCustomer: {},
      emailReadIds: [],
      emailUnreadIds: [],
    });

    render(
      <AppShell>
        <div>Content</div>
      </AppShell>,
    );

    const customersNavBtn = screen.getByRole('button', {
      name: 'Alt menü: Müşteriler (1 okunmamış e-posta)',
    });
    expect(customersNavBtn).toBeInTheDocument();
    expect(customersNavBtn.innerHTML).toContain('bg-sky-600');
  });
});
