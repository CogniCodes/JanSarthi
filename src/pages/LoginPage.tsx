import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { validateLoginInput } from '../utils/authValidation';
import { PasswordInput } from '../components/auth/PasswordInput';
import { JanSarthiLogo } from '../components/illustrations/CivicIllustrations';

export function LoginPage() {
  const { login } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const errors = validateLoginInput({ email, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login({ email, password, rememberMe });
      if (!user.hasCompletedHouseholdProfile) {
        navigate('/profile/setup', { replace: true });
      } else if (fromPath) {
        navigate(fromPath, { replace: true });
      } else {
        navigate('/recommendations', { replace: true });
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="max-w-md mx-auto bg-white border border-[#E5E7EF] rounded-3xl p-7 sm:p-9 shadow-sm">
        <div className="mb-6">
          <JanSarthiLogo />
          <h1 className="text-2xl font-extrabold text-[#22256F] mt-5">Sign in to JanSarthi</h1>
          <p className="text-sm text-[#68718A] mt-1">
            Use your registered email address and password to access your household profile and
            scheme recommendations.
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-sm font-semibold text-[#252A42]">
              Email Address <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-[#68718A] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="name@example.com"
                aria-invalid={Boolean(fieldErrors.email)}
                className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border bg-white text-[#252A42] placeholder:text-[#68718A] focus:outline-none focus:ring-3 focus:ring-[#22256F]/10 ${
                  fieldErrors.email ? 'border-red-400' : 'border-[#E5E7EF] focus:border-[#22256F]'
                }`}
              />
            </div>
            {fieldErrors.email && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <PasswordInput
            id="login-password"
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            error={fieldErrors.password}
          />

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-[#252A42] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-[#E5E7EF] accent-[#22256F]"
              />
              <span>Remember me</span>
            </label>
            <Link
              to="/forgot-password"
              className="text-sm font-semibold text-[#22256F] hover:text-[#F28C28] transition-colors"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#22256F] text-white text-sm font-bold hover:bg-[#171B54] disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Login'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E5E7EF] text-center text-sm text-[#68718A]">
          New to JanSarthi?{' '}
          <Link to="/register" className="font-bold text-[#22256F] hover:text-[#F28C28]">
            Create Account
          </Link>
        </div>

        {/* Helpful preview note without bypassing validation */}
        <div className="mt-5 p-3.5 rounded-xl bg-[#FFFCF7] border border-[#E5E7EF] text-xs text-[#68718A] space-y-1">
          <p className="font-bold text-[#252A42] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#16834B]" aria-hidden="true" />
            Development Preview Account
          </p>
          <p>
            You can register a new account or sign in with{' '}
            <span className="font-mono text-[#22256F]">rohit.kumar@example.in</span> /{' '}
            <span className="font-mono text-[#22256F]">JanSarthi@2026</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
