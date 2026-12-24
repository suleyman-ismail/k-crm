import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ArchiveCustomerModal } from './ArchiveCustomerModal';

describe('ArchiveCustomerModal', () => {
  it('renders archive reasons and calls onConfirm with selected reason and note', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <ArchiveCustomerModal
        open={true}
        companyName="Test Yapı A.Ş."
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Arşive Taşı' })).toBeInTheDocument();
    expect(screen.getByText(/Test Yapı A\.Ş\./)).toBeInTheDocument();

    const outOfScopeRadio = screen.getByRole('radio', { name: /Üretim Dışı/i });
    fireEvent.click(outOfScopeRadio);
    expect(outOfScopeRadio).toHaveAttribute('aria-checked', 'true');

    fireEvent.change(screen.getByLabelText(/Kısa not/i), {
      target: { value: 'Özel alüminyum talep etti' },
    });

    fireEvent.submit(screen.getByRole('radiogroup').closest('form')!);

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith('out_of_scope', 'Özel alüminyum talep etti');
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('calls onClose when Vazgeç is clicked without confirming', () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <ArchiveCustomerModal
        open={true}
        companyName="Örnek Firma"
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
