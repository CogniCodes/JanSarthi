import React from 'react';
import { Briefcase, MapPin, Plus, Trash2 } from 'lucide-react';
import type {
  AddressPlace,
  AreaClassification,
  HouseholdProfile,
  StateInfo,
} from '../../types';
import { createEmptyPlace } from '../../utils/householdCalculations';

interface Step4Props {
  profile: HouseholdProfile;
  states: StateInfo[];
  onChange: (next: HouseholdProfile) => void;
}

function PlaceFieldGroup({
  prefix,
  place,
  states,
  required = true,
  onPlaceChange,
}: {
  prefix: string;
  place: AddressPlace;
  states: StateInfo[];
  required?: boolean;
  onPlaceChange: (next: AddressPlace) => void;
}) {
  const selectedState = states.find((s) => s.slug === place.stateSlug);
  const districts = selectedState?.districts ?? [];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {/* State / UT */}
      <div>
        <label htmlFor={`${prefix}-state`} className="block text-xs font-semibold text-[#252A42] mb-1.5">
          State / Union Territory {required && <span className="text-red-600">*</span>}
        </label>
        <select
          id={`${prefix}-state`}
          value={place.stateSlug}
          onChange={(e) => {
            const st = states.find((s) => s.slug === e.target.value);
            onPlaceChange({
              ...place,
              stateSlug: e.target.value,
              stateName: st?.name ?? '',
              district: '',
            });
          }}
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
        >
          <option value="">Select State / UT</option>
          {states.map((st) => (
            <option key={st.slug} value={st.slug}>
              {st.name}
            </option>
          ))}
        </select>
      </div>

      {/* Dependent District */}
      <div>
        <label htmlFor={`${prefix}-district`} className="block text-xs font-semibold text-[#252A42] mb-1.5">
          District {required && <span className="text-red-600">*</span>}
        </label>
        {districts.length > 0 ? (
          <select
            id={`${prefix}-district`}
            value={place.district}
            onChange={(e) => onPlaceChange({ ...place, district: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
          >
            <option value="">Select District</option>
            {districts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
            <option value="Other District">Other District</option>
          </select>
        ) : (
          <input
            id={`${prefix}-district`}
            type="text"
            value={place.district}
            onChange={(e) => onPlaceChange({ ...place, district: e.target.value })}
            placeholder="Select State first or enter district"
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
          />
        )}
      </div>

      {/* Village / Town / City */}
      <div>
        <label htmlFor={`${prefix}-locality`} className="block text-xs font-semibold text-[#252A42] mb-1.5">
          Village / Town / City {required && <span className="text-red-600">*</span>}
        </label>
        <input
          id={`${prefix}-locality`}
          type="text"
          value={place.locality}
          onChange={(e) => onPlaceChange({ ...place, locality: e.target.value })}
          placeholder="e.g. Rampur, Pune, Lucknow"
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
        />
      </div>

      {/* Rural / Urban */}
      <div>
        <span className="block text-xs font-semibold text-[#252A42] mb-1.5">
          Area Classification {required && <span className="text-red-600">*</span>}
        </span>
        <div className="grid grid-cols-2 gap-2.5">
          {(['Rural', 'Urban'] as AreaClassification[]).map((cls) => (
            <button
              key={cls}
              type="button"
              aria-pressed={place.classification === cls}
              onClick={() => onPlaceChange({ ...place, classification: cls })}
              className={`py-2.5 rounded-xl border text-sm font-bold ${
                place.classification === cls
                  ? 'bg-[#22256F] border-[#22256F] text-white'
                  : 'bg-white border-[#D4DAE8] text-[#252A42] hover:bg-slate-50'
              }`}
            >
              {cls}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Step4LocationDetails({ profile, states, onChange }: Step4Props) {
  const loc = profile.locations;

  function updateLocations(patch: Partial<HouseholdProfile['locations']>) {
    onChange({
      ...profile,
      locations: {
        ...loc,
        ...patch,
      },
    });
  }

  function addMemberWorkplace() {
    const firstMemberId = profile.members[0]?.id ?? '';
    updateLocations({
      additionalWorkplaces: [
        ...loc.additionalWorkplaces,
        { memberId: firstMemberId, place: createEmptyPlace() },
      ],
    });
  }

  function removeMemberWorkplace(index: number) {
    updateLocations({
      additionalWorkplaces: loc.additionalWorkplaces.filter((_, i) => i !== index),
    });
  }

  return (
    <div className="space-y-6">
      {/* Permanent Residence */}
      <section className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <MapPin className="w-5 h-5 text-[#16834B]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-extrabold text-[#22256F]">Permanent Residence</h3>
            <p className="text-xs text-[#68718A]">
              Used to check state domicile and rural/urban eligibility. No street address or GPS is
              needed.
            </p>
          </div>
        </div>
        <PlaceFieldGroup
          prefix="perm"
          place={loc.permanent}
          states={states}
          onPlaceChange={(nextPlace) =>
            updateLocations({
              permanent: nextPlace,
              current: loc.currentSameAsPermanent ? nextPlace : loc.current,
            })
          }
        />
      </section>

      {/* Current Residence */}
      <section className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-[#F28C28]" aria-hidden="true" />
            <h3 className="text-sm font-extrabold text-[#22256F]">Current Residence</h3>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#252A42] cursor-pointer">
            <input
              type="checkbox"
              checked={loc.currentSameAsPermanent}
              onChange={(e) =>
                updateLocations({
                  currentSameAsPermanent: e.target.checked,
                  current: e.target.checked ? loc.permanent : loc.current,
                })
              }
              className="w-4 h-4 rounded accent-[#22256F]"
            />
            <span>Same as permanent residence</span>
          </label>
        </div>

        {!loc.currentSameAsPermanent && (
          <PlaceFieldGroup
            prefix="curr"
            place={loc.current}
            states={states}
            onPlaceChange={(nextPlace) => updateLocations({ current: nextPlace })}
          />
        )}
      </section>

      {/* Workplace Location */}
      <section className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Briefcase className="w-5 h-5 text-[#22256F]" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-extrabold text-[#22256F]">Workplace Location</h3>
              <p className="text-xs text-[#68718A]">
                Helpful for migrant workers and state-based livelihood schemes.
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#252A42] cursor-pointer">
            <input
              type="checkbox"
              checked={loc.workplaceApplicable}
              onChange={(e) => updateLocations({ workplaceApplicable: e.target.checked })}
              className="w-4 h-4 rounded accent-[#22256F]"
            />
            <span>Earning member works at a separate workplace</span>
          </label>
        </div>

        {loc.workplaceApplicable && (
          <div className="space-y-4 pt-2 border-t border-[#E5E7EF]">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#252A42] cursor-pointer">
              <input
                type="checkbox"
                checked={loc.workplaceSameAsCurrent}
                onChange={(e) => updateLocations({ workplaceSameAsCurrent: e.target.checked })}
                className="w-4 h-4 rounded accent-[#22256F]"
              />
              <span>Primary workplace is in the same city/district as current residence</span>
            </label>

            {!loc.workplaceSameAsCurrent && (
              <PlaceFieldGroup
                prefix="work"
                place={loc.workplace}
                states={states}
                required={false}
                onPlaceChange={(nextPlace) => updateLocations({ workplace: nextPlace })}
              />
            )}

            {/* Additional earning member workplaces */}
            {profile.members.length > 1 && (
              <div className="pt-2 space-y-3">
                {loc.additionalWorkplaces.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-[#FFFCF7] border border-[#E5E7EF] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <select
                        aria-label={`Select family member for workplace ${idx + 1}`}
                        value={item.memberId}
                        onChange={(e) => {
                          const next = [...loc.additionalWorkplaces];
                          next[idx] = { ...item, memberId: e.target.value };
                          updateLocations({ additionalWorkplaces: next });
                        }}
                        className="px-3 py-2 text-xs font-bold rounded-lg border border-[#D4DAE8] bg-white text-[#22256F]"
                      >
                        {profile.members.map((m, mIdx) => (
                          <option key={m.id} value={m.id}>
                            {m.nameOrRelationship || `Member ${mIdx + 1}`}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeMemberWorkplace(idx)}
                        aria-label={`Remove additional workplace ${idx + 1}`}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <PlaceFieldGroup
                      prefix={`add-work-${idx}`}
                      place={item.place}
                      states={states}
                      required={false}
                      onPlaceChange={(nextPlace) => {
                        const next = [...loc.additionalWorkplaces];
                        next[idx] = { ...item, place: nextPlace };
                        updateLocations({ additionalWorkplaces: next });
                      }}
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addMemberWorkplace}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#22256F] hover:text-[#F28C28]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add another earning member’s workplace
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
