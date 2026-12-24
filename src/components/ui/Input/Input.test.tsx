import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Input } from './Input';

describe('Input', () => {
  it('renders accessible input with shadcn/ui focus styles', () => {
    render(<Input aria-label="Arama" placeholder="Müşteri ara..." />);
    const input = screen.getByLabelText('Arama');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('type', 'text');
    expect(input.className).toContain('rounded-xl');
  });
});
