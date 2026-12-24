import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import { FeatureTour } from './FeatureTour';
import {
  getFeatureTourStepsForVersion,
  hasSeenFeatureTour,
  markFeatureTourSeen,
  type FeatureTourStep,
} from '@/domain/featureTour';

const sampleSteps: FeatureTourStep[] = [
  { id: 's1', badge: 'Yeni', title: 'İlk Adım', description: 'Açıklama 1' },
  { id: 's2', badge: 'Tablo', title: 'İkinci Adım', description: 'Açıklama 2' },
];

describe('FeatureTour', () => {
  beforeEach(() => {
    localStorage.clear();
  });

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

  it('returns distinct steps per version and builds dynamic steps from changelog', () => {
    const v147 = getFeatureTourStepsForVersion('1.4.7');
    const v146 = getFeatureTourStepsForVersion('1.4.6');
    const v145 = getFeatureTourStepsForVersion('1.4.5');
    const v144 = getFeatureTourStepsForVersion('1.4.4');

    expect(v147[0].title).not.toBe(v145[0].title);
    expect(v146[0].title).not.toBe(v145[0].title);
    expect(v147[0].badge).toBe('v1.4.7');
    expect(v146[0].badge).toBe('v1.4.6');
    expect(v144[0].badge).toBe('v1.4.4');
    expect(v144.length).toBeGreaterThan(1);
    expect(v144.some((s) => s.description.includes('aynı anda yalnızca bir e-posta'))).toBe(true);
  });

  it('tracks seen state monotonically and never records a future version', () => {
    expect(hasSeenFeatureTour('1.4.7')).toBe(false);
    markFeatureTourSeen('1.4.6');
    expect(hasSeenFeatureTour('1.4.6')).toBe(true);
    expect(hasSeenFeatureTour('1.4.7')).toBe(false);

    markFeatureTourSeen('1.4.7');
    expect(hasSeenFeatureTour('1.4.7')).toBe(true);

    // Replaying an older version must not downgrade seen version
    markFeatureTourSeen('1.4.5');
    expect(hasSeenFeatureTour('1.4.7')).toBe(true);

    // Recording a remote future version must be ignored
    markFeatureTourSeen('9.9.9');
    expect(hasSeenFeatureTour('9.9.9')).toBe(false);
  });

  it('resets stepIndex when steps change while open', () => {
    const otherSteps: FeatureTourStep[] = [
      { id: 'n1', badge: 'v2', title: 'Yeni Adım 1', description: 'Yeni açıklama' },
    ];
    const { rerender } = render(
      <MotionConfig reducedMotion="user">
        <FeatureTour open steps={sampleSteps} onClose={vi.fn()} onComplete={vi.fn()} />
      </MotionConfig>,
    );

    fireEvent.click(screen.getByRole('button', { name: /İleri/i }));
    expect(screen.getByText('İkinci Adım')).toBeInTheDocument();

    rerender(
      <MotionConfig reducedMotion="user">
        <FeatureTour open steps={otherSteps} onClose={vi.fn()} onComplete={vi.fn()} />
      </MotionConfig>,
    );

    expect(screen.getByText('Yeni Adım 1')).toBeInTheDocument();
    expect(screen.getByText('1 / 1')).toBeInTheDocument();
  });
});
