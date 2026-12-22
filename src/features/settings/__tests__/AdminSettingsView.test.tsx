import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSettingsView } from '@/features/settings/AdminSettingsView';
import { useCrmStore } from '@/store/useCrmStore';

describe('AdminSettingsView (compact layout)', () => {
  beforeEach(() => {
    useCrmStore.setState({
      user: {
        id: 'u_admin',
        username: 'suleyman',
        fullName: 'Süleyman İsmail',
        email: 'export@kadnargroup.com',
        role: 'SUPER_ADMIN',
        canViewCosts: true,
        active: true,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      users: [
        {
          id: 'u_admin',
          username: 'suleyman',
          fullName: 'Süleyman İsmail',
          email: 'export@kadnargroup.com',
          role: 'SUPER_ADMIN',
          canViewCosts: true,
          active: true,
          createdAt: '2026-12-01T00:00:00.000Z',
        },
        {
          id: 'u_sales',
          username: 'busra',
          fullName: 'Büşra Kaya',
          email: 'busra@kadnargroup.com',
          role: 'SALES',
          canViewCosts: false,
          active: true,
          createdAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      backupStatus: {
        lastBackupAt: '',
        lastBackupUrl: '',
        backupCount: 0,
        autoSchedule: 'Her gece 03:00',
      },
    });
  });

  const renderView = () =>
    render(
      <AdminSettingsView
        pushState="granted"
        canInstallPwa={false}
        onEnablePush={vi.fn().mockResolvedValue({ ok: true, message: 'ok' })}
        onSendTestPush={vi.fn().mockResolvedValue({ ok: true, message: 'ok' })}
        onInstallPwa={vi.fn().mockResolvedValue(true)}
      />,
    );

  it('keeps password form, new user form, API URL, and old changelog collapsed by default', () => {
    renderView();

    // Account tab: password form starts collapsed
    const accountTab = screen.getByRole('tab', { name: 'Hesap' });
    expect(accountTab).toHaveAttribute('aria-controls', 'settings-panel-account');
    expect(screen.queryByPlaceholderText('Mevcut Parola *')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Kendi Parolamı Değiştir/ }));
    expect(screen.getByPlaceholderText('Mevcut Parola *')).toBeInTheDocument();

    // Team tab: add-user form and row secondary actions start collapsed
    fireEvent.click(screen.getByRole('tab', { name: 'Ekip' }));
    expect(screen.queryByLabelText('Yeni kullanıcı ad soyad')).not.toBeInTheDocument();
    expect(screen.queryByText('Şifre Sıfırla')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Yeni Üye/ }));
    expect(screen.getByLabelText('Yeni kullanıcı ad soyad')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Büşra Kaya diğer işlemler' }));
    expect(screen.getByText('Şifre Sıfırla')).toBeInTheDocument();

    // System tab: API URL and older changelog entries start collapsed
    fireEvent.click(screen.getByRole('tab', { name: 'Sistem' }));
    expect(screen.queryByLabelText('Apps Script Web App URL')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Gelişmiş: API Bağlantısı/ }));
    expect(screen.getByLabelText('Apps Script Web App URL')).toBeInTheDocument();
  });

  it('shows a clear empty state for non-admin users when no other active teammate exists', () => {
    useCrmStore.setState({
      user: {
        id: 'u_solo',
        username: 'solo',
        fullName: 'Solo Üye',
        email: 'solo@kadnargroup.com',
        role: 'SALES',
        canViewCosts: false,
        active: true,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      users: [
        {
          id: 'u_solo',
          username: 'solo',
          fullName: 'Solo Üye',
          email: 'solo@kadnargroup.com',
          role: 'SALES',
          canViewCosts: false,
          active: true,
          createdAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    });

    renderView();
    fireEvent.click(screen.getByRole('tab', { name: 'Ekip' }));
    expect(screen.getByText('Henüz başka aktif ekip üyesi bulunmuyor.')).toBeInTheDocument();
  });
});
