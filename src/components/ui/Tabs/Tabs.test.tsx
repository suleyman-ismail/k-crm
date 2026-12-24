import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './Tabs';

describe('Tabs', () => {
  it('renders accessible tabs and shows active content', () => {
    render(
      <Tabs defaultValue="active">
        <TabsList aria-label="Durum">
          <TabsTrigger value="active">Aktif</TabsTrigger>
          <TabsTrigger value="passive">Pasif</TabsTrigger>
        </TabsList>
        <TabsContent value="active">Aktif liste</TabsContent>
        <TabsContent value="passive">Pasif liste</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole('tab', { name: 'Aktif' })).toHaveAttribute('data-state', 'active');
    expect(screen.getByText('Aktif liste')).toBeInTheDocument();
  });
});
