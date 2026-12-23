import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PassiveCustomerModal } from './PassiveCustomerModal';

describe('PassiveCustomerModal', () => {
  it('combines selected preset and custom note and passes reminder date when chosen', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <PassiveCustomerModal
        open
        companyName="Alpen Bau GmbH"
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Proje / arsa bekleniyor' }));
    fireEvent.change(screen.getByLabelText('Ek not (isteğe bağlı)'), {
      target: { value: 'Nisan ayında tekrar aranacak' },
    });
    fireEvent.click(screen.getByRole('button', { name: '+1 ay' }));

    const dateInput = screen.getByLabelText('Hatırlatma tarihi ve saati') as HTMLInputElement;
    expect(dateInput.value).toMatch(/^\d{4}-\d{2}-\d{2}T10:00$/);

    fireEvent.click(screen.getByRole('button', { name: 'Pasif Olarak Kaydet' }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(
        'Proje / arsa bekleniyor — Nisan ayında tekrar aranacak',
        dateInput.value,
      );
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('passes null reminder when cleared and closes on cancel without confirming', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <PassiveCustomerModal
        open
        companyName="Balkan Steel Ltd"
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '+3 ay' }));
    expect((screen.getByLabelText('Hatırlatma tarihi ve saati') as HTMLInputElement).value).not.toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Hatırlatma tarihini temizle' }));
    expect((screen.getByLabelText('Hatırlatma tarihi ve saati') as HTMLInputElement).value).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'İptal' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Pasif Olarak Kaydet' }));
    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith('', null);
    });
  });
});
