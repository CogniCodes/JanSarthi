import React from 'react';
import { Droplets, Home, Zap } from 'lucide-react';
import type {
  BasicNeedsOption,
  HouseholdConditions,
  HouseholdProfile,
  HouseOwnershipOption,
  HouseTypeOption,
  StateInfo,
  YesNoOption,
} from '../../types';
import { useHouseholdCopy } from '../../i18n/householdCopy';

interface Step3Props {
  profile: HouseholdProfile;
  states: StateInfo[];
  onChange: (next: HouseholdProfile) => void;
}

const BASIC_NEEDS_OPTIONS: BasicNeedsOption[] = [
  'Able to meet all basic needs',
  'Able to meet essential needs with difficulty',
  'Struggles to meet basic needs',
];

const HOUSE_TYPES: { value: HouseTypeOption; desc: string }[] = [
  { value: 'Pucca', desc: 'Concrete, brick, or permanent roof & walls' },
  { value: 'Semi-pucca', desc: 'Partially permanent walls or tiled/tin roof' },
  { value: 'Kutcha', desc: 'Mud, thatch, bamboo, or temporary materials' },
];

const DEFAULT_RATION_CATEGORIES = [
  'AAY (Antyodaya Anna Yojana)',
  'PHH (Priority Household)',
  'BPL (Below Poverty Line)',
  'APL / Non-Priority Household',
  'State Food Security Card',
];

export function Step3HouseholdConditions({ profile, states, onChange }: Step3Props) {
  const { h, c: label } = useHouseholdCopy();
  const c = profile.conditions;

  // Use backend-supplied state-specific ration card categories if a state has been selected
  const matchedState = states.find((s) => s.slug === profile.locations.permanent.stateSlug);
  const rationCategories = matchedState?.rationCardCategories?.length
    ? matchedState.rationCardCategories
    : DEFAULT_RATION_CATEGORIES;

  function updateCondition<K extends keyof HouseholdConditions>(
    key: K,
    value: HouseholdConditions[K]
  ) {
    const nextConditions: HouseholdConditions = { ...c, [key]: value };
    if (key === 'hasRationCard' && value !== 'Yes') {
      nextConditions.rationCardCategory = '';
    }
    onChange({
      ...profile,
      conditions: nextConditions,
    });
  }

  return (
    <div className="space-y-6">
      {/* Basic Needs */}
      <fieldset className="space-y-3">
        <legend className="text-sm font-extrabold text-[#22256F]">
          {h('basicNeeds')} <span className="text-red-600">*</span>
        </legend>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {BASIC_NEEDS_OPTIONS.map((opt) => {
            const active = c.basicNeedsStatus === opt;
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                onClick={() => updateCondition('basicNeedsStatus', opt)}
                className={`text-left p-4 rounded-2xl border text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#EEF0FA] border-[#22256F] text-[#22256F] ring-2 ring-[#22256F]/15'
                    : 'bg-white border-[#E5E7EF] text-[#252A42] hover:border-[#22256F]/40'
                }`}
              >
                {label(opt)}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Type of House */}
      <fieldset className="space-y-3">
        <legend className="text-sm font-extrabold text-[#22256F]">
          {h('houseType')} <span className="text-red-600">*</span>
        </legend>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {HOUSE_TYPES.map((ht) => {
            const active = c.houseType === ht.value;
            return (
              <button
                key={ht.value}
                type="button"
                aria-pressed={active}
                onClick={() => updateCondition('houseType', ht.value)}
                className={`text-left p-4 rounded-2xl border transition-all ${
                  active
                    ? 'bg-[#EEF0FA] border-[#22256F] ring-2 ring-[#22256F]/15'
                    : 'bg-white border-[#E5E7EF] hover:border-[#22256F]/40'
                }`}
              >
                <div className="flex items-center gap-2 font-extrabold text-sm text-[#22256F]">
                  <Home className="w-4 h-4 text-[#F28C28]" aria-hidden="true" />
                  {label(ht.value)}
                </div>
                <p className="text-xs text-[#68718A] mt-1">
                  {ht.value === 'Pucca' ? h('puccaDesc') : ht.value === 'Semi-pucca' ? h('semiDesc') : h('kutchaDesc')}
                </p>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* House Ownership & Number of Rooms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <fieldset className="space-y-2.5">
          <legend className="text-sm font-extrabold text-[#22256F]">
            {h('houseOwn')} <span className="text-red-600">*</span>
          </legend>
          <div className="grid grid-cols-2 gap-3">
            {(['Own house', 'Rented house'] as HouseOwnershipOption[]).map((own) => {
              const active = c.houseOwnership === own;
              return (
                <button
                  key={own}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateCondition('houseOwnership', own)}
                  className={`py-3 px-4 rounded-xl border text-sm font-bold transition-colors ${
                    active
                      ? 'bg-[#22256F] border-[#22256F] text-white'
                      : 'bg-white border-[#E5E7EF] text-[#252A42] hover:bg-slate-50'
                  }`}
                >
                  {label(own)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor="num-rooms" className="block text-sm font-extrabold text-[#22256F] mb-2">
            {h('rooms')} <span className="text-red-600">*</span>
          </label>
          <input
            id="num-rooms"
            type="number"
            min={0}
            max={50}
            value={c.numberOfRooms}
            onChange={(e) =>
              updateCondition(
                'numberOfRooms',
                e.target.value === '' ? '' : Number(e.target.value)
              )
            }
            placeholder={h('roomsPh')}
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42] tabular-nums"
          />
        </div>
      </div>

      {/* Electricity & Water Availability */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <fieldset className="bg-[#FFFCF7] border border-[#E5E7EF] rounded-2xl p-4 space-y-3">
          <legend className="text-sm font-extrabold text-[#22256F] flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#F28C28]" aria-hidden="true" />
            {h('electricity')} <span className="text-red-600">*</span>
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            {(['Yes', 'No'] as YesNoOption[]).map((opt) => (
              <button
                key={opt}
                type="button"
                aria-pressed={c.hasElectricity === opt}
                onClick={() => updateCondition('hasElectricity', opt)}
                className={`py-2.5 rounded-xl border text-sm font-bold ${
                  c.hasElectricity === opt
                    ? 'bg-[#16834B] border-[#16834B] text-white'
                    : 'bg-white border-[#E5E7EF] text-[#252A42]'
                }`}
              >
                {label(opt)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="bg-[#FFFCF7] border border-[#E5E7EF] rounded-2xl p-4 space-y-3">
          <legend className="text-sm font-extrabold text-[#22256F] flex items-center gap-2">
            <Droplets className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            {h('water')} <span className="text-red-600">*</span>
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            {(['Yes', 'No'] as YesNoOption[]).map((opt) => (
              <button
                key={opt}
                type="button"
                aria-pressed={c.hasWater === opt}
                onClick={() => updateCondition('hasWater', opt)}
                className={`py-2.5 rounded-xl border text-sm font-bold ${
                  c.hasWater === opt
                    ? 'bg-[#16834B] border-[#16834B] text-white'
                    : 'bg-white border-[#E5E7EF] text-[#252A42]'
                }`}
              >
                {label(opt)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      {/* Ration Card Category */}
      <div className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-4">
        <fieldset className="space-y-2.5">
          <legend className="text-sm font-extrabold text-[#22256F]">
            {h('rationQ')} <span className="text-red-600">*</span>
          </legend>
          <div className="grid grid-cols-3 gap-2.5">
            {(['Yes', 'No', 'Not sure'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                aria-pressed={c.hasRationCard === opt}
                onClick={() => updateCondition('hasRationCard', opt)}
                className={`py-2.5 px-3 rounded-xl border text-sm font-bold ${
                  c.hasRationCard === opt
                    ? 'bg-[#22256F] border-[#22256F] text-white'
                    : 'bg-white border-[#E5E7EF] text-[#252A42] hover:bg-slate-50'
                }`}
              >
                {opt === 'No' ? h('noRation') : label(opt)}
              </button>
            ))}
          </div>
        </fieldset>

        {c.hasRationCard === 'Yes' && (
          <div>
            <label
              htmlFor="ration-category"
              className="block text-xs font-semibold text-[#252A42] mb-1.5"
            >
              {h('rationCat')}{' '}
              {matchedState ? h('rationIn', { name: matchedState.name }) : h('rationPick')}
            </label>
            <select
              id="ration-category"
              value={c.rationCardCategory}
              onChange={(e) => updateCondition('rationCardCategory', e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
            >
              <option value="">{h('notSureCat')}</option>
              {rationCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {label(cat)}
                </option>
              ))}
              <option value="Other / State-specific">{label('Other / State-specific')}</option>
            </select>
            <p className="text-xs text-[#68718A] mt-1.5">
              {h('rationHint')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
