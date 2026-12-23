import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerQuickModal } from './CustomerQuickModal';
import { useCrmStore } from '@/store/useCrmStore';
import type { Customer } from '@/types/crm';

const SAMPLE_CUSTOMER: Customer = {
  id: 'cus_quick_1',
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

describe('CustomerQuickModal', () => {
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
      tasks: [],
      chatDrawerOpen: false,
    });
  });

  it('renders nothing when closed or customer is null', () => {
    const { container } = render(
      <CustomerQuickModal
        customer={SAMPLE_CUSTOMER}
        open={false}
        onClose={vi.fn()}
        onExpandToPage={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders full customer workspace inside the balloon and triggers expand/close callbacks', () => {
    const onClose = vi.fn();
    const onExpandToPage = vi.fn();

    render(
      <CustomerQuickModal
        customer={SAMPLE_CUSTOMER}
        open
        onClose={onClose}
        onExpandToPage={onExpandToPage}
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zaman Akışı' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notlar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'E-postalar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dosyalar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Görevler' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Diğer müşteri sekmeleri' }));
    expect(screen.getByRole('menuitem', { name: 'Projeler' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Teklifler' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Fiyat & PDF' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Lojistik' })).toBeInTheDocument();
    expect(screen.queryByText('Müşteri Listesine Dön')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Başa Tuttur' })).not.toBeInTheDocument();

    const expandBtn = screen.getByRole('button', { name: 'Müşteriyi tam sayfa aç' });
    expect(expandBtn.className).not.toContain('kcrm-orange-btn');
    fireEvent.click(expandBtn);
    expect(onExpandToPage).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Müşteri önizlemesini kapat' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape key when no nested dialog is open, and ignores Escape when nested dialog exists', () => {
    const onClose = vi.fn();

    render(
      <CustomerQuickModal
        customer={SAMPLE_CUSTOMER}
        open
        onClose={onClose}
        onExpandToPage={vi.fn()}
      />,
    );

    // Open edit modal (a nested role="dialog"): first Escape closes only the inner edit modal
    fireEvent.click(screen.getByRole('button', { name: 'Düzenle' }));
    expect(screen.getAllByRole('dialog')).toHaveLength(2);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    // Second Escape closes the customer balloon itself
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes nested CustomerChatDrawer on first Escape and balloon on second Escape', () => {
    const onClose = vi.fn();

    render(
      <CustomerQuickModal
        customer={SAMPLE_CUSTOMER}
        open
        onClose={onClose}
        onExpandToPage={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /müşteri sohbetini aç/i }));
    expect(screen.getAllByRole('dialog')).toHaveLength(2);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes balloon when swiped down past threshold on mobile grab area', () => {
    const onClose = vi.fn();

    render(
      <CustomerQuickModal
        customer={SAMPLE_CUSTOMER}
        open
        onClose={onClose}
        onExpandToPage={vi.fn()}
      />,
    );

    const dragArea = screen.getByTestId('customer-quick-drag-area');
    fireEvent.touchStart(dragArea, { touches: [{ clientY: 100 }] });
    fireEvent.touchMove(dragArea, { touches: [{ clientY: 240 }] });
    fireEvent.touchEnd(dragArea, { touches: [] });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders mobile thumb-friendly WhatsApp and Call actions in balloon footer', () => {
    render(
      <CustomerQuickModal
        customer={SAMPLE_CUSTOMER}
        open
        onClose={vi.fn()}
        onExpandToPage={vi.fn()}
      />,
    );

    const toolbar = screen.getByRole('toolbar', { name: 'Hızlı müşteri aksiyonları' });
    expect(toolbar).toBeTruthy();

    const waLink = screen.getByRole('link', { name: 'Müşteriye WhatsApp ile yaz' });
    expect(waLink.getAttribute('href')).toContain('https://wa.me/');

    const callLink = screen.getByRole('link', { name: 'Müşteriyi telefonla ara' });
    expect(callLink.getAttribute('href')).toBe(
      `tel:${SAMPLE_CUSTOMER.phone.replace(/[^\d+*#]/g, '')}`,
    );

    const chatBtn = screen.getByRole('button', { name: /Müşteri Sohbeti \(0 okunmamış\)/i });
    expect(toolbar.contains(chatBtn)).toBe(true);
    expect(chatBtn).toHaveTextContent('Sohbet');
    expect(chatBtn.className).toContain('bg-[#F39211]');
    expect(chatBtn.querySelector('svg')?.getAttribute('class')).toContain('text-[#1D1D1D]');
    expect(chatBtn.querySelector('svg')?.getAttribute('class')).not.toContain('text-[#F39211]');
    expect(chatBtn.previousElementSibling?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    fireEvent.click(chatBtn);
    expect(screen.getAllByRole('dialog')).toHaveLength(2);
  });
});
