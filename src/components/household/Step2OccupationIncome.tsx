import React from 'react';
import { Briefcase, IndianRupee } from 'lucide-react';
import type {
  EmploymentStatusOption,
  HouseholdProfile,
  IncomePeriod,
  IncomeSourceOption,
  OccupationOption,
  OccupationRecord,
} from '../../types';
import {
  annualizeIncome,
  calculateTotalAnnualHouseholdIncome,
  formatINR,
  syncOccupationsWithMembers,
} from '../../utils/householdCalculations';

interface Step2Props {
  profile: HouseholdProfile;
  onChange: (next: HouseholdProfile) => void;
}

const OCCUPATION_OPTIONS: OccupationOption[] = [
  'Government employee',
  'Private employee',
  'Farmer',
  'Self-employed',
  'Business owner',
  'Daily wage worker',
  'Labourer',
  'Homemaker',
  'Student',
  'Unemployed',
  'Retired',
  'Other',
];

const EMPLOYMENT_STATUS_OPTIONS: EmploymentStatusOption[] = [
  'Employed',
  'Self-employed',
  'Unemployed',
  'Student',
  'Homemaker',
  'Retired',
];

const INCOME_SOURCE_OPTIONS: IncomeSourceOption[] = [
  'Salary',
  'Farming',
  'Business',
  'Labour',
  'Pension',
  'Other',
];

export function Step2OccupationIncome({ profile, onChange }: Step2Props) {
  const syncedOccupations = syncOccupationsWithMembers(profile.members, profile.occupations);
  const totalAnnualIncome = calculateTotalAnnualHouseholdIncome(syncedOccupations);

  function updateOccupation(memberId: string, updater: (rec: OccupationRecord) => OccupationRecord) {
    const nextOccupations = syncedOccupations.map((rec) =>
      rec.memberId === memberId ? updater(rec) : rec
    );
    onChange({
      ...profile,
      occupations: nextOccupations,
    });
  }

  return (
    <div className="space-y-6">
      {/* Prominent Auto-Calculated Annual Household Income Summary */}
      <div className="bg-gradient-to-r from-[#22256F] to-[#171B54] text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/12 text-[#F28C28] flex items-center justify-center shrink-0">
            <IndianRupee className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-200">
              Calculated Total Annual Household Income
            </p>
            <p className="text-xs text-slate-300 mt-0.5">
              Automatically summed from the annualised income of all {profile.members.length} family
              members.
            </p>
          </div>
        </div>
        <div className="sm:text-right">
          <p
            data-testid="total-annual-income"
            className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums text-white"
          >
            {formatINR(totalAnnualIncome)}
          </p>
          <p className="text-xs text-emerald-300 font-semibold mt-0.5">Per Year (INR)</p>
        </div>
      </div>

      {/* Per-Member Occupation & Income Cards */}
      <div className="space-y-4">
        {profile.members.map((member, index) => {
          const rec = syncedOccupations[index];
          const memberAnnual = annualizeIncome(rec.income);

          return (
            <div
              key={member.id}
              className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E7EF]/70">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-[#EEF0FA] text-[#22256F] text-xs font-extrabold flex items-center justify-center tabular-nums">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#22256F]">
                      {member.nameOrRelationship || `Member ${index + 1}`}
                    </h3>
                    <p className="text-xs text-[#68718A]">
                      {member.age !== '' ? `${member.age} yrs · ` : ''}
                      {member.gender}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#16834B] tabular-nums">
                  Annualised: {formatINR(memberAnnual)}/yr
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Occupation */}
                <div>
                  <label
                    htmlFor={`occ-${member.id}`}
                    className="block text-xs font-semibold text-[#252A42] mb-1.5"
                  >
                    Occupation <span className="text-red-600">*</span>
                  </label>
                  <select
                    id={`occ-${member.id}`}
                    value={rec.occupation}
                    onChange={(e) => {
                      const val = e.target.value as OccupationOption;
                      updateOccupation(member.id, (prev) => ({
                        ...prev,
                        occupation: val,
                        employmentStatus:
                          prev.employmentStatus ||
                          (val === 'Student'
                            ? 'Student'
                            : val === 'Homemaker'
                            ? 'Homemaker'
                            : val === 'Retired'
                            ? 'Retired'
                            : val === 'Unemployed'
                            ? 'Unemployed'
                            : val === 'Farmer' || val === 'Self-employed' || val === 'Business owner'
                            ? 'Self-employed'
                            : 'Employed'),
                      }));
                    }}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
                  >
                    <option value="">Select occupation</option>
                    {OCCUPATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Employment Status */}
                <div>
                  <label
                    htmlFor={`emp-${member.id}`}
                    className="block text-xs font-semibold text-[#252A42] mb-1.5"
                  >
                    Employment Status <span className="text-red-600">*</span>
                  </label>
                  <select
                    id={`emp-${member.id}`}
                    value={rec.employmentStatus}
                    onChange={(e) =>
                      updateOccupation(member.id, (prev) => ({
                        ...prev,
                        employmentStatus: e.target.value as EmploymentStatusOption,
                      }))
                    }
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
                  >
                    <option value="">Select status</option>
                    {EMPLOYMENT_STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Source of Income */}
                <div>
                  <label
                    htmlFor={`src-${member.id}`}
                    className="block text-xs font-semibold text-[#252A42] mb-1.5"
                  >
                    Source of Income
                  </label>
                  <select
                    id={`src-${member.id}`}
                    disabled={rec.income.notApplicableOrUnknown}
                    value={rec.income.source}
                    onChange={(e) =>
                      updateOccupation(member.id, (prev) => ({
                        ...prev,
                        income: {
                          ...prev.income,
                          source: e.target.value as IncomeSourceOption,
                        },
                      }))
                    }
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42] disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="">Select source (optional)</option>
                    {INCOME_SOURCE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Income Amount + Monthly/Annual Selector */}
              <div className="pt-2 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-5">
                  <label
                    htmlFor={`inc-amt-${member.id}`}
                    className="block text-xs font-semibold text-[#252A42] mb-1.5"
                  >
                    Income Amount (INR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#68718A]">
                      ₹
                    </span>
                    <input
                      id={`inc-amt-${member.id}`}
                      type="number"
                      min={0}
                      disabled={rec.income.notApplicableOrUnknown}
                      value={rec.income.amount}
                      onChange={(e) =>
                        updateOccupation(member.id, (prev) => ({
                          ...prev,
                          income: {
                            ...prev.income,
                            amount: e.target.value === '' ? '' : Number(e.target.value),
                          },
                        }))
                      }
                      placeholder={rec.income.period === 'monthly' ? 'e.g. 15000' : 'e.g. 180000'}
                      className="w-full pl-8 pr-4 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42] tabular-nums disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                </div>

                <div className="md:col-span-3">
                  <span className="block text-xs font-semibold text-[#252A42] mb-1.5">
                    Income Period
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F6FB] rounded-xl border border-[#E5E7EF]">
                    {(['monthly', 'annual'] as IncomePeriod[]).map((period) => (
                      <button
                        key={period}
                        type="button"
                        disabled={rec.income.notApplicableOrUnknown}
                        onClick={() =>
                          updateOccupation(member.id, (prev) => ({
                            ...prev,
                            income: { ...prev.income, period },
                          }))
                        }
                        className={`py-1.5 text-xs font-bold rounded-lg capitalize transition-colors ${
                          rec.income.period === period
                            ? 'bg-[#22256F] text-white'
                            : 'text-[#68718A] hover:text-[#22256F]'
                        }`}
                      >
                        {period}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-4 pb-1">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#252A42] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rec.income.notApplicableOrUnknown}
                      onChange={(e) =>
                        updateOccupation(member.id, (prev) => ({
                          ...prev,
                          income: {
                            ...prev.income,
                            notApplicableOrUnknown: e.target.checked,
                            amount: e.target.checked ? '' : prev.income.amount,
                          },
                        }))
                      }
                      className="w-4 h-4 rounded accent-[#22256F]"
                    />
                    <span>No income / Not applicable / Unknown</span>
                  </label>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-[#68718A] flex items-center gap-2">
        <Briefcase className="w-4 h-4 text-[#22256F] shrink-0" aria-hidden="true" />
        Leave income blank or check “Not applicable / Unknown” for children, students, or when exact
        figures are unavailable.
      </p>
    </div>
  );
}
