import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerDetailView } from '../CustomerDetailView';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer } from '@/types/crm';

const SAMPLE_CUSTOMER: Customer = {
  id: 'cus_detail_1',
  companyName: 'WMG Construction',
  contactName: 'Ahmet Yılmaz',
  phone: '+49 170 1234567',
  email: 'ahmet@wmg.de',
  country: 'Almanya',
  city: 'Berlin',
  address: 'Alexanderplatz 1',
  productGroup: 'flatpack_container',
  stage: 'quote_sent',
  includesInstallation: false,
  rejectionReason: '',
  tags: [],
  assignedTo: 'usr_1',
  driveFolderId: '',
  driveFolderUrl: '',
  createdBy: 'usr_1',
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
};

function defineMetric(el: HTMLElement, prop: 'clientWidth' | 'scrollWidth' | 'scrollLeft', value: number) {
  Object.defineProperty(el, prop, {
    configurable: true,
    value,
  });
}

describe('CustomerDetailView tab strip overflow', () => {
  beforeEach(() => {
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
      users: [],
      customers: [SAMPLE_CUSTOMER],
      workspaceItems: [],
      itemComments: [],
      pricingItems: [],
      logisticsPayments: [],
      customerMessages: [],
      customerEmails: [],
      emailReadAtByCustomer: {},
      emailReadIds: [],
      emailUnreadIds: [],
      customerProjects: [],
      tasks: [],
      selectedCustomerTab: 'timeline',
      chatDrawerOpen: false,
    });
  });

  it('hides the end spacer and right scroll arrow when all primary tabs fit', () => {
    render(<CustomerDetailView customer={SAMPLE_CUSTOMER} mode="page" />);

    const scrollEl = screen.getByTestId('customer-tabs-scroll');
    const listEl = screen.getByTestId('customer-tabs-list');

    defineMetric(scrollEl, 'clientWidth', 500);
    defineMetric(scrollEl, 'scrollWidth', 360);
    defineMetric(scrollEl, 'scrollLeft', 0);
    defineMetric(listEl, 'scrollWidth', 360);

    fireEvent(window, new Event('resize'));

    expect(screen.queryByTestId('customer-tabs-end-spacer')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Diğer sekmeleri sağa kaydır' }),
    ).not.toBeInTheDocument();
  });

  it('adds trailing clearance spacer, scrolls on arrow click, and keeps spacer mounted at scroll end', () => {
    render(<CustomerDetailView customer={SAMPLE_CUSTOMER} mode="page" />);

    const scrollEl = screen.getByTestId('customer-tabs-scroll');
    const listEl = screen.getByTestId('customer-tabs-list');
    const scrollByMock = vi.fn();
    scrollEl.scrollBy = scrollByMock;

    defineMetric(scrollEl, 'clientWidth', 300);
    defineMetric(scrollEl, 'scrollWidth', 496);
    defineMetric(scrollEl, 'scrollLeft', 0);
    defineMetric(listEl, 'scrollWidth', 460);

    fireEvent(window, new Event('resize'));

    const spacer = screen.getByTestId('customer-tabs-end-spacer');
    expect(spacer).toBeInTheDocument();
    expect(spacer.className).toContain('w-9');
    expect(spacer.className).toContain('shrink-0');
    expect(spacer.className).toContain('hidden');
    expect(spacer.className).toContain('sm:block');

    const arrowBtn = screen.getByRole('button', { name: 'Diğer sekmeleri sağa kaydır' });
    expect(arrowBtn.className).toContain('hidden');
    expect(arrowBtn.className).toContain('sm:flex');
    fireEvent.click(arrowBtn);
    expect(scrollByMock).toHaveBeenCalledWith({ left: 160, behavior: 'smooth' });

    defineMetric(scrollEl, 'scrollLeft', 196);
    fireEvent.scroll(scrollEl);

    expect(screen.getByTestId('customer-tabs-left-fade')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Diğer sekmeleri sağa kaydır' }),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId('customer-tabs-end-spacer')).toBeInTheDocument();
  });

  it('scrolls the active tab using inline: nearest so leading tabs are not clipped', () => {
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    render(<CustomerDetailView customer={SAMPLE_CUSTOMER} mode="modal" />);
    fireEvent.click(screen.getByRole('button', { name: 'Yazışmalar' }));

    expect(scrollIntoViewMock).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'nearest',
    });
  });

  it('shows unread email count in blue and switches to grey total count when all are read', () => {
    const sampleEmails = [
      {
        id: 'em_1',
        customerId: SAMPLE_CUSTOMER.id,
        gmailMessageId: 'gm_1',
        threadId: 'th_1',
        direction: 'inbound' as const,
        source: 'gmail_sync' as const,
        fromName: 'Ahmet',
        fromEmail: 'ahmet@wmg.de',
        toEmail: 'export@kadnargroup.com',
        ccEmail: '',
        subject: 'RFQ 1',
        bodyText: 'Hi',
        attachments: [],
        sentByUserId: '',
        occurredAt: '2026-12-22T10:00:00.000Z',
        createdAt: '2026-12-22T10:00:00.000Z',
      },
      {
        id: 'em_2',
        customerId: SAMPLE_CUSTOMER.id,
        gmailMessageId: 'gm_2',
        threadId: 'th_1',
        direction: 'inbound' as const,
        source: 'gmail_sync' as const,
        fromName: 'Ahmet',
        fromEmail: 'ahmet@wmg.de',
        toEmail: 'export@kadnargroup.com',
        ccEmail: '',
        subject: 'RFQ 2',
        bodyText: 'Details',
        attachments: [],
        sentByUserId: '',
        occurredAt: '2026-12-23T10:00:00.000Z',
        createdAt: '2026-12-23T10:00:00.000Z',
      },
      {
        id: 'em_3',
        customerId: SAMPLE_CUSTOMER.id,
        gmailMessageId: 'gm_3',
        threadId: 'th_1',
        direction: 'outbound' as const,
        source: 'kcrm_send' as const,
        fromName: 'Kadnar Group',
        fromEmail: 'export@kadnargroup.com',
        toEmail: 'ahmet@wmg.de',
        ccEmail: '',
        subject: 'Re: RFQ',
        bodyText: 'Quote',
        attachments: [],
        sentByUserId: 'usr_1',
        occurredAt: '2026-12-23T11:00:00.000Z',
        createdAt: '2026-12-23T11:00:00.000Z',
      },
    ];

    useCrmStore.setState({
      customerEmails: sampleEmails,
      emailReadAtByCustomer: {},
      emailReadIds: [],
      emailUnreadIds: [],
    });

    const { rerender } = render(<CustomerDetailView customer={SAMPLE_CUSTOMER} mode="page" />);
    const unreadBtn = screen.getByRole('button', { name: /Yazışmalar 2 okunmamış/i });
    const unreadBadge = unreadBtn.querySelector('span[title="2 okunmamış, toplam 3 e-posta"]');
    expect(unreadBadge).toBeInTheDocument();
    expect(unreadBadge?.className).toContain('bg-sky-600');

    useCrmStore.setState({
      emailReadIds: ['em_1', 'em_2'],
    });
    rerender(<CustomerDetailView customer={SAMPLE_CUSTOMER} mode="page" />);

    const readBtn = screen.getByRole('button', { name: 'Yazışmalar 3' });
    const readBadge = readBtn.querySelector('span.rounded-full');
    expect(readBadge?.textContent).toBe('3');
    expect(readBadge?.className).not.toContain('bg-sky-600');
  });

  it('renders single prominent fixed bottom-right Müşteri Sohbeti trigger and high-contrast dark delete button', () => {
    render(<CustomerDetailView customer={SAMPLE_CUSTOMER} mode="page" />);

    const deleteBtn = screen.getByRole('button', { name: "Müşteriyi Silinenler'e taşı" });
    expect(deleteBtn.className).toContain('dark:text-rose-400');

    const chatButtons = screen.getAllByRole('button', {
      name: /WMG Construction müşteri sohbetini aç/i,
    });
    expect(chatButtons).toHaveLength(1);
    const chatBtn = chatButtons[0];
    expect(chatBtn).toHaveTextContent('Müşteri Sohbeti');
    expect(chatBtn.className).toContain('fixed');
    expect(chatBtn.className).toContain('bg-[#F39211]');
    expect(chatBtn.className).not.toContain('lg:hidden');
    fireEvent.click(chatBtn);
    expect(useCrmStore.getState().chatDrawerOpen).toBe(true);
  });
});
