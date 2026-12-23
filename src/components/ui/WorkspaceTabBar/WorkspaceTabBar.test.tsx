import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { WorkspaceTabBar } from './WorkspaceTabBar';
import { DASHBOARD_TAB_ID, makeCustomerTab, makeSectionTab } from '@/domain/workspaceTabs';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer } from '@/types/crm';

const CUS_1: Customer = {
  id: 'cus_1',
  companyName: 'Alpine Steel',
  contactName: 'Hans',
  phone: '+491701',
  email: 'hans@alpine.de',
  country: 'Almanya',
  city: 'Münih',
  address: '',
  productGroup: 'light_steel',
  stage: 'quote_sent',
  includesInstallation: false,
  rejectionReason: '',
  cardColor: 'emerald',
  tags: [],
  assignedTo: 'usr_1',
  driveFolderId: '',
  driveFolderUrl: '',
  createdBy: 'usr_1',
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
};

const CUS_2: Customer = {
  ...CUS_1,
  id: 'cus_2',
  companyName: 'Balkan Modular',
  email: 'office@balkan.bg',
  cardColor: 'default',
};

describe('WorkspaceTabBar', () => {
  beforeEach(() => {
    localStorage.clear();
    useCrmStore.setState({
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
      customers: [CUS_1, CUS_2],
      inboundEmails: [
        {
          id: 'inb_tab_1',
          gmailMessageId: 'gm_tab_1',
          threadId: 'th_tab_1',
          fromName: 'Lead',
          fromEmail: 'lead@buyer.de',
          toEmail: 'export@kadnargroup.com',
          subject: 'New RFQ',
          snippet: 'Quote please',
          attachments: [],
          status: 'pending',
          matchedCustomerId: '',
          receivedAt: '2026-12-23T12:00:00.000Z',
          processedAt: '',
          isSpam: false,
        },
      ],
      inboundReadIds: [],
      customerEmails: [
        {
          id: 'em_1',
          customerId: 'cus_1',
          gmailMessageId: 'gm_1',
          threadId: 'th_1',
          direction: 'inbound',
          source: 'gmail_sync',
          fromEmail: 'hans@alpine.de',
          fromName: 'Hans',
          toEmail: 'info@kadnargroup.com',
          ccEmail: '',
          subject: 'Revised quote',
          bodyText: 'Hello',
          attachments: [],
          sentByUserId: '',
          occurredAt: '2026-12-23T12:00:00.000Z',
          createdAt: '2026-12-23T12:00:00.000Z',
        },
      ],
      emailReadAtByCustomer: {},
      emailReadIds: [],
      emailUnreadIds: [],
      workspaceTabs: [
        makeSectionTab('dashboard'),
        makeSectionTab('customers'),
        makeCustomerTab('cus_1', 'emails'),
        makeCustomerTab('cus_2', 'pricing'),
      ],
      activeWorkspaceTabId: 'customer:cus_2',
      activeTab: 'customers',
      selectedCustomerId: 'cus_2',
      customerViewMode: 'page',
      selectedCustomerTab: 'pricing',
    });
  });

  it('renders pinned dashboard without close button, customer tabs with unread badges, and switches/closes tabs', () => {
    render(<WorkspaceTabBar />);

    const nav = screen.getByRole('navigation', { name: 'Açık çalışma alanı sekmeleri' });
    expect(nav.querySelector('[role="tablist"]')).toBeNull();
    expect(nav.querySelector('[role="tab"]')).toBeNull();

    expect(screen.getByRole('button', { name: 'Pano' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pano sekmesini kapat' })).not.toBeInTheDocument();

    const balkanBtn = screen.getByRole('button', { name: 'Balkan Modular' });
    expect(balkanBtn).toHaveAttribute('aria-current', 'page');

    const alpineBtn = screen.getByRole('button', { name: /Alpine Steel.*okunmamış e-posta/ });
    expect(alpineBtn).not.toHaveAttribute('aria-current');
    expect(alpineBtn).toHaveTextContent('1');
    fireEvent.click(alpineBtn);
    expect(useCrmStore.getState().activeWorkspaceTabId).toBe('customer:cus_1');
    expect(useCrmStore.getState().selectedCustomerTab).toBe('emails');

    // Middle-click closes non-pinned tab (shows unread badge from Alpine Steel)
    const customersBtn = screen.getByRole('button', { name: /Müşteriler.*1 okunmamış e-posta/ });
    fireEvent(customersBtn, new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    expect(
      useCrmStore.getState().workspaceTabs.some((t) => t.id === 'section:customers'),
    ).toBe(false);

    // Close button closes customer tab
    fireEvent.click(screen.getByRole('button', { name: 'Balkan Modular sekmesini kapat' }));
    expect(useCrmStore.getState().workspaceTabs.some((t) => t.id === 'customer:cus_2')).toBe(false);
  });

  it('supports close-other and close-all-customer actions via tab options menu', () => {
    render(<WorkspaceTabBar />);

    fireEvent.click(screen.getByRole('button', { name: 'Sekme seçenekleri' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Tüm müşteri sekmelerini kapat' }));
    expect(useCrmStore.getState().workspaceTabs.map((t) => t.id)).toEqual([
      DASHBOARD_TAB_ID,
      'section:customers',
    ]);
    expect(useCrmStore.getState().activeWorkspaceTabId).toBe('section:customers');

    // Re-add customers and test close-others
    act(() => {
      useCrmStore.getState().openCustomer('cus_1', false, 'emails', 'page');
      useCrmStore.getState().openCustomer('cus_2', false, 'notes', 'page');
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sekme seçenekleri' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Diğer sekmeleri kapat' }));
    expect(useCrmStore.getState().workspaceTabs.map((t) => t.id)).toEqual([
      DASHBOARD_TAB_ID,
      'customer:cus_2',
    ]);
  });

  it('clears unread badges on Genel Mailler and Müşteriler section tabs when read', () => {
    useCrmStore.setState({
      workspaceTabs: [
        makeSectionTab('dashboard'),
        makeSectionTab('customers'),
        makeSectionTab('inbox'),
      ],
      activeWorkspaceTabId: DASHBOARD_TAB_ID,
    });

    render(<WorkspaceTabBar />);

    expect(
      screen.getByRole('button', { name: /Müşteriler.*1 okunmamış e-posta/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Genel Mailler.*1 okunmamış e-posta/ }),
    ).toBeInTheDocument();

    act(() => {
      useCrmStore.getState().setInboundEmailRead('inb_tab_1', true);
      useCrmStore.getState().setCustomerEmailRead('em_1', true);
    });

    expect(screen.getByRole('button', { name: 'Müşteriler' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Genel Mailler' })).toBeInTheDocument();
  });
});
