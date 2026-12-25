import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Logo from '../../components/Logo';

const PK_PHONE_REGEX = /^(?:\+92|92|0)?3[0-9]{9}$/;

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanedPhone = form.phone.replace(/[\s\-()]/g, '');
    if (!PK_PHONE_REGEX.test(cleanedPhone)) {
      setError('Please enter a valid Pakistani mobile number (e.g. 03001234567).');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      navigate('/my-account', { replace: true });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err.message ||
          'Registration failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <div className="flex justify-center">
            <Logo size="md" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
            Create Your Account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Save your Pakistan delivery addresses and track Cash on Delivery orders.
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-rk-red">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={handleChange('name')}
              placeholder="Muhammad Ali"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none focus:ring-2 focus:ring-rk-green/15"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={handleChange('email')}
              placeholder="ali@example.com"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none focus:ring-2 focus:ring-rk-green/15"
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Mobile Number (Pakistan)
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              value={form.phone}
              onChange={handleChange('phone')}
              placeholder="03001234567"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none focus:ring-2 focus:ring-rk-green/15"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange('password')}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 pr-11 text-sm focus:border-rk-green focus:bg-white focus:outline-none focus:ring-2 focus:ring-rk-green/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              placeholder="Re-enter your password"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none focus:ring-2 focus:ring-rk-green/15"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rk-orange px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-rk-orange-dark disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Create Account
              </>
            )}
          </button>
        </form>

        <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-rk-green hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
