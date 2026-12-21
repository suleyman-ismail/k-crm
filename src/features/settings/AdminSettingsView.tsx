import { useState, type FormEvent } from 'react';
import {
  BellRing,
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  KeyRound,
  Link2,
  LogOut,
  Shield,
  Smartphone,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { APP_VERSION, CHANGELOG_RELEASES, ROLE_LABELS } from '@/domain/constants';
import { canAssignRole, canManageUsers } from '@/domain/permissions';
import {
  crmApi,
  getConfiguredApiUrl,
  setConfiguredApiUrl,
} from '@/data/apiClient';
import { createUserInputSchema } from '@/schemas/crmSchemas';
import { useCrmStore } from '@/store/useCrmStore';
import type { UserRole } from '@/types/crm';

interface AdminSettingsViewProps {
  pushState: 'unsupported' | 'default' | 'granted' | 'denied';
  canInstallPwa: boolean;
  onEnablePush: () => Promise<{ ok: boolean; message: string }>;
  onInstallPwa: () => Promise<boolean>;
}

export function AdminSettingsView({
  pushState,
  canInstallPwa,
  onEnablePush,
  onInstallPwa,
}: AdminSettingsViewProps) {
  const user = useCrmStore((s) => s.user);
  const users = useCrmStore((s) => s.users);
  const backupStatus = useCrmStore((s) => s.backupStatus);
  const createUser = useCrmStore((s) => s.createUser);
  const updateUser = useCrmStore((s) => s.updateUser);
  const resetUserPassword = useCrmStore((s) => s.resetUserPassword);
  const triggerBackupNow = useCrmStore((s) => s.triggerBackupNow);
  const logout = useCrmStore((s) => s.logout);
  const pushToast = useCrmStore((s) => s.pushToast);

  const isAdmin = canManageUsers(user);

  // Add new user form
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('SALES');
  const [newCanViewCosts, setNewCanViewCosts] = useState(false);
  const [userFormErr, setUserFormErr] = useState('');

  // Drive Apps Script connection
  const [gasUrl, setGasUrl] = useState(() => getConfiguredApiUrl());
  const [testingUrl, setTestingUrl] = useState(false);
  const [backingUp, setBackingUp] = useState(false);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setUserFormErr('');
    const parsed = createUserInputSchema.safeParse({
      username: newUsername,
      password: newPassword,
      fullName: newFullName,
      email: newEmail,
      role: newRole,
      canViewCosts: newRole === 'ADMIN' || newRole === 'SUPER_ADMIN' ? true : newCanViewCosts,
    });
    if (!parsed.success) {
      setUserFormErr(parsed.error.issues[0]?.message ?? 'Bilgileri kontrol edin.');
      return;
    }
    try {
      await createUser(parsed.data);
      setNewUsername('');
      setNewPassword('');
      setNewFullName('');
      setNewEmail('');
      setNewRole('SALES');
      setNewCanViewCosts(false);
    } catch (err) {
      setUserFormErr(err instanceof Error ? err.message : 'Kullanıcı oluşturulamadı.');
    }
  };

  const handleResetPwd = async (id: string, name: string) => {
    const pwd = window.prompt(`${name} için yeni parolayı girin (en az 6 karakter):`);
    if (!pwd || pwd.length < 6) return;
    await resetUserPassword(id, pwd);
  };

  const handleSaveGasUrl = async () => {
    const trimmed = gasUrl.trim();
    if (!trimmed) {
      setConfiguredApiUrl('');
      pushToast('info', 'Yerel çalışma moduna geçildi.');
      return;
    }
    setTestingUrl(true);
    try {
      await crmApi.checkConnection(trimmed);
      setConfiguredApiUrl(trimmed);
      pushToast('success', 'Google Drive (Apps Script) bağlantısı kaydedildi.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Bağlantı doğrulanamadı.');
    } finally {
      setTestingUrl(false);
    }
  };

  const handleBackupNow = async () => {
    setBackingUp(true);
    try {
      await triggerBackupNow();
      if (!getConfiguredApiUrl()) {
        const json = crmApi.exportLocalSnapshotJson();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `K_CRM_Backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
    } finally {
      setBackingUp(false);
    }
  };

  const handlePushClick = async () => {
    const res = await onEnablePush();
    pushToast(res.ok ? 'success' : 'error', res.message);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900 dark:text-white">
            Yönetim &amp; Ayarlar
          </h1>
          <p className="text-xs text-zinc-500">
            {user?.fullName} · {user ? ROLE_LABELS[user.role] : ''} · K CRM v{APP_VERSION}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-zinc-900 dark:text-rose-300"
        >
          <LogOut className="h-4 w-4" />
          Çıkış Yap
        </button>
      </div>

      {/* Team & Role Management (Admin / Super Admin Only) */}
      {isAdmin && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#F39211]" />
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                Ekip Üyeleri &amp; Admin Yetkilendirme
              </h2>
              <p className="text-xs text-zinc-500">
                Yeni kullanıcı adı/parola oluşturun, istediğiniz kişiyi Admin yapın veya alış maliyeti yetkisini yönetin.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateUser} className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-950 space-y-3">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200">
              <UserPlus className="h-4 w-4 text-[#F39211]" /> Yeni Ekip Üyesi Ekle
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              <input
                type="text"
                required
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="Ad Soyad *"
                className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
              <input
                type="text"
                required
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="Kullanıcı adı * (örn. ahmet)"
                className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Başlangıç Parolası * (en az 6)"
                className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="E-posta (hatırlatmalar için)"
                className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
              />
              <select
                aria-label="Kullanıcı rolü"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="SALES">Satış Temsilcisi</option>
                <option value="ADMIN">Admin (Yönetici)</option>
                <option value="VIEWER">İzleyici (Salt Okunur)</option>
              </select>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-medium dark:border-zinc-700 dark:bg-zinc-900">
                <input
                  type="checkbox"
                  checked={newRole === 'ADMIN' || newCanViewCosts}
                  disabled={newRole === 'ADMIN'}
                  onChange={(e) => setNewCanViewCosts(e.target.checked)}
                  className="accent-[#F39211]"
                />
                Alış Maliyetini Görebilir
              </label>
            </div>
            {userFormErr && <p className="text-xs font-semibold text-rose-600">{userFormErr}</p>}
            <div className="flex justify-end">
              <button type="submit" className="kcrm-orange-btn rounded-xl px-4 py-2 text-xs">
                Kullanıcıyı Oluştur
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 p-3 text-xs dark:border-zinc-800"
              >
                <div>
                  <p className="font-bold text-zinc-900 dark:text-white">
                    {u.fullName}{' '}
                    <span className="font-normal text-zinc-500">(@{u.username})</span>
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {ROLE_LABELS[u.role]} · {u.canViewCosts ? 'Maliyet Yetkili' : 'Maliyet Gizli'}
                    {!u.active ? ' · PASİF' : ''}
                  </p>
                </div>

                {u.role !== 'SUPER_ADMIN' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`${u.fullName} rolünü değiştir`}
                      value={u.role}
                      onChange={(e) =>
                        void updateUser({
                          id: u.id,
                          role: e.target.value as UserRole,
                          canViewCosts: e.target.value === 'ADMIN' ? true : u.canViewCosts,
                        })
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-950"
                    >
                      {canAssignRole(user, 'ADMIN') && <option value="ADMIN">Admin</option>}
                      <option value="SALES">Satış</option>
                      <option value="VIEWER">İzleyici</option>
                    </select>

                    {u.role !== 'ADMIN' && (
                      <button
                        type="button"
                        onClick={() => void updateUser({ id: u.id, canViewCosts: !u.canViewCosts })}
                        className="rounded-lg border border-zinc-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                      >
                        {u.canViewCosts ? 'Maliyeti Gizle' : 'Maliyet İzni Ver'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleResetPwd(u.id, u.fullName)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Şifre Sıfırla
                    </button>

                    <button
                      type="button"
                      onClick={() => void updateUser({ id: u.id, active: !u.active })}
                      className="rounded-lg border border-zinc-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                    >
                      {u.active ? 'Dondur' : 'Aktifleştir'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Mobile PWA Install & Lock-Screen Push Notifications */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#F39211]" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Telefon Kurulumu &amp; Push Bildirimleri
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handlePushClick()}
              className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <BellRing className="h-4 w-4" />
              {pushState === 'granted' ? 'Bildirimler Aktif (Yenile)' : 'Telefon Bildirimlerini Aç'}
            </button>

            {canInstallPwa && (
              <button
                type="button"
                onClick={() => void onInstallPwa()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D1D1D] px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800"
              >
                <Download className="h-4 w-4 text-[#F39211]" />
                Telefona Uygulama Olarak İndir
              </button>
            )}
          </div>

          <div className="rounded-xl bg-zinc-50 p-3 text-xs text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 space-y-1">
            <p className="font-bold text-zinc-900 dark:text-white">
              iPhone (iOS) Kurulum &amp; Bildirim Adımları:
            </p>
            <p>1. Safari&apos;de alttaki <strong>Paylaş</strong> simgesine dokunup <strong>&quot;Ana Ekrana Ekle&quot;</strong> seçin.</p>
            <p>2. Ana ekrandaki <strong>K CRM</strong> ikonundan girip yukarıdaki <strong>Bildirimleri Aç</strong> butonuna basın.</p>
          </div>
        </section>

        {/* Google Drive Sync & Automatic Nightly Backup */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
          <div className="flex items-center gap-2">
            <CloudUpload className="h-5 w-5 text-emerald-600" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Google Drive Bağlantısı &amp; Otomatik Yedekleme
            </h2>
          </div>

          <div className="rounded-xl bg-zinc-50 p-3 text-xs dark:bg-zinc-950 space-y-1">
            <p className="font-semibold text-zinc-800 dark:text-zinc-200">
              Plan: {backupStatus.autoSchedule}
            </p>
            <p className="text-zinc-500">
              Son Yedek:{' '}
              {backupStatus.lastBackupAt
                ? new Date(backupStatus.lastBackupAt).toLocaleString('tr-TR')
                : 'Henüz yedek alınmadı'}
            </p>
            {backupStatus.lastBackupUrl && (
              <a
                href={backupStatus.lastBackupUrl}
                target="_blank"
                rel="noreferrer"
                className="kcrm-orange-text inline-flex items-center gap-1 font-semibold hover:underline"
              >
                Son Drive Yedeğini Aç <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                disabled={backingUp}
                onClick={() => void handleBackupNow()}
                className="kcrm-orange-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-60"
              >
                <CloudUpload className="h-4 w-4" />
                {backingUp ? 'Yedekleniyor...' : 'Şimdi Yedekle'}
              </button>
            )}
          </div>

          <div className="space-y-1.5 border-t border-zinc-200 pt-3 dark:border-zinc-800">
            <label htmlFor="settings-gas-url" className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              <Link2 className="h-3.5 w-3.5" /> Apps Script Web App URL
            </label>
            <div className="flex gap-2">
              <input
                id="settings-gas-url"
                type="url"
                value={gasUrl}
                onChange={(e) => setGasUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-950"
              />
              <button
                type="button"
                disabled={testingUrl}
                onClick={() => void handleSaveGasUrl()}
                className="rounded-xl bg-[#1D1D1D] px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-800"
              >
                {testingUrl ? '...' : 'Kaydet'}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Changelog History */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#F39211]" />
          <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
            Sürüm &amp; Güncelleme Geçmişi
          </h2>
        </div>
        {CHANGELOG_RELEASES.map((rel) => (
          <div key={rel.version} className="rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-950 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-900 dark:text-white">{rel.title}</span>
              <span className="text-zinc-500">{rel.releasedAt}</span>
            </div>
            <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
              {rel.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F39211]" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
