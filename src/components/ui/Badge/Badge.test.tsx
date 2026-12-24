import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from './Badge';

describe('Badge', () => {
  it('renders badge variants cleanly', () => {
    render(<Badge variant="passive">Pasif</Badge>);
    const el = screen.getByText('Pasif');
    expect(el).toBeInTheDocument();
    expect(el.className).toContain('rounded-full');
  });
});
