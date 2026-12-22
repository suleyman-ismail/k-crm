import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { WhatsNewModal } from './WhatsNewModal';

const sampleRelease = {
  version: '1.3.15',
  releasedAt: '2026-12-22',
  title: 'K CRM v1.3.15',
  highlights: ['Tekrarlayan bildirim düzeltildi'],
};

describe('WhatsNewModal', () => {
  it('renders top update banner with accessible close button and triggers callbacks', () => {
    const onDismiss = vi.fn();
    const onDismissBanner = vi.fn();
    const onApplyUpdate = vi.fn();

    render(
      <WhatsNewModal
        release={sampleRelease}
        updateReady
        onDismiss={onDismiss}
        onDismissBanner={onDismissBanner}
        onApplyUpdate={onApplyUpdate}
      />,
    );

    expect(screen.getByText('K CRM için yeni güncelleme hazır.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Güncelleme bildirimini kapat' }));
    expect(onDismissBanner).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Hemen Güncelle/i }));
    expect(onApplyUpdate).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Harika, Başlayalım/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('hides banner and modal when updateReady is false and release is null', () => {
    const { container } = render(
      <WhatsNewModal
        release={null}
        updateReady={false}
        onDismiss={vi.fn()}
        onDismissBanner={vi.fn()}
        onApplyUpdate={vi.fn()}
      />,
    );

    expect(container.textContent).toBe('');
  });
});
