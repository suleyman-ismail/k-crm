import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Select } from './Select';

describe('Select', () => {
  it('renders accessible select with shadcn/ui styling', () => {
    render(
      <Select aria-label="Filtre">
        <option value="all">Tümü</option>
        <option value="active">Aktif</option>
      </Select>,
    );
    const select = screen.getByLabelText('Filtre');
    expect(select).toBeInTheDocument();
    expect(select.className).toContain('rounded-xl');
  });
});
