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

    const arrowBtn = screen.getByRole('button', { name: 'Diğer sekmeleri sağa kaydır' });
    fireEvent.click(arrowBtn);
    expect(scrollByMock).toHaveBeenCalledWith({ left: 160, behavior: 'smooth' });

    defineMetric(scrollEl, 'scrollLeft', 196);
    fireEvent.scroll(scrollEl);

    expect(
      screen.queryByRole('button', { name: 'Diğer sekmeleri sağa kaydır' }),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId('customer-tabs-end-spacer')).toBeInTheDocument();
  });
});
