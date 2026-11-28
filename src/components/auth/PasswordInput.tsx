import React, { useState } from 'react';
import { Check, Eye, EyeOff, X } from 'lucide-react';
import { evaluatePasswordStrength } from '../../utils/authValidation';

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  error?: string;
  showStrength?: boolean;
  required?: boolean;
}

export function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder = 'Enter your password',
  autoComplete = 'current-password',
  error,
  showStrength = false,
  required = true,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? evaluatePasswordStrength(value) : null;

  const strengthColors = [
    'bg-slate-200',
    'bg-red-500',
    'bg-orange-500',
    'bg-amber-500',
    'bg-emerald-500',
    'bg-[#16834B]',
  ];

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-[#252A42]">
        {label} {required && <span className="text-red-600">*</span>}
      </label>

      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full pr-11 pl-4 py-2.5 text-sm rounded-xl border bg-white text-[#252A42] placeholder:text-[#68718A] focus:outline-none focus:ring-3 focus:ring-[#22256F]/10 ${
            error
              ? 'border-red-400 focus:border-red-500'
              : 'border-[#E5E7EF] focus:border-[#22256F]'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#68718A] hover:text-[#22256F]"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {showStrength && strength && value.length > 0 && (
        <div className="pt-2 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#68718A]">Password strength</span>
            <span
              className={`font-bold ${
                strength.score >= 4
                  ? 'text-[#16834B]'
                  : strength.score >= 3
                  ? 'text-amber-700'
                  : 'text-red-600'
              }`}
            >
              {strength.label}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  idx <= strength.score ? strengthColors[strength.score] : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1 text-xs">
            {[
              { ok: strength.criteria.minLength, text: 'At least 8 characters' },
              { ok: strength.criteria.hasUppercase, text: 'One uppercase letter (A–Z)' },
              { ok: strength.criteria.hasLowercase, text: 'One lowercase letter (a–z)' },
              { ok: strength.criteria.hasNumber, text: 'One number (0–9)' },
              { ok: strength.criteria.hasSpecialChar, text: 'One special character (!@#$...)' },
            ].map((rule) => (
              <li
                key={rule.text}
                className={`flex items-center gap-1.5 ${
                  rule.ok ? 'text-[#16834B] font-medium' : 'text-[#68718A]'
                }`}
              >
                {rule.ok ? (
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <X className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                )}
                <span>{rule.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
