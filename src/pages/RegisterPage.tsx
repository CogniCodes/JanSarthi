import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Mail, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { validateRegistrationInput } from '../utils/authValidation';
import { PasswordInput } from '../components/auth/PasswordInput';
import { JanSarthiLogo } from '../components/illustrations/CivicIllustrations';

export function RegisterPage() {
  const { register } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const errors = validateRegistrationInput({ fullName, email, password, confirmPassword });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await register({ fullName, email, password });
      navigate('/profile/setup', { replace: true });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to create account. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="max-w-lg mx-auto bg-white border border-[#E5E7EF] rounded-3xl p-7 sm:p-9 shadow-sm">
        <div className="mb-6">
          <JanSarthiLogo />
          <h1 className="text-2xl font-extrabold text-[#22256F] mt-5">Create your citizen account</h1>
          <p className="text-sm text-[#68718A] mt-1">
            Register with your email and password to complete your household profile and receive
            personalised welfare scheme suggestions.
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
            <label htmlFor="reg-fullname" className="block text-sm font-semibold text-[#252A42]">
              Full Name <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <UserIcon
                className="w-4 h-4 text-[#68718A] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="reg-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                placeholder="e.g. Rohit Kumar"
                aria-invalid={Boolean(fieldErrors.fullName)}
                className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border bg-white text-[#252A42] placeholder:text-[#68718A] focus:outline-none focus:ring-3 focus:ring-[#22256F]/10 ${
                  fieldErrors.fullName ? 'border-red-400' : 'border-[#E5E7EF] focus:border-[#22256F]'
                }`}
              />
            </div>
            {fieldErrors.fullName && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-sm font-semibold text-[#252A42]">
              Email Address <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-[#68718A] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="reg-email"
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
            id="reg-password"
            label="Password"
            value={password}
            onChange={setPassword}
            placeholder="Create a strong password"
            autoComplete="new-password"
            error={fieldErrors.password}
            showStrength
          />

          <PasswordInput
            id="reg-confirm-password"
            label="Confirm Password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            error={fieldErrors.confirmPassword}
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#22256F] text-white text-sm font-bold hover:bg-[#171B54] disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create Account & Continue'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E5E7EF] text-center text-sm text-[#68718A]">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#22256F] hover:text-[#F28C28]">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
