import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './DropdownMenu';

describe('DropdownMenu', () => {
  it('renders trigger cleanly and shows items when open', () => {
    render(
      <DropdownMenu open modal={false}>
        <DropdownMenuTrigger asChild>
          <button type="button">Seçenekler</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Düzenle</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(screen.getByRole('button', { name: 'Seçenekler' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Düzenle' })).toBeInTheDocument();
  });
});
