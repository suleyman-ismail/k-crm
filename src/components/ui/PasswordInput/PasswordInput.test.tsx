import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PasswordInput } from './PasswordInput';

describe('PasswordInput', () => {
  it('toggles between masked password and visible plain text with accessible labels', () => {
    const onChange = vi.fn();
    render(
      <PasswordInput
        id="test-pwd"
        value="Kadnar2026!"
        onChange={onChange}
        ariaLabel="Başlangıç Parolası"
      />,
    );

    const input = screen.getByLabelText('Başlangıç Parolası') as HTMLInputElement;
    expect(input.type).toBe('password');

    const toggle = screen.getByRole('button', { name: 'Parolayı göster' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(toggle);
    expect(input.type).toBe('text');
    expect(screen.getByRole('button', { name: 'Parolayı gizle' }).getAttribute('aria-pressed')).toBe(
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Parolayı gizle' }));
    expect(input.type).toBe('password');
  });
});
