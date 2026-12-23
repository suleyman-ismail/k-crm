import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppShell } from './AppShell';
import { DASHBOARD_TAB_ID, makeSectionTab } from '@/domain/workspaceTabs';
import { useCrmStore } from '@/store/useCrmStore';

describe('AppShell mobile bottom navigation permissions', () => {
  beforeEach(() => {
    localStorage.clear();
    useCrmStore.setState({
      activeTab: 'dashboard',
      workspaceTabs: [makeSectionTab('dashboard')],
      activeWorkspaceTabId: DASHBOARD_TAB_ID,
      customers: [],
      notifications: [],
      customerMessages: [],
      inboundEmails: [],
      tasks: [],
      user: {
        id: 'usr_1',
        username: 'suleyman',
        fullName: 'Süleyman İsmail',
        email: 'suleyman@kadnargroup.com',
        role: 'SALES',
        canViewCosts: false,
        active: true,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    });
  });

  it('shows mobile + FAB inside a 5-column bottom bar for writers', () => {
    render(
      <AppShell>
        <div>Content</div>
      </AppShell>,
    );

    const nav = screen.getByRole('navigation', { name: 'Mobil alt hızlı erişim menüsü' });
    const grid = nav.firstElementChild;
    expect(grid?.className).toContain('grid-cols-5');
    expect(screen.getByRole('button', { name: 'Hızlı Yeni Müşteri Ekle' })).toBeInTheDocument();
  });

  it('hides mobile + FAB and uses a 4-column bottom bar for VIEWER role', () => {
    useCrmStore.setState({
      user: {
        ...useCrmStore.getState().user!,
        role: 'VIEWER',
      },
    });

    render(
      <AppShell>
        <div>Content</div>
      </AppShell>,
    );

    const nav = screen.getByRole('navigation', { name: 'Mobil alt hızlı erişim menüsü' });
    const grid = nav.firstElementChild;
    expect(grid?.className).toContain('grid-cols-4');
    expect(screen.queryByRole('button', { name: 'Hızlı Yeni Müşteri Ekle' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Alt menü: Pano' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Alt menü: Günlük' })).toBeInTheDocument();
  });
});
