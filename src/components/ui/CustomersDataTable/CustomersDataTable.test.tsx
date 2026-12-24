import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Customer } from '@/types/crm';
import { CustomersDataTable } from './CustomersDataTable';

const sampleCustomers: Customer[] = [
  {
    id: 'c1',
    companyName: 'Alfa Yapı',
    contactName: 'Ahmet',
    phone: '+905001112233',
    email: 'a@alfa.test',
    country: 'Almanya',
    city: 'Berlin',
    address: '',
    productGroup: 'light_steel',
    stage: 'new_lead',
    rejectionReason: '',
    includesInstallation: false,
    assignedTo: 'u1',
    driveFolderId: '',
    driveFolderUrl: '',
    createdBy: 'u1',
    createdAt: '2026-12-20T10:00:00Z',
    updatedAt: '2026-12-22T10:00:00Z',
  },
  {
    id: 'c2',
    companyName: 'Zeta Modular',
    contactName: 'Mehmet',
    phone: '+905004445566',
    email: 'm@zeta.test',
    country: 'Fransa',
    city: 'Paris',
    address: '',
    productGroup: 'light_steel',
    stage: 'quote_sent',
    rejectionReason: '',
    includesInstallation: true,
    assignedTo: 'u1',
    driveFolderId: '',
    driveFolderUrl: '',
    createdBy: 'u1',
    createdAt: '2026-12-21T10:00:00Z',
    updatedAt: '2026-12-21T10:00:00Z',
  },
];

describe('CustomersDataTable', () => {
  it('renders sortable rows, opens customer on row click, and toggles column menu', () => {
    const onOpen = vi.fn();
    render(<CustomersDataTable customers={sampleCustomers} onOpenCustomer={onOpen} />);
    expect(screen.getByText('Alfa Yapı')).toBeInTheDocument();
    expect(screen.getByText('Zeta Modular')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Alfa Yapı'));
    expect(onOpen).toHaveBeenCalledWith('c1');

    fireEvent.click(screen.getByRole('button', { name: 'Sütunları seç' }));
    expect(screen.getByRole('menu', { name: 'Görünür sütunlar' })).toBeInTheDocument();
  });
});
