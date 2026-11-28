import React, { useState } from 'react';
import { Check, Plus, Search, Trash2 } from 'lucide-react';
import type {
  AppliedScheme,
  BenefitApplicationStatus,
  HouseholdProfile,
  Scheme,
  YesNoOption,
} from '../../types';

interface Step6Props {
  profile: HouseholdProfile;
  availableSchemes: Scheme[];
  onChange: (next: HouseholdProfile) => void;
}

const APPLICATION_STATUSES: BenefitApplicationStatus[] = [
  'Applied',
  'Approved',
  'Pending',
  'Rejected',
  'Currently receiving benefits',
  'Previously received benefits',
];

export function Step6ExistingBenefits({ profile, availableSchemes, onChange }: Step6Props) {
  const [searchText, setSearchText] = useState('');
  const eb = profile.existingBenefits;

  function updateBenefits(patch: Partial<HouseholdProfile['existingBenefits']>) {
    onChange({
      ...profile,
      existingBenefits: {
        ...eb,
        ...patch,
      },
    });
  }

  function toggleNoneOfTheAbove() {
    const nextNone = !eb.noneOfTheAbove;
    updateBenefits({
      noneOfTheAbove: nextNone,
      schemes: nextNone ? [] : eb.schemes,
    });
  }

  function addSchemeRecord(scheme: Scheme) {
    // Avoid duplicating the same scheme unnecessarily
    if (eb.schemes.some((s) => s.schemeId === scheme.id)) return;
    const defaultMemberId = profile.members[0]?.id ?? '';
    const newRecord: AppliedScheme = {
      id: `benefit-${scheme.id}-${Date.now()}`,
      schemeId: scheme.id,
      schemeName: scheme.name,
      memberId: defaultMemberId,
      applicationStatus: 'Currently receiving benefits',
      currentlyReceiving: true,
      previouslyReceived: false,
    };
    updateBenefits({
      noneOfTheAbove: false,
      schemes: [...eb.schemes, newRecord],
    });
    setSearchText('');
  }

  function updateSchemeRecord(recordId: string, patch: Partial<AppliedScheme>) {
    updateBenefits({
      schemes: eb.schemes.map((item) => (item.id === recordId ? { ...item, ...patch } : item)),
    });
  }

  function removeSchemeRecord(recordId: string) {
    updateBenefits({
      schemes: eb.schemes.filter((item) => item.id !== recordId),
    });
  }

  const matchingSchemes = availableSchemes
    .filter((s) => {
      if (eb.schemes.some((existing) => existing.schemeId === s.id)) return false;
      if (!searchText.trim()) return true;
      return `${s.name} ${s.categoryName} ${s.stateName ?? ''}`
        .toLowerCase()
        .includes(searchText.trim().toLowerCase());
    })
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* None of the Above toggle */}
      <div className="bg-white border border-[#E5E7EF] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-extrabold text-[#22256F]">
            Has any household member applied for or received government schemes?
          </h3>
          <p className="text-xs text-[#68718A] mt-0.5">
            Select schemes below to track applied, pending, rejected, active, or past benefits, or
            select “None of the Above”.
          </p>
        </div>
        <button
          type="button"
          aria-pressed={eb.noneOfTheAbove}
          onClick={toggleNoneOfTheAbove}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
            eb.noneOfTheAbove
              ? 'bg-[#22256F] border-[#22256F] text-white'
              : 'bg-white border-[#D4DAE8] text-[#252A42] hover:bg-slate-50'
          }`}
        >
          {eb.noneOfTheAbove && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
          None of the Above
        </button>
      </div>

      {/* Searchable Multi-Select Scheme Picker */}
      {!eb.noneOfTheAbove && (
        <div className="space-y-4">
          <div className="bg-[#F6F8FC] border border-[#E5E7EF] rounded-2xl p-4 space-y-3">
            <label htmlFor="benefit-scheme-search" className="block text-xs font-bold text-[#22256F]">
              Search and add schemes applied for or received
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#68718A] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="benefit-scheme-search"
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Type scheme name (e.g. PM Kisan, Ayushman, Ujjwala, MGNREGA...)"
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {matchingSchemes.map((scheme) => (
                <button
                  key={scheme.id}
                  type="button"
                  onClick={() => addSchemeRecord(scheme)}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E7EF] hover:border-[#22256F]/40 text-left"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#252A42] truncate">{scheme.name}</p>
                    <p className="text-[11px] text-[#68718A] truncate">
                      {scheme.schemeType === 'Central' ? 'Central' : scheme.stateName} ·{' '}
                      {scheme.categoryName}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#22256F] shrink-0">
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Selected Scheme Records */}
          {eb.schemes.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-extrabold text-[#22256F]">
                Selected Schemes ({eb.schemes.length})
              </h3>
              {eb.schemes.map((record) => (
                <div
                  key={record.id}
                  className="bg-white border border-[#E5E7EF] rounded-2xl p-4 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-sm font-extrabold text-[#22256F]">{record.schemeName}</h4>
                    <button
                      type="button"
                      onClick={() => removeSchemeRecord(record.id)}
                      aria-label={`Remove ${record.schemeName}`}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor={`benefit-member-${record.id}`}
                        className="block text-xs font-semibold text-[#252A42] mb-1"
                      >
                        Family Member
                      </label>
                      <select
                        id={`benefit-member-${record.id}`}
                        value={record.memberId}
                        onChange={(e) =>
                          updateSchemeRecord(record.id, { memberId: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white"
                      >
                        {profile.members.map((m, idx) => (
                          <option key={m.id} value={m.id}>
                            {m.nameOrRelationship || `Member ${idx + 1}`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`benefit-status-${record.id}`}
                        className="block text-xs font-semibold text-[#252A42] mb-1"
                      >
                        Application / Benefit Status
                      </label>
                      <select
                        id={`benefit-status-${record.id}`}
                        value={record.applicationStatus}
                        onChange={(e) => {
                          const status = e.target.value as BenefitApplicationStatus;
                          updateSchemeRecord(record.id, {
                            applicationStatus: status,
                            currentlyReceiving: status === 'Currently receiving benefits',
                            previouslyReceived: status === 'Previously received benefits',
                          });
                        }}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white"
                      >
                        {APPLICATION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 pt-1 text-xs">
                    <label className="inline-flex items-center gap-2 font-medium text-[#252A42] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={record.currentlyReceiving}
                        onChange={(e) =>
                          updateSchemeRecord(record.id, { currentlyReceiving: e.target.checked })
                        }
                        className="w-4 h-4 rounded accent-[#16834B]"
                      />
                      <span>Currently receiving benefits</span>
                    </label>
                    <label className="inline-flex items-center gap-2 font-medium text-[#252A42] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={record.previouslyReceived}
                        onChange={(e) =>
                          updateSchemeRecord(record.id, { previouslyReceived: e.target.checked })
                        }
                        className="w-4 h-4 rounded accent-[#22256F]"
                      />
                      <span>Previously received benefits</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Previous Government Assistance */}
      <div className="bg-[#FFFCF7] border border-[#E5E7EF] rounded-2xl p-5 space-y-3">
        <fieldset className="space-y-2.5">
          <legend className="text-sm font-extrabold text-[#22256F]">
            Has your household received any other previous government assistance in the past?
          </legend>
          <div className="flex items-center gap-2.5">
            {(['Yes', 'No'] as YesNoOption[]).map((opt) => (
              <button
                key={opt}
                type="button"
                aria-pressed={eb.hasPreviousAssistance === opt}
                onClick={() =>
                  updateBenefits({
                    hasPreviousAssistance: opt,
                    previousAssistanceNotes: opt === 'No' ? '' : eb.previousAssistanceNotes,
                  })
                }
                className={`px-5 py-2 rounded-xl border text-xs font-bold ${
                  eb.hasPreviousAssistance === opt
                    ? 'bg-[#22256F] border-[#22256F] text-white'
                    : 'bg-white border-[#D4DAE8] text-[#252A42]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </fieldset>

        {eb.hasPreviousAssistance === 'Yes' && (
          <div>
            <label
              htmlFor="prev-assistance-notes"
              className="block text-xs font-semibold text-[#252A42] mb-1.5"
            >
              Brief details of previous government assistance (optional)
            </label>
            <textarea
              id="prev-assistance-notes"
              rows={2}
              value={eb.previousAssistanceNotes}
              onChange={(e) => updateBenefits({ previousAssistanceNotes: e.target.value })}
              placeholder="e.g. Disaster relief grant, one-time scholarship, state housing instalment..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
