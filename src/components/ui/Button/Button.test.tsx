import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from './Button';

describe('Button', () => {
  it('renders with default Kadnar Group variant and accessible name', () => {
    render(<Button>Kaydet</Button>);
    const btn = screen.getByRole('button', { name: 'Kaydet' });
    expect(btn).toBeInTheDocument();
    expect(btn.className).toContain('bg-[#F39211]');
  });

  it('supports outline and sm variants', () => {
    render(
      <Button variant="outline" size="sm" aria-label="Kapat">
        Kapat
      </Button>,
    );
    const btn = screen.getByRole('button', { name: 'Kapat' });
    expect(btn.className).toContain('border');
    expect(btn.className).toContain('h-8');
  });
});
