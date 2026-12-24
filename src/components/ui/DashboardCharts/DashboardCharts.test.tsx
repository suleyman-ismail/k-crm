import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DashboardCharts } from './DashboardCharts';

describe('DashboardCharts', () => {
  it('renders chart titles and empty states gracefully when no data exists', () => {
    render(<DashboardCharts stageData={[]} countryData={[]} />);
    expect(screen.getByText('Satış Hunisi Dağılımı')).toBeInTheDocument();
    expect(screen.getByText('En Aktif Ülkeler')).toBeInTheDocument();
    expect(screen.getByText('Henüz aktif aşamada müşteri yok.')).toBeInTheDocument();
    expect(screen.getByText('Henüz ülke verisi yok.')).toBeInTheDocument();
  });

  it('renders chart containers when data is provided', () => {
    render(
      <DashboardCharts
        stageData={[{ id: 'new_lead', label: 'Yeni', count: 4, color: '#F39211' }]}
        countryData={[{ country: 'Almanya', count: 3 }]}
      />,
    );
    expect(screen.queryByText('Henüz aktif aşamada müşteri yok.')).not.toBeInTheDocument();
    expect(screen.queryByText('Henüz ülke verisi yok.')).not.toBeInTheDocument();
  });
});
