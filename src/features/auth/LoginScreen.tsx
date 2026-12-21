import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Link2, Lock, ShieldCheck, User, CheckCircle2 } from 'lucide-react';
import {
  crmApi,
  getConfiguredApiUrl,
  isLocalFirstRunRequired,
  setConfiguredApiUrl,
} from '@/data/apiClient';
import { loginInputSchema, createUserInputSchema } from '@/schemas/crmSchemas';
import { useCrmStore } from '@/store/useCrmStore';

export function LoginScreen() {
  const login = useCrmStore((s) => s.login);
  const setupLocalAdmin = useCrmStore((s) => s.setupLocalAdmin);

  const [apiUrl, setApiUrl] = useState(() => getConfiguredApiUrl());
  const [showConn, setShowConn] = useState(false);
  const [connStatus, setConnStatus] = useState<string>('');
  const [testingConn, setTestingConn] = useState(false);

  const [firstRun, setFirstRun] = useState(() => isLocalFirstRunRequired());
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSaveConnection = async () => {
    setError('');
    setConnStatus('');
    const trimmed = apiUrl.trim();
    if (!trimmed) {
      setConfiguredApiUrl('');
      setFirstRun(isLocalFirstRunRequired());
      setConnStatus('Yerel çalışma moduna geçildi.');
      return;
    }
    setTestingConn(true);
    try {
      const info = await crmApi.checkConnection(trimmed);
      setConfiguredApiUrl(trimmed);
      setFirstRun(false);
      setConnStatus(
        info.initialized
          ? `Google Drive bağlantısı doğrulandı (v${info.version}).`
          : 'Bağlantı var ancak Apps Script içinde setupKCRM çalıştırılmalıdır.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Apps Script bağlantısı doğrulanamadı.');
    } finally {
      setTestingConn(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (firstRun) {
        const parsed = createUserInputSchema.safeParse({
          username,
          password,
          fullName,
          email,
          role: 'SUPER_ADMIN',
          canViewCosts: true,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? 'Bilgileri kontrol edin.');
          setSubmitting(false);
          return;
        }
        await setupLocalAdmin({
          username: parsed.data.username,
          password: parsed.data.password,
          fullName: parsed.data.fullName,
          email: parsed.data.email,
        });
      } else {
        const parsed = loginInputSchema.safeParse({ username, password });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? 'Kullanıcı adı ve parola gereklidir.');
          setSubmitting(false);
          return;
        }
        await login(parsed.data.username, parsed.data.password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş yapılamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#1D1D1D] px-4 py-8 text-white">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <img
            src="./icon-192.png"
            alt="K CRM logosu"
            className="h-20 w-20 rounded-2xl shadow-xl ring-2 ring-[#F39211]/50"
          />
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
            K CRM
          </h1>
          <p className="mt-1 text-xs font-medium uppercase tracking-widest text-[#F39211]">
            Kadnar Group · B2B İhracat Yönetimi
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-6 shadow-2xl">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-white">
              {firstRun ? 'İlk Kurulum — Süper Admin Hesabı' : 'Ekip Girişi'}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {firstRun
                ? 'K CRM yönetici kullanıcı adınızı ve parolanızı belirleyin. Daha sonra ekip üyeleri ve diğer adminleri panelden ekleyebilirsiniz.'
                : 'Size tanımlanan kullanıcı adı ve parola ile oturum açın.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {firstRun && (
              <>
                <div>
                  <label
                    htmlFor="setup-fullname"
                    className="mb-1 block text-xs font-semibold text-zinc-300"
                  >
                    Ad Soyad
                  </label>
                  <input
                    id="setup-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Örn. Süleyman İsmail"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#F39211] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="setup-email"
                    className="mb-1 block text-xs font-semibold text-zinc-300"
                  >
                    E-posta (Takvim / Hatırlatma için)
                  </label>
                  <input
                    id="setup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="export@kadnargroup.com"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#F39211] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="mb-1 block text-xs font-semibold text-zinc-300"
              >
                Kullanıcı Adı
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="kullanici.adi"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-2.5 ps-10 pe-3.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#F39211] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1 block text-xs font-semibold text-zinc-300"
              >
                Parola
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={firstRun ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-2.5 ps-10 pe-11 text-sm text-white placeholder:text-zinc-500 focus:border-[#F39211] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Parolayı gizle' : 'Parolayı göster'}
                  className="absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs font-medium text-rose-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="kcrm-orange-btn flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm transition disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {submitting
                ? 'Lütfen bekleyin...'
                : firstRun
                  ? 'Süper Admin Hesabını Oluştur ve Gir'
                  : 'Giriş Yap'}
            </button>
          </form>

          <div className="mt-5 border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={() => setShowConn((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-medium text-zinc-400 hover:text-[#F39211]"
            >
              <span className="inline-flex items-center gap-1.5">
                <Link2 className="h-3.5 w-3.5" />
                Google Drive (Apps Script) Sunucu Bağlantısı
              </span>
              <span>{getConfiguredApiUrl() ? 'Bağlı' : 'Yerel Mod'}</span>
            </button>

            {showConn && (
              <div className="mt-3 space-y-2.5 rounded-xl bg-zinc-950 p-3 border border-zinc-800">
                <label htmlFor="gas-url" className="block text-[11px] text-zinc-400">
                  Apps Script Web App URL (ekip senkronizasyonu & Drive yedeği için)
                </label>
                <input
                  id="gas-url"
                  type="url"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#F39211] focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={testingConn}
                    onClick={() => void handleSaveConnection()}
                    className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
                  >
                    {testingConn ? 'Doğrulanıyor...' : 'Bağlantıyı Kaydet'}
                  </button>
                  {connStatus && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {connStatus}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-zinc-500">
          Kadnar Group · 2016&apos;dan beri 39 ülkeye ihracat · kadnargroup.com
        </p>
      </div>
    </div>
  );
}
