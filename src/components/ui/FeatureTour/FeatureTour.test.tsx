import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import { FeatureTour } from './FeatureTour';
import type { FeatureTourStep } from '@/domain/featureTour';

const sampleSteps: FeatureTourStep[] = [
  { id: 's1', badge: 'Yeni', title: 'İlk Adım', description: 'Açıklama 1' },
  { id: 's2', badge: 'Tablo', title: 'İkinci Adım', description: 'Açıklama 2' },
];

describe('FeatureTour', () => {
  it('advances steps, goes back, and triggers onComplete on finish', () => {
    const onClose = vi.fn();
    const onComplete = vi.fn();

    render(
      <MotionConfig reducedMotion="user">
        <FeatureTour
          open
          steps={sampleSteps}
          onClose={onClose}
          onComplete={onComplete}
        />
      </MotionConfig>,
    );

    expect(screen.getByText('İlk Adım')).toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /İleri/i }));
    expect(screen.getByText('İkinci Adım')).toBeInTheDocument();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Geri/i }));
    expect(screen.getByText('İlk Adım')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /İleri/i }));
    fireEvent.click(screen.getByRole('button', { name: /Tamamla/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape key and skip button', () => {
    const onClose = vi.fn();
    render(
      <MotionConfig reducedMotion="user">
        <FeatureTour
          open
          steps={sampleSteps}
          onClose={onClose}
          onComplete={vi.fn()}
        />
      </MotionConfig>,
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Atla' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
