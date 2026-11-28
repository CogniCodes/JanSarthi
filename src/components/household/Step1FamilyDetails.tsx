import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Info,
  Minus,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  CasteCategoryOption,
  FamilyMember,
  GenderOption,
  HouseholdProfile,
  MaritalStatusOption,
  YesNoOption,
  YesNoPreferNot,
} from '../../types';
import {
  createDefaultMember,
  getHouseholdHead,
  isPregnancyStatusRelevant,
  syncOccupationsWithMembers,
} from '../../utils/householdCalculations';

interface Step1Props {
  profile: HouseholdProfile;
  onChange: (next: HouseholdProfile) => void;
}

const GENDER_OPTIONS: GenderOption[] = ['Male', 'Female', 'Other', 'Prefer not to disclose'];
const MARITAL_OPTIONS: MaritalStatusOption[] = [
  'Unmarried',
  'Married',
  'Widowed',
  'Divorced',
  'Separated',
  'Not Applicable',
];
const CASTE_OPTIONS: CasteCategoryOption[] = [
  'General',
  'SC',
  'ST',
  'OBC',
  'Other',
  'Prefer not to disclose',
];

export function Step1FamilyDetails({ profile, onChange }: Step1Props) {
  const [expandedMemberIds, setExpandedMemberIds] = useState<string[]>([
    profile.members[0]?.id ?? '',
  ]);

  function updateMembers(nextMembers: FamilyMember[], nextHeadId?: string) {
    const validHeadId =
      nextHeadId && nextMembers.some((m) => m.id === nextHeadId)
        ? nextHeadId
        : nextMembers.some((m) => m.id === profile.householdHeadMemberId)
        ? profile.householdHeadMemberId
        : nextMembers[0]?.id ?? '';

    onChange({
      ...profile,
      members: nextMembers,
      householdHeadMemberId: validHeadId,
      occupations: syncOccupationsWithMembers(nextMembers, profile.occupations),
    });
  }

  function handleMemberCountChange(targetCount: number) {
    const safeCount = Math.min(Math.max(1, targetCount), 20);
    if (safeCount === profile.members.length) return;

    if (safeCount > profile.members.length) {
      const additions: FamilyMember[] = [];
      for (let i = profile.members.length; i < safeCount; i++) {
        additions.push(createDefaultMember(i + 1, false));
      }
      updateMembers([...profile.members, ...additions]);
    } else {
      updateMembers(profile.members.slice(0, safeCount));
    }
  }

  function updateMemberField<K extends keyof FamilyMember>(
    memberId: string,
    field: K,
    value: FamilyMember[K]
  ) {
    const updated = profile.members.map((m) => {
      if (m.id !== memberId) return m;
      const next: FamilyMember = { ...m, [field]: value };
      if (field === 'hasDisability' && value === 'No') {
        next.disabilityPercentage = '';
      }
      if (!isPregnancyStatusRelevant(next)) {
        next.pregnancyStatus = '';
      }
      return next;
    });
    updateMembers(updated);
  }

  function removeMember(memberId: string) {
    if (profile.members.length <= 1) return;
    updateMembers(profile.members.filter((m) => m.id !== memberId));
  }

  function toggleExpanded(memberId: string) {
    setExpandedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  }

  const headInfo = getHouseholdHead(profile);

  return (
    <div className="space-y-6">
      {/* Numeric Member Count Selector matching JanSarthi Reference */}
      <div className="bg-[#F6F8FC] border border-[#E5E7EF] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-full bg-[#E5F4E8] text-[#16834B] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-[15px] font-extrabold text-[#22256F]">
              How many members are there in your household? <span className="text-red-600">*</span>
            </h3>
            <p className="text-xs text-[#68718A] mt-0.5">
              Include yourself, family members, and dependants living with you.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          <div className="inline-flex items-center bg-white border border-[#D4DAE8] rounded-xl overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() => handleMemberCountChange(profile.members.length - 1)}
              disabled={profile.members.length <= 1}
              aria-label="Decrease household members"
              className="w-10 h-10 flex items-center justify-center text-[#22256F] hover:bg-slate-50 disabled:opacity-40"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="number"
              min={1}
              max={20}
              aria-label="Number of household members"
              value={profile.members.length}
              onChange={(e) => handleMemberCountChange(Number(e.target.value) || 1)}
              className="w-14 h-10 text-center text-base font-extrabold text-[#22256F] border-x border-[#E5E7EF] focus:outline-none tabular-nums"
            />
            <button
              type="button"
              onClick={() => handleMemberCountChange(profile.members.length + 1)}
              disabled={profile.members.length >= 20}
              aria-label="Increase household members"
              className="w-10 h-10 flex items-center justify-center text-[#22256F] hover:bg-slate-50 disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <span className="text-sm font-semibold text-[#252A42]">members</span>
        </div>
      </div>

      {/* Household Head Selection (age automatically derived from selected member) */}
      <div className="bg-white border border-[#E5E7EF] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF0FA] text-[#22256F] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <label htmlFor="household-head-select" className="block text-sm font-extrabold text-[#22256F]">
              Who is the Head of Household? <span className="text-red-600">*</span>
            </label>
            <p className="text-xs text-[#68718A] mt-0.5">
              Head of household age is automatically read from that member’s age below
              {headInfo.age !== '' ? ` (Current age: ${headInfo.age} years)` : ''}.
            </p>
          </div>
        </div>
        <select
          id="household-head-select"
          value={profile.householdHeadMemberId}
          onChange={(e) => updateMembers(profile.members, e.target.value)}
          className="sm:w-64 px-3.5 py-2.5 text-sm font-semibold border border-[#D4DAE8] rounded-xl bg-white text-[#252A42]"
        >
          {profile.members.map((m, idx) => (
            <option key={m.id} value={m.id}>
              {m.nameOrRelationship.trim() || `Member ${idx + 1}`}
              {m.age !== '' ? ` (${m.age} yrs)` : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Family Members Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#FEF6E8] text-[#F28C28] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#22256F]">Family Members</h3>
            <p className="text-xs text-[#68718A]">
              Add details for each household member. Expand “More details” for caste, student,
              disability %, or pregnancy fields.
            </p>
          </div>
        </div>
      </div>

      {/* Responsive Member Table / Cards */}
      <div className="space-y-3">
        {/* Desktop Column Labels */}
        <div className="hidden xl:grid xl:grid-cols-[32px_minmax(0,1.9fr)_76px_124px_138px_92px_84px] gap-2.5 px-4 py-2.5 bg-[#F4F6FB] border border-[#E5E7EF] rounded-xl text-xs font-bold text-[#252A42]">
          <div>#</div>
          <div>
            Name / Relationship <span className="text-red-600">*</span>
          </div>
          <div>
            Age <span className="text-red-600">*</span>
          </div>
          <div>Gender</div>
          <div>Marital Status</div>
          <div>Disability</div>
          <div className="text-right">Actions</div>
        </div>

        {profile.members.map((member, index) => {
          const isExpanded = expandedMemberIds.includes(member.id);
          const showPregnancy = isPregnancyStatusRelevant(member);
          const isHead = member.id === profile.householdHeadMemberId;

          return (
            <div
              key={member.id}
              className="bg-white border border-[#E5E7EF] rounded-2xl p-4 space-y-4 transition-all"
            >
              {/* Primary Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[32px_minmax(0,1.9fr)_76px_124px_138px_92px_84px] gap-2.5 items-center">
                <div className="flex items-center justify-between xl:justify-start gap-2">
                  <span className="text-sm font-extrabold text-[#22256F] tabular-nums">
                    {index + 1}
                  </span>
                  {isHead && (
                    <span className="xl:hidden text-[11px] font-bold text-[#16834B]">
                      Household Head
                    </span>
                  )}
                </div>

                {/* Name / Relationship */}
                <div className="min-w-0">
                  <label
                    htmlFor={`member-name-${member.id}`}
                    className="block xl:hidden text-xs font-semibold text-[#68718A] mb-1"
                  >
                    Name / Relationship <span className="text-red-600">*</span>
                  </label>
                  <input
                    id={`member-name-${member.id}`}
                    type="text"
                    value={member.nameOrRelationship}
                    onChange={(e) =>
                      updateMemberField(member.id, 'nameOrRelationship', e.target.value)
                    }
                    placeholder={index === 0 ? 'Self (Applicant)' : 'e.g. Spouse, Son, Mother'}
                    className={`w-full px-3 py-2 text-sm font-medium rounded-xl border ${
                      index === 0
                        ? 'bg-[#FDF4DE] border-[#EBD6A7] text-[#252A42]'
                        : 'bg-white border-[#D4DAE8] text-[#252A42]'
                    } focus:outline-none focus:border-[#22256F]`}
                  />
                </div>

                {/* Age */}
                <div>
                  <label
                    htmlFor={`member-age-${member.id}`}
                    className="block xl:hidden text-xs font-semibold text-[#68718A] mb-1"
                  >
                    Age <span className="text-red-600">*</span>
                  </label>
                  <input
                    id={`member-age-${member.id}`}
                    type="number"
                    min={0}
                    max={120}
                    value={member.age}
                    onChange={(e) =>
                      updateMemberField(
                        member.id,
                        'age',
                        e.target.value === '' ? '' : Number(e.target.value)
                      )
                    }
                    placeholder="Age"
                    className="w-full px-2.5 py-2 text-sm text-center font-semibold rounded-xl border border-[#D4DAE8] bg-white text-[#252A42] tabular-nums focus:outline-none focus:border-[#22256F]"
                  />
                </div>

                {/* Gender */}
                <div>
                  <label
                    htmlFor={`member-gender-${member.id}`}
                    className="block xl:hidden text-xs font-semibold text-[#68718A] mb-1"
                  >
                    Gender
                  </label>
                  <select
                    id={`member-gender-${member.id}`}
                    value={member.gender}
                    onChange={(e) =>
                      updateMemberField(member.id, 'gender', e.target.value as GenderOption)
                    }
                    className="w-full px-2.5 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
                  >
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Marital Status */}
                <div>
                  <label
                    htmlFor={`member-marital-${member.id}`}
                    className="block xl:hidden text-xs font-semibold text-[#68718A] mb-1"
                  >
                    Marital Status
                  </label>
                  <select
                    id={`member-marital-${member.id}`}
                    value={member.maritalStatus}
                    onChange={(e) =>
                      updateMemberField(
                        member.id,
                        'maritalStatus',
                        e.target.value as MaritalStatusOption
                      )
                    }
                    className="w-full px-2.5 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
                  >
                    {MARITAL_OPTIONS.map((ms) => (
                      <option key={ms} value={ms}>
                        {ms}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Disability Status */}
                <div>
                  <label
                    htmlFor={`member-disability-${member.id}`}
                    className="block xl:hidden text-xs font-semibold text-[#68718A] mb-1"
                  >
                    Disability Status
                  </label>
                  <select
                    id={`member-disability-${member.id}`}
                    value={member.hasDisability}
                    onChange={(e) => {
                      const val = e.target.value as 'Yes' | 'No';
                      updateMemberField(member.id, 'hasDisability', val);
                      if (val === 'Yes' && !expandedMemberIds.includes(member.id)) {
                        setExpandedMemberIds((prev) => [...prev, member.id]);
                      }
                    }}
                    className="w-full px-2.5 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>

                {/* Expand & Delete Actions */}
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleExpanded(member.id)}
                    aria-expanded={isExpanded}
                    aria-label={`${isExpanded ? 'Hide' : 'Show'} additional details for ${
                      member.nameOrRelationship || `Member ${index + 1}`
                    }`}
                    className="p-2 rounded-lg border border-[#E5E7EF] text-[#22256F] hover:bg-slate-50"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                  {profile.members.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMember(member.id)}
                      aria-label={`Remove ${member.nameOrRelationship || `Member ${index + 1}`}`}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Additional Member-Specific Fields (Caste, Student, Disability %, Conditional Pregnancy) */}
              {isExpanded && (
                <div className="pt-3.5 border-t border-[#E5E7EF]/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 bg-[#FFFCF7] -mx-4 -mb-4 px-4 py-4 rounded-b-2xl">
                  {/* Caste / Social Category (Optional) */}
                  <div>
                    <label
                      htmlFor={`member-caste-${member.id}`}
                      className="block text-xs font-semibold text-[#252A42] mb-1"
                    >
                      Caste / Social Category (Optional)
                    </label>
                    <select
                      id={`member-caste-${member.id}`}
                      value={member.casteCategory}
                      onChange={(e) =>
                        updateMemberField(
                          member.id,
                          'casteCategory',
                          e.target.value as CasteCategoryOption
                        )
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
                    >
                      <option value="">Select (Optional)</option>
                      {CASTE_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Student Status */}
                  <div>
                    <label
                      htmlFor={`member-student-${member.id}`}
                      className="block text-xs font-semibold text-[#252A42] mb-1"
                    >
                      Currently a Student?
                    </label>
                    <select
                      id={`member-student-${member.id}`}
                      value={member.isStudent}
                      onChange={(e) =>
                        updateMemberField(member.id, 'isStudent', e.target.value as YesNoOption)
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
                    >
                      <option value="">Select</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>

                  {/* Conditional Disability Percentage */}
                  {member.hasDisability === 'Yes' && (
                    <div>
                      <label
                        htmlFor={`member-disability-pct-${member.id}`}
                        className="block text-xs font-semibold text-[#252A42] mb-1"
                      >
                        Disability Percentage (%)
                      </label>
                      <input
                        id={`member-disability-pct-${member.id}`}
                        type="number"
                        min={1}
                        max={100}
                        value={member.disabilityPercentage ?? ''}
                        onChange={(e) =>
                          updateMemberField(
                            member.id,
                            'disabilityPercentage',
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        placeholder="e.g. 40"
                        className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42] tabular-nums"
                      />
                    </div>
                  )}

                  {/* Conditional Confidential Pregnancy Status (only for relevant female members) */}
                  {showPregnancy && (
                    <div>
                      <label
                        htmlFor={`member-pregnancy-${member.id}`}
                        className="block text-xs font-semibold text-[#252A42] mb-1"
                      >
                        Pregnancy Status (Optional, Confidential)
                      </label>
                      <select
                        id={`member-pregnancy-${member.id}`}
                        value={member.pregnancyStatus}
                        onChange={(e) =>
                          updateMemberField(
                            member.id,
                            'pregnancyStatus',
                            e.target.value as YesNoPreferNot
                          )
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
                      >
                        <option value="">Prefer not to specify</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                        <option value="Prefer not to disclose">Prefer not to disclose</option>
                      </select>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Another Member */}
      <button
        type="button"
        onClick={() => handleMemberCountChange(profile.members.length + 1)}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#22256F] text-sm font-bold text-[#22256F] hover:bg-[#22256F]/6"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        Add Another Member
      </button>

      {/* Helpful Explanations for Optional Sensitive Fields */}
      <div className="bg-[#FFF7EA] border border-[#F8E2BF] rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#C26A12] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs text-[#252A42] leading-relaxed space-y-1">
          <p className="font-bold text-[#22256F]">
            About Caste, Disability, and Pregnancy Information
          </p>
          <p className="text-[#68718A]">
            Caste / social category and pregnancy status are completely optional and never inferred.
            Sharing them may help identify scholarships, maternity assistance, or category-specific
            welfare schemes. Disability certificate availability (Yes/No only) can be indicated in
            Step 5.
          </p>
        </div>
      </div>
    </div>
  );
}
