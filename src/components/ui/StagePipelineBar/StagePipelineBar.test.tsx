import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Customer } from '@/types/crm';
import { StagePipelineBar } from './StagePipelineBar';

function sampleCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    id: 'cus_1',
    companyName: 'Alpen Bau GmbH',
    contactName: 'Hans',
    phone: '+491701112233',
    email: 'hans@alpen.de',
    country: 'Almanya',
    city: 'Münih',
    address: '',
    productGroup: 'prefab_materials',
    stage: 'quote_preparing',
    rejectionReason: '',
    includesInstallation: false,
    assignedTo: 'usr_1',
    driveFolderId: '',
    driveFolderUrl: '',
    createdBy: 'usr_1',
    createdAt: '2026-12-20T10:00:00Z',
    updatedAt: '2026-12-20T10:00:00Z',
    ...overrides,
  };
}

describe('StagePipelineBar', () => {
  it('advances via the single-click Next Stage button and opens loss modal separately', () => {
    const onSelectStage = vi.fn();
    const onOpenLossModal = vi.fn();
    render(
      <StagePipelineBar
        customer={sampleCustomer({ stage: 'quote_preparing' })}
        writable
        showFollowUpPrompt={false}
        onSelectStage={onSelectStage}
        onOpenLossModal={onOpenLossModal}
        onToggleInstallation={vi.fn()}
        onAddFollowUpTask={vi.fn()}
        onDismissFollowUpPrompt={vi.fn()}
      />,
    );

    expect(screen.getByText('Adım 2 / 7')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Sonraki: Gönderildi/i }));
    expect(onSelectStage).toHaveBeenCalledWith('quote_sent');

    fireEvent.click(screen.getByRole('button', { name: /^Kaybedildi$/i }));
    expect(onOpenLossModal).toHaveBeenCalledTimes(1);
  });

  it('shows loss banner with reason and reopen button for lost_quote customers', () => {
    const onSelectStage = vi.fn();
    render(
      <StagePipelineBar
        customer={sampleCustomer({
          stage: 'lost_quote',
          rejectionReason: 'Teslim süresi / termin',
        })}
        writable
        showFollowUpPrompt={false}
        onSelectStage={onSelectStage}
        onOpenLossModal={vi.fn()}
        onToggleInstallation={vi.fn()}
        onAddFollowUpTask={vi.fn()}
        onDismissFollowUpPrompt={vi.fn()}
      />,
    );

    expect(screen.getByText(/Neden: Teslim süresi \/ termin/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Süreci Yeniden Aç/i }));
    expect(onSelectStage).toHaveBeenCalledWith('quote_preparing');
  });

  it('renders 3-day follow-up suggestion banner when active', () => {
    const onAddFollowUpTask = vi.fn();
    render(
      <StagePipelineBar
        customer={sampleCustomer({ stage: 'quote_sent' })}
        writable
        showFollowUpPrompt
        onSelectStage={vi.fn()}
        onOpenLossModal={vi.fn()}
        onToggleInstallation={vi.fn()}
        onAddFollowUpTask={onAddFollowUpTask}
        onDismissFollowUpPrompt={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /\+ 3 Gün Takip Ekle/i }));
    expect(onAddFollowUpTask).toHaveBeenCalledTimes(1);
  });
});
