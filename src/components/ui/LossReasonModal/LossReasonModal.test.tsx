import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LossReasonModal } from './LossReasonModal';

describe('LossReasonModal', () => {
  it('defaults to lost_customer before quote_sent and lost_quote after quote_sent', () => {
    const onConfirm = vi.fn();
    const { rerender } = render(
      <LossReasonModal
        open
        companyName="Nordic Prefab"
        currentStage="new_lead"
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByRole('radio', { name: /Kaybedilen Müşteri/i })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    rerender(
      <LossReasonModal
        open
        companyName="Nordic Prefab"
        currentStage="quote_sent"
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByRole('radio', { name: /Kaybedilen Teklif/i })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('submits selected loss type with preset and custom note combined', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <LossReasonModal
        open
        companyName="EuroSteel"
        currentStage="quote_sent"
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Fiyat yüksek bulundu' }));
    fireEvent.change(screen.getByLabelText(/Ek Açıklama/i), {
      target: { value: 'Rakip %5 daha düşük verdi' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Kaybedilen Teklif Olarak Kaydet/i }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(
        'lost_quote',
        'Fiyat yüksek bulundu — Rakip %5 daha düşük verdi',
      );
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
