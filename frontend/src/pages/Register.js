import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    user_type: 'advertiser',
    first_name: '',
    last_name: '',
    company_name: '',
    country: 'Kenya',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    const { confirmPassword, ...registerData } = formData;
    const result = await register(registerData);

    if (result.success) {
      navigate('/dashboard');
      return;
    }

    setError(result.message);
    setLoading(false);
  };

  return (
    <div className="aa-auth aa-auth--register">
      <aside className="aa-auth__story">
        <Link to="/" className="aa-brand aa-brand--inverse" aria-label="AfriAds home">
          <span className="aa-brand__mark">A</span>
          <span className="aa-brand__name">afriads<span>.</span></span>
        </Link>
        <div className="aa-auth__story-copy">
          <span className="aa-home-eyebrow">Join the network</span>
          <h1>Better media starts with better connections.</h1>
          <p>Bring your brand or your audience to a marketplace designed to make local media easier to buy, sell, and measure.</p>
        </div>
        <div className="aa-auth__story-foot">
          <span>ADVERTISERS · PUBLISHERS</span>
          <span>Built for East Africa</span>
        </div>
      </aside>

      <main className="aa-auth__form-wrap">
        <div className="aa-auth__form">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="aa-brand aa-auth__mobile-brand" aria-label="AfriAds home">
              <span className="aa-brand__mark">A</span>
              <span className="aa-brand__name">afriads<span>.</span></span>
            </Link>
            <Link to="/login" className="aa-public-nav__signin ml-auto">Sign in</Link>
          </div>

          <span className="section-kicker">Create your workspace</span>
          <h2>Start with your side of the network.</h2>
          <p>Set up an account. You can get your workspace ready in a few minutes.</p>

          {error && <div className="aa-auth__error" role="alert">{error}</div>}

          <form onSubmit={handleSubmit} className="mt-7 grid gap-4">
              <div>
                <span className="form-label">I want to</span>
                <span className="aa-role-choice mt-2">
                  <label>
                    <input type="radio" name="user_type" value="advertiser" checked={formData.user_type === 'advertiser'} onChange={handleChange} />
                    <strong>Advertise</strong>
                    <span>Reach audiences with campaigns</span>
                  </label>
                  <label>
                    <input type="radio" name="user_type" value="publisher" checked={formData.user_type === 'publisher'} onChange={handleChange} />
                    <strong>Monetize</strong>
                    <span>Earn from your website traffic</span>
                  </label>
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <label>
                  <span className="form-label">First name</span>
                  <input name="first_name" value={formData.first_name} onChange={handleChange} required autoComplete="given-name" className="form-input mt-2" />
                </label>
                <label>
                  <span className="form-label">Last name</span>
                  <input name="last_name" value={formData.last_name} onChange={handleChange} required autoComplete="family-name" className="form-input mt-2" />
                </label>
              </div>

              <label>
                <span className="form-label">Company name</span>
                <input name="company_name" value={formData.company_name} onChange={handleChange} autoComplete="organization" className="form-input mt-2" />
              </label>

              <div className="grid gap-5 sm:grid-cols-2">
                <label>
                  <span className="form-label">Email address</span>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} required autoComplete="email" className="form-input mt-2" />
                </label>
                <label>
                  <span className="form-label">Country</span>
                  <select name="country" value={formData.country} onChange={handleChange} className="form-input mt-2">
                    <option value="Kenya">Kenya</option>
                    <option value="Uganda">Uganda</option>
                    <option value="Tanzania">Tanzania</option>
                    <option value="Rwanda">Rwanda</option>
                    <option value="Nigeria">Nigeria</option>
                    <option value="South Africa">South Africa</option>
                  </select>
                </label>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <label>
                  <span className="form-label">Password</span>
                  <input type="password" name="password" value={formData.password} onChange={handleChange} required autoComplete="new-password" className="form-input mt-2" />
                </label>
                <label>
                  <span className="form-label">Confirm password</span>
                  <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} required autoComplete="new-password" className="form-input mt-2" />
                </label>
              </div>

              <button type="submit" disabled={loading} className="btn-primary mt-2 w-full justify-center">
                {loading ? 'Creating account...' : 'Create account'}
              </button>
            </form>

          <div className="aa-auth__footer">
            By creating an account, you agree to operate within the AfriAds network standards.
          </div>
        </div>
      </main>
    </div>
  );
};

export default Register;
