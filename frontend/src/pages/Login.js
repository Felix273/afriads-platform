// src/pages/Login.js
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, Moon, ShieldAlert, Sun } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { isAdminDomain, MAIN_SITE_URL } from '../utils/domain';
import '../styles/adminSpatial.css';

const Login = () => {
  const navigate = useNavigate();
  const { login, adminLogin } = useAuth();
  const adminPortal = isAdminDomain();
  const [isDark, setIsDark] = useState(() => localStorage.getItem('afriads_admin_theme') === 'dark');
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const setTheme = (darkValue) => {
    setIsDark(darkValue);
    localStorage.setItem('afriads_admin_theme', darkValue ? 'dark' : 'light');
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = adminPortal
      ? await adminLogin(formData.email, formData.password)
      : await login(formData.email, formData.password);
    setLoading(false);

    if (result.success) {
      if (adminPortal) {
        navigate('/ad-ops');
      } else {
        navigate(result.user?.user_type === 'admin' ? '/admin/ad-ops' : '/dashboard');
      }
    } else {
      setError(result.message || 'Login failed');
    }
  };

  if (adminPortal) {
    return (
      <div className={`aa-spatial ${isDark ? 'is-dark' : ''}`}>
        <div className="aa-spatial__backdrop-glow" />

        <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-between px-4 py-6">
          {/* Top Floating Glass Bar */}
          <header className="flex w-full max-w-[820px] items-center justify-between rounded-full px-3.5 py-2 aa-spatial__pill">
            <div className="flex items-center gap-2.5 pl-1">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2f6f4e] text-xs font-bold text-white shadow-sm">
                A
              </span>
              <div className="leading-tight">
                <p className="text-xs font-semibold">afriads. admin</p>
                <p className="hidden text-[10px] opacity-65 sm:block">admin.afriads.co.ke</p>
              </div>
            </div>

            <div className="flex items-center rounded-full border border-white/35 bg-white/20 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTheme(false)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                  !isDark ? 'bg-white text-[#151713] shadow-sm' : 'opacity-75 hover:opacity-100'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme(true)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                  isDark ? 'bg-white text-[#151713] shadow-sm' : 'opacity-75 hover:opacity-100'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </button>
            </div>
          </header>

          {/* Main Spatial Bento Window */}
          <main className="my-8 grid w-full max-w-[820px] gap-4 p-4 sm:p-5 md:grid-cols-[0.92fr_1.08fr] aa-spatial__window">
            {/* Left Info Glass Tile */}
            <section className="flex flex-col justify-between p-6 aa-spatial__tile">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-[#22c55e]/20 px-3 py-1 text-[11px] font-semibold text-[#166534] dark:text-[#4ade80]">
                  <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
                  Restricted Portal
                </div>

                <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight">
                  Network control &amp; moderation.
                </h1>
                <p className="mt-3 text-xs leading-relaxed opacity-75">
                  Operate the AfriAds East Africa network from one spatial glass console—ad ops telemetry, publisher approvals, payments, users, and traffic defense.
                </p>
              </div>

              <div className="mt-6 space-y-2.5">
                {[
                  'Origin-isolated admin session',
                  'Role-verified administrator access',
                  '12-hour signed operator JWT',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium aa-spatial__subtile">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22c55e]" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Right Sign-in Glass Tile */}
            <section className="flex flex-col justify-center p-6 sm:p-7 aa-spatial__tile">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2f6f4e]/20 text-[#2f6f4e] dark:text-[#6ee7b7]">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold tracking-tight">Admin sign in</h2>
                  <p className="text-xs opacity-65">Authorized operators only</p>
                </div>
              </div>

              {error && (
                <div
                  className="mb-4 rounded-2xl bg-red-500/20 px-4 py-3 text-xs font-semibold text-red-700 dark:text-red-200"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="grid gap-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold opacity-80">Admin email</span>
                  <div className="aa-spatial__field">
                    <Mail className="h-4 w-4 shrink-0 opacity-60" />
                    <input
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      autoComplete="email"
                      placeholder="admin@afriads.com"
                      className="aa-spatial__field-input"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold opacity-80">Password</span>
                  <div className="aa-spatial__field">
                    <LockKeyhole className="h-4 w-4 shrink-0 opacity-60" />
                    <input
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={handleChange}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="aa-spatial__field-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="shrink-0 rounded-full p-1 opacity-65 transition hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/15"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#151713] px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-[#151713]"
                >
                  {loading ? 'Signing in...' : 'Sign in to admin console'}
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              <div className="mt-6 border-t border-white/30 pt-4 text-center text-xs opacity-75">
                Not an administrator?{' '}
                <a href={MAIN_SITE_URL} className="font-semibold underline underline-offset-4">
                  Go to AfriAds main site
                </a>
              </div>
            </section>
          </main>

          {/* Bottom Floating Pill */}
          <footer className="rounded-full px-5 py-2 text-[11px] font-semibold tracking-wider opacity-80 aa-spatial__pill">
            AFRIADS · EAST AFRICA · ADMIN CONSOLE
          </footer>
        </div>
      </div>
    );
  }

  return (
    <div className="aa-auth">
      <aside className="aa-auth__story">
        <Link to="/" className="aa-brand aa-brand--inverse" aria-label="AfriAds home">
          <span className="aa-brand__mark">A</span>
          <span className="aa-brand__name">afriads<span>.</span></span>
        </Link>
        <div className="aa-auth__story-copy">
          <span className="aa-home-eyebrow">Good to have you back</span>
          <h1>Your market is already in motion.</h1>
          <p>Pick up where you left off. Your campaigns, audience signals, and publisher network are all in one place.</p>
        </div>
        <div className="aa-auth__story-foot">
          <span>AFRIADS · EAST AFRICA</span>
          <span>One network. More signal.</span>
        </div>
      </aside>

      <main className="aa-auth__form-wrap">
        <div className="aa-auth__form">
          <Link to="/" className="aa-brand aa-auth__mobile-brand" aria-label="AfriAds home">
            <span className="aa-brand__mark">A</span>
            <span className="aa-brand__name">afriads<span>.</span></span>
          </Link>

          <span className="section-kicker">Workspace access</span>
          <h2>Welcome back.</h2>
          <p>Sign in to pick up your work across the AfriAds network.</p>

          {error && <div className="aa-auth__error" role="alert">{error}</div>}

          <form onSubmit={handleSubmit} className="grid gap-5">
            <label>
              <span className="form-label">Email address</span>
              <div className="relative mt-2">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777c72]" />
                <input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                  className="form-input pl-11"
                />
              </div>
            </label>

            <label>
              <span className="form-label">Password</span>
              <div className="relative mt-2">
                <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777c72]" />
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleChange}
                  required
                  autoComplete="current-password"
                  className="form-input pl-11 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#777c72] hover:bg-[#f1f4ee]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <button type="submit" disabled={loading} className="btn-primary mt-2 w-full justify-center">
              {loading ? 'Signing in...' : 'Sign in to workspace'}
            </button>
          </form>

          <div className="aa-auth__footer">
            New to the network? <Link to="/register">Create an account</Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
