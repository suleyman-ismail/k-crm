import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { DesktopSidebar } from './DesktopSidebar';
import { GENERAL_CHAT_ID } from '@/domain/constants';
import { DASHBOARD_TAB_ID, makeSectionTab } from '@/domain/workspaceTabs';
import { useCrmStore } from '@/store/useCrmStore';

describe('DesktopSidebar', () => {
  beforeEach(() => {
    localStorage.clear();
    useCrmStore.setState({
      sidebarCollapsed: false,
      activeTab: 'dashboard',
      workspaceTabs: [makeSectionTab('dashboard')],
      activeWorkspaceTabId: DASHBOARD_TAB_ID,
      darkMode: false,
      isOnline: true,
      pendingSyncCount: 0,
      newCustomerModalOpen: false,
      quickSearchOpen: false,
      generalChatOpen: false,
      notificationsDrawerOpen: false,
      user: {
        id: 'usr_1',
        username: 'suleyman',
        fullName: 'Süleyman İsmail',
        email: 'suleyman@kadnargroup.com',
        role: 'SUPER_ADMIN',
        canViewCosts: true,
        active: true,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      inboundEmails: [
        {
          id: 'inb_1',
          gmailMessageId: 'gm_1',
          threadId: 'th_1',
          fromName: 'Lead Co',
          fromEmail: 'lead@example.com',
          toEmail: 'info@kadnargroup.com',
          subject: 'Container quote',
          snippet: 'Need quote',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-23T10:00:00.000Z',
          processedAt: '',
          isSpam: false,
        },
      ],
      inboundReadIds: [],
      customers: [],
      customerEmails: [],
      emailReadAtByCustomer: {},
      emailReadIds: [],
      emailUnreadIds: [],
      tasks: [
        {
          id: 'tsk_1',
          customerId: 'cus_1',
          title: 'Teklif takibi',
          notes: '',
          dueAt: '2026-12-24',
          assignedTo: 'usr_1',
          notifyUsers: ['usr_1'],
          completed: false,
          completedAt: '',
          createdBy: 'usr_1',
          createdAt: '2026-12-23T09:00:00.000Z',
        },
      ],
      customerMessages: [
        {
          id: 'msg_1',
          customerId: GENERAL_CHAT_ID,
          authorId: 'usr_2',
          body: 'Merhaba ekip',
          mentions: [],
          readBy: [],
          createdAt: '2026-12-23T11:00:00.000Z',
        },
      ],
      notifications: [
        {
          id: 'ntf_1',
          recipientUserId: 'usr_1',
          type: 'system',
          title: 'Yeni mail',
          body: 'Lead Co',
          linkPath: '/inbound-inbox',
          read: false,
          createdAt: '2026-12-23T10:00:00.000Z',
        },
      ],
    });
  });

  it('renders main sections, badges, and triggers navigation and utility actions', () => {
    render(<DesktopSidebar />);

    expect(screen.getByRole('button', { name: 'Masaüstü menü: Pano' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Masaüstü menü: Müşteriler' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Masaüstü menü: Genel Mailler (1 okunmamış e-posta)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Masaüstü menü: Takvim & Görevler (1)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Masaüstü menü: Yönetim Günlüğü' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Yeni müşteri ekle' }));
    expect(useCrmStore.getState().newCustomerModalOpen).toBe(true);

    fireEvent.click(
      screen.getByRole('button', { name: 'Masaüstü menü: Genel Mailler (1 okunmamış e-posta)' }),
    );
    expect(useCrmStore.getState().activeWorkspaceTabId).toBe('section:inbox');

    fireEvent.click(screen.getByRole('button', { name: 'Hızlı arama aç (Ctrl+F)' }));
    expect(useCrmStore.getState().quickSearchOpen).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Genel Ekip Sohbeti (1 okunmamış)' }));
    expect(useCrmStore.getState().generalChatOpen).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Bildirimler (1 okunmamış)' }));
    expect(useCrmStore.getState().notificationsDrawerOpen).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Koyu temaya geç' }));
    expect(useCrmStore.getState().darkMode).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Ayarlar ve Ekip Yönetimi' }));
    expect(useCrmStore.getState().activeWorkspaceTabId).toBe('section:settings');
  });

  it('toggles collapsed icon rail state and updates width class', () => {
    render(<DesktopSidebar />);

    const aside = screen.getByLabelText('Sol araç çubuğu');
    expect(aside.className).toContain('w-56');

    const collapseBtn = screen.getByRole('button', { name: 'Sol menüyü daralt' });
    expect(collapseBtn).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(collapseBtn);
    expect(useCrmStore.getState().sidebarCollapsed).toBe(true);
    expect(aside.className).toContain('w-16');

    const expandBtn = screen.getByRole('button', { name: 'Sol menüyü genişlet' });
    expect(expandBtn).toHaveAttribute('aria-expanded', 'false');

    const refreshBtn = screen.getByRole('button', { name: 'Verileri yenile' });
    const themeBtn = screen.getByRole('button', { name: 'Koyu temaya geç' });
    expect(refreshBtn.className).toContain('h-9');
    expect(refreshBtn.className).toContain('w-9');
    expect(refreshBtn.className).not.toContain('flex-1');
    expect(themeBtn.className).toContain('h-9');
    expect(themeBtn.className).toContain('w-9');
    expect(themeBtn.className).not.toContain('flex-1');
  });

  it('hides the primary Yeni Müşteri CTA for VIEWER role while keeping navigation links', () => {
    useCrmStore.setState({
      user: {
        ...useCrmStore.getState().user!,
        role: 'VIEWER',
        canViewCosts: false,
      },
    });

    render(<DesktopSidebar />);

    expect(screen.queryByRole('button', { name: 'Yeni müşteri ekle' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Masaüstü menü: Pano' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Masaüstü menü: Müşteriler' })).toBeInTheDocument();
  });

  it('highlights unread inbound & customer emails in left sidebar and clears badges when read', () => {
    useCrmStore.setState({
      customers: [
        {
          id: 'cus_1',
          companyName: 'Alpine Steel',
          contactName: 'Hans',
          phone: '',
          email: 'hans@alpine.de',
          country: 'Almanya',
          city: '',
          address: '',
          productGroup: 'light_steel',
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
          id: 'em_cus_1',
          customerId: 'cus_1',
          gmailMessageId: 'gm_c1',
          threadId: 'th_c1',
          direction: 'inbound',
          source: 'gmail_sync',
          fromEmail: 'hans@alpine.de',
          fromName: 'Hans',
          toEmail: 'export@kadnargroup.com',
          ccEmail: '',
          subject: 'Quote question',
          bodyText: 'Hi',
          attachments: [],
          sentByUserId: '',
          occurredAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        },
      ],
    });

    render(<DesktopSidebar />);

    const inboxBtn = screen.getByRole('button', {
      name: 'Masaüstü menü: Genel Mailler (1 okunmamış e-posta)',
    });
    const customersBtn = screen.getByRole('button', {
      name: 'Masaüstü menü: Müşteriler (1 okunmamış e-posta)',
    });
    expect(inboxBtn.className).toContain('font-bold');
    expect(customersBtn.className).toContain('font-bold');

    // Collapsed rail keeps unread corner pills visible with dark ring
    fireEvent.click(screen.getByRole('button', { name: 'Sol menüyü daralt' }));
    expect(
      screen.getByRole('button', { name: 'Masaüstü menü: Genel Mailler (1 okunmamış e-posta)' })
        .innerHTML,
    ).toContain('bg-sky-600');
    expect(
      screen.getByRole('button', { name: 'Masaüstü menü: Müşteriler (1 okunmamış e-posta)' })
        .innerHTML,
    ).toContain('bg-sky-600');

    // Marking both as read clears unread badges immediately
    act(() => {
      useCrmStore.getState().setInboundEmailRead('inb_1', true);
      useCrmStore.getState().setCustomerEmailRead('em_cus_1', true);
    });
    expect(screen.getByRole('button', { name: 'Masaüstü menü: Genel Mailler' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Masaüstü menü: Müşteriler' })).toBeInTheDocument();
  });
});
