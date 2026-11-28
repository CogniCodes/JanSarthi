import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { isValidEmail } from '../utils/authValidation';
import { janSarthiApi } from '../services/apiClient';
import { JanSarthiLogo } from '../components/illustrations/CivicIllustrations';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await janSarthiApi.requestPasswordReset(email);
      setSuccessMessage(res.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not send reset link right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="max-w-md mx-auto bg-white border border-[#E5E7EF] rounded-3xl p-7 sm:p-9 shadow-sm">
        <JanSarthiLogo />
        <h1 className="text-2xl font-extrabold text-[#22256F] mt-5">Reset your password</h1>
        <p className="text-sm text-[#68718A] mt-1">
          Enter your registered email address and we will send you a secure password reset link.
        </p>

        {successMessage ? (
          <div className="mt-6 p-5 rounded-2xl bg-[#EEF7ED] border border-[#16834B]/25 space-y-3">
            <div className="flex items-start gap-2.5 text-[#16834B]">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold">Reset link sent</h2>
                <p className="text-xs text-[#252A42] mt-1 leading-relaxed">{successMessage}</p>
              </div>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#22256F] hover:underline pt-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="reset-email" className="block text-sm font-semibold text-[#252A42]">
                Registered Email Address <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#68718A] absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#E5E7EF] bg-white text-[#252A42] focus:outline-none focus:border-[#22256F]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-5 py-3 rounded-xl bg-[#22256F] text-white text-sm font-bold hover:bg-[#171B54] disabled:opacity-60"
            >
              {submitting ? 'Sending reset link...' : 'Send Password Reset Link'}
            </button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-[#E5E7EF] text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#22256F] hover:text-[#F28C28]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
