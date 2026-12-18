// src/pages/Login.js
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { isAdminDomain, MAIN_SITE_URL } from '../utils/domain';

const Login = () => {
  const navigate = useNavigate();
  const { login, adminLogin } = useAuth();
  const adminPortal = isAdminDomain();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  return (
    <div className="aa-auth">
      <aside className="aa-auth__story">
        <Link to={adminPortal ? '/login' : '/'} className="aa-brand aa-brand--inverse" aria-label="AfriAds home">
          <span className="aa-brand__mark">A</span>
          <span className="aa-brand__name">afriads<span>.</span></span>
        </Link>
        <div className="aa-auth__story-copy">
          <span className="aa-home-eyebrow">
            {adminPortal ? 'Admin operations' : 'Good to have you back'}
          </span>
          <h1>
            {adminPortal ? 'Network control & moderation.' : 'Your market is already in motion.'}
          </h1>
          <p>
            {adminPortal
              ? 'Review publisher sites, moderate campaign creatives, and defend traffic quality across AfriAds.'
              : 'Pick up where you left off. Your campaigns, audience signals, and publisher network are all in one place.'}
          </p>
        </div>
        <div className="aa-auth__story-foot">
          <span>AFRIADS · EAST AFRICA</span>
          <span>{adminPortal ? 'Restricted admin console' : 'One network. More signal.'}</span>
        </div>
      </aside>

      <main className="aa-auth__form-wrap">
        <div className="aa-auth__form">
          <Link to={adminPortal ? '/login' : '/'} className="aa-brand aa-auth__mobile-brand" aria-label="AfriAds home">
            <span className="aa-brand__mark">A</span>
            <span className="aa-brand__name">afriads<span>.</span></span>
          </Link>

          <span className="section-kicker">{adminPortal ? 'Restricted portal' : 'Workspace access'}</span>
          <h2>{adminPortal ? 'Admin sign in.' : 'Welcome back.'}</h2>
          <p>
            {adminPortal
              ? 'Sign in with an authorized AfriAds administrator account.'
              : 'Sign in to pick up your work across the AfriAds network.'}
          </p>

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
                {loading
                  ? 'Signing in...'
                  : adminPortal
                    ? 'Sign in to admin console'
                    : 'Sign in to workspace'}
              </button>
            </form>

          <div className="aa-auth__footer">
            {adminPortal ? (
              <>Not an administrator? <a href={MAIN_SITE_URL}>Go to AfriAds main site</a></>
            ) : (
              <>New to the network? <Link to="/register">Create an account</Link></>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
