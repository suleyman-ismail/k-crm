import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card, CardContent, CardHeader, CardTitle } from './Card';

describe('Card', () => {
  it('renders Card structure cleanly', () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Özet</CardTitle>
        </CardHeader>
        <CardContent>12 aktif müşteri</CardContent>
      </Card>,
    );
    expect(screen.getByText('Özet')).toBeInTheDocument();
    expect(screen.getByText('12 aktif müşteri')).toBeInTheDocument();
  });
});
