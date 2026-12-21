import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Customer } from '@/types/crm';
import { QuickStageMenu } from './QuickStageMenu';

const sampleCustomer: Customer = {
  id: 'cus_1',
  companyName: 'Balkan Steel Ltd',
  contactName: 'Ivan',
  phone: '+359881112233',
  email: 'ivan@balkan.bg',
  country: 'Bulgaristan',
  city: 'Sofya',
  address: '',
  productGroup: 'light_steel',
  stage: 'new_lead',
  rejectionReason: '',
  includesInstallation: false,
  assignedTo: 'usr_1',
  driveFolderId: '',
  driveFolderUrl: '',
  createdBy: 'usr_1',
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-20T10:00:00Z',
};

describe('QuickStageMenu', () => {
  it('opens dropdown menu and triggers stage or lost callbacks without bubbling', () => {
    const onSelectStage = vi.fn();
    const onSelectLost = vi.fn();
    const parentClick = vi.fn();

    render(
      <div onClick={parentClick}>
        <QuickStageMenu
          customer={sampleCustomer}
          writable
          onSelectStage={onSelectStage}
          onSelectLost={onSelectLost}
        />
      </div>,
    );

    const trigger = screen.getByRole('button', {
      name: /Balkan Steel Ltd aşamasını değiştir/i,
    });
    fireEvent.click(trigger);
    expect(parentClick).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('menuitem', { name: /Sonraki: Teklif Hazırlanıyor/i }));
    expect(onSelectStage).toHaveBeenCalledWith('quote_preparing');

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: /Kaybedilen Teklif/i }));
    expect(onSelectLost).toHaveBeenCalledWith('lost_quote');
  });
});
