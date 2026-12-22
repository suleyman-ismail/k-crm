import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PushPermissionStrip } from '@/components/ui/PushPermissionStrip/PushPermissionStrip';
import { PushControlsContext, type PushControlsValue } from '@/hooks/PushControlsContext';
import { useCrmStore } from '@/store/useCrmStore';

function renderWithPush(overrides: Partial<PushControlsValue>, compact = false) {
  const value: PushControlsValue = {
    pushState: 'default',
    isIos: false,
    onEnablePush: vi.fn().mockResolvedValue({ ok: true, message: 'Telefon bildirimleri açıldı!' }),
    onSendTestPush: vi.fn().mockResolvedValue({ ok: true, message: 'Test bildirimi gönderildi!' }),
    ...overrides,
  };
  return {
    value,
    ...render(
      <PushControlsContext.Provider value={value}>
        <PushPermissionStrip compact={compact} />
      </PushControlsContext.Provider>,
    ),
  };
}

describe('PushPermissionStrip', () => {
  beforeEach(() => {
    useCrmStore.setState({ toasts: [] });
  });

  it('shows 1-tap enable CTA when permission is default and triggers onEnablePush', async () => {
    const { value } = renderWithPush({ pushState: 'default' });

    const btn = screen.getByRole('button', { name: 'Telefon bildirimlerini aç' });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(value.onEnablePush).toHaveBeenCalledTimes(1);
    });
    expect(
      useCrmStore.getState().toasts.some((t) => t.message === 'Telefon bildirimleri açıldı!'),
    ).toBe(true);
  });

  it('shows active state with Test button when granted and invokes onSendTestPush', async () => {
    const { value } = renderWithPush({ pushState: 'granted' }, true);

    expect(screen.getByText('Telefon bildirimleri aktif')).toBeInTheDocument();
    const testBtn = screen.getByRole('button', { name: 'Telefon test bildirimi gönder' });
    fireEvent.click(testBtn);

    await waitFor(() => {
      expect(value.onSendTestPush).toHaveBeenCalledTimes(1);
    });
    expect(
      useCrmStore.getState().toasts.some((t) => t.message === 'Test bildirimi gönderildi!'),
    ).toBe(true);
  });

  it('shows iPhone Home Screen instructions when unsupported on iOS', () => {
    renderWithPush({ pushState: 'unsupported', isIos: true });
    expect(screen.getByText(/Ana Ekrana Ekle/i)).toBeInTheDocument();
  });

  it('shows browser settings guidance when permission is denied', () => {
    renderWithPush({ pushState: 'denied' });
    expect(screen.getByText(/Telefon bildirimi engelli/i)).toBeInTheDocument();
  });
});
