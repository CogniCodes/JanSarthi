import React from 'react';
import { Landmark, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { HouseholdProfile, LoanRecord, LoanTypeOption, YesNoOption } from '../../types';

interface Step7Props {
  profile: HouseholdProfile;
  onChange: (next: HouseholdProfile) => void;
}

const LOAN_TYPES: LoanTypeOption[] = [
  'Education',
  'Agriculture',
  'Housing',
  'Personal',
  'Vehicle',
  'Business',
  'Other',
];

export function Step7LoansFinancial({ profile, onChange }: Step7Props) {
  const lf = profile.loansAndFinance;

  function updateLF(patch: Partial<HouseholdProfile['loansAndFinance']>) {
    onChange({
      ...profile,
      loansAndFinance: {
        ...lf,
        ...patch,
      },
    });
  }

  function addLoan() {
    const newLoan: LoanRecord = {
      id: `loan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      memberId: profile.members[0]?.id ?? '',
      loanType: 'Agriculture',
      outstandingAmount: '',
      institutionName: '',
    };
    updateLF({
      hasActiveLoan: 'Yes',
      loans: [...lf.loans, newLoan],
    });
  }

  function updateLoan(loanId: string, patch: Partial<LoanRecord>) {
    updateLF({
      loans: lf.loans.map((l) => (l.id === loanId ? { ...l, ...patch } : l)),
    });
  }

  function removeLoan(loanId: string) {
    updateLF({
      loans: lf.loans.filter((l) => l.id !== loanId),
    });
  }

  return (
    <div className="space-y-6">
      {/* Active Loan Question */}
      <div className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-4">
        <fieldset className="space-y-3">
          <legend className="text-sm font-extrabold text-[#22256F]">
            Does any family member currently have an active loan?{' '}
            <span className="text-red-600">*</span>
          </legend>
          <div className="grid grid-cols-2 gap-3 max-w-xs">
            {(['Yes', 'No'] as YesNoOption[]).map((opt) => (
              <button
                key={opt}
                type="button"
                aria-pressed={lf.hasActiveLoan === opt}
                onClick={() => {
                  if (opt === 'No') {
                    updateLF({ hasActiveLoan: 'No', loans: [] });
                  } else {
                    if (lf.loans.length === 0) {
                      addLoan();
                    } else {
                      updateLF({ hasActiveLoan: 'Yes' });
                    }
                  }
                }}
                className={`py-2.5 px-4 rounded-xl border text-sm font-extrabold ${
                  lf.hasActiveLoan === opt
                    ? 'bg-[#22256F] border-[#22256F] text-white'
                    : 'bg-white border-[#D4DAE8] text-[#252A42] hover:bg-slate-50'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </fieldset>

        {lf.hasActiveLoan === 'Yes' && (
          <div className="space-y-4 pt-3 border-t border-[#E5E7EF]">
            {lf.loans.map((loan, index) => (
              <div
                key={loan.id}
                className="bg-[#FFFCF7] border border-[#E5E7EF] rounded-2xl p-4 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-[#22256F]">
                    Active Loan #{index + 1}
                  </h3>
                  <button
                    type="button"
                    onClick={() => removeLoan(loan.id)}
                    aria-label={`Remove loan ${index + 1}`}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor={`loan-member-${loan.id}`}
                      className="block text-xs font-semibold text-[#252A42] mb-1"
                    >
                      Family Member
                    </label>
                    <select
                      id={`loan-member-${loan.id}`}
                      value={loan.memberId}
                      onChange={(e) => updateLoan(loan.id, { memberId: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white"
                    >
                      {profile.members.map((m, mIdx) => (
                        <option key={m.id} value={m.id}>
                          {m.nameOrRelationship || `Member ${mIdx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`loan-type-${loan.id}`}
                      className="block text-xs font-semibold text-[#252A42] mb-1"
                    >
                      Loan Type
                    </label>
                    <select
                      id={`loan-type-${loan.id}`}
                      value={loan.loanType}
                      onChange={(e) =>
                        updateLoan(loan.id, { loanType: e.target.value as LoanTypeOption })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white"
                    >
                      {LOAN_TYPES.map((lt) => (
                        <option key={lt} value={lt}>
                          {lt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`loan-amt-${loan.id}`}
                      className="block text-xs font-semibold text-[#252A42] mb-1"
                    >
                      Outstanding Amount in INR (Optional)
                    </label>
                    <input
                      id={`loan-amt-${loan.id}`}
                      type="number"
                      min={0}
                      value={loan.outstandingAmount ?? ''}
                      onChange={(e) =>
                        updateLoan(loan.id, {
                          outstandingAmount: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      placeholder="e.g. 75000"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`loan-inst-${loan.id}`}
                      className="block text-xs font-semibold text-[#252A42] mb-1"
                    >
                      Bank / Financial Institution (Optional)
                    </label>
                    <input
                      id={`loan-inst-${loan.id}`}
                      type="text"
                      value={loan.institutionName ?? ''}
                      onChange={(e) => updateLoan(loan.id, { institutionName: e.target.value })}
                      placeholder="e.g. State Bank of India, Cooperative Bank"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white"
                    />
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addLoan}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#22256F] text-xs font-bold text-[#22256F] hover:bg-[#22256F]/6"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Another Loan
            </button>
          </div>
        )}
      </div>

      {/* Bank Account Availability (Strictly Yes/No — Zero banking credentials) */}
      <div className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF7ED] text-[#16834B] flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#22256F]">
              Does the family member have a bank account available for receiving government
              benefits? <span className="text-red-600">*</span>
            </h3>
            <p className="text-xs text-[#68718A] mt-0.5">
              Most Direct Benefit Transfer (DBT) welfare schemes transfer funds to a bank or post
              office account.
            </p>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Bank account availability for receiving government benefits"
          className="grid grid-cols-2 gap-3 max-w-xs"
        >
          {(['Yes', 'No'] as YesNoOption[]).map((opt) => (
            <button
              key={opt}
              type="button"
              role="radio"
              aria-checked={lf.bankAccount.hasBankAccountForBenefits === opt}
              onClick={() =>
                updateLF({
                  bankAccount: { hasBankAccountForBenefits: opt },
                })
              }
              className={`py-2.5 px-4 rounded-xl border text-sm font-extrabold ${
                lf.bankAccount.hasBankAccountForBenefits === opt
                  ? opt === 'Yes'
                    ? 'bg-[#16834B] border-[#16834B] text-white'
                    : 'bg-[#22256F] border-[#22256F] text-white'
                  : 'bg-white border-[#D4DAE8] text-[#252A42] hover:bg-slate-50'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#68718A] flex items-center gap-2 pt-1">
          <ShieldCheck className="w-4 h-4 text-[#16834B] shrink-0" aria-hidden="true" />
          Availability only — JanSarthi never requests bank account numbers, IFSC codes, PINs, or
          banking credentials.
        </p>
      </div>
    </div>
  );
}
