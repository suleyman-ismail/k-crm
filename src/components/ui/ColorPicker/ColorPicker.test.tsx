import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ColorPicker } from './ColorPicker';

describe('ColorPicker', () => {
  it('renders accessible color swatches and notifies selection', () => {
    const onChange = vi.fn();
    render(<ColorPicker value="white" onChange={onChange} />);

    const amberBtn = screen.getByRole('radio', { name: /Kadnar Amber/i });
    expect(amberBtn).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(amberBtn);
    expect(onChange).toHaveBeenCalledWith('amber');
  });
});
