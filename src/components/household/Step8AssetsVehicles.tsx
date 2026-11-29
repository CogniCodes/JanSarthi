import React from 'react';
import { Bike, Car, Check, Package, Sprout, Tractor } from 'lucide-react';
import type { AssetKey, HouseholdProfile, VehicleDetail } from '../../types';
import { useHouseholdCopy } from '../../i18n/householdCopy';
import type { HKey } from '../../i18n/householdCopy';

interface Step8Props {
  profile: HouseholdProfile;
  onChange: (next: HouseholdProfile) => void;
}

const ASSET_OPTIONS: {
  key: AssetKey;
  label: HKey;
  desc: HKey;
  isVehicle?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'bicycle', label: 'assetBike', desc: 'assetBikeD', isVehicle: true, icon: Bike },
  { key: 'twoWheeler', label: 'assetTwo', desc: 'assetTwoD', isVehicle: true, icon: Bike },
  { key: 'fourWheeler', label: 'assetFour', desc: 'assetFourD', isVehicle: true, icon: Car },
  { key: 'tractor', label: 'assetTractor', desc: 'assetTractorD', isVehicle: true, icon: Tractor },
  { key: 'agriculturalLand', label: 'assetLand', desc: 'assetLandD', icon: Sprout },
  { key: 'otherAssets', label: 'assetOther', desc: 'assetOtherD', icon: Package },
];

const VEHICLE_KEYS: VehicleDetail['type'][] = ['bicycle', 'twoWheeler', 'fourWheeler', 'tractor'];

export function Step8AssetsVehicles({ profile, onChange }: Step8Props) {
  const { h, c, memberName } = useHouseholdCopy();
  const assets = profile.assets;

  function updateAssets(patch: Partial<HouseholdProfile['assets']>) {
    onChange({
      ...profile,
      assets: {
        ...assets,
        ...patch,
      },
    });
  }

  function toggleNoneOfTheAbove() {
    const nextNone = !assets.noneOfTheAbove;
    updateAssets({
      noneOfTheAbove: nextNone,
      selectedAssets: nextNone ? [] : assets.selectedAssets,
      vehicles: nextNone ? [] : assets.vehicles,
      ownsAgriculturalLand: nextNone ? 'No' : assets.ownsAgriculturalLand,
      landAreaAcres: nextNone ? '' : assets.landAreaAcres,
      landOwnershipDetails: nextNone ? '' : assets.landOwnershipDetails,
      otherAssetsDescription: nextNone ? '' : assets.otherAssetsDescription,
    });
  }

  function toggleAsset(key: AssetKey) {
    const exists = assets.selectedAssets.includes(key);
    const nextSelected = exists
      ? assets.selectedAssets.filter((k) => k !== key)
      : [...assets.selectedAssets, key];

    let nextVehicles = [...assets.vehicles];
    if (VEHICLE_KEYS.includes(key as VehicleDetail['type'])) {
      const vKey = key as VehicleDetail['type'];
      if (exists) {
        nextVehicles = nextVehicles.filter((v) => v.type !== vKey);
      } else {
        nextVehicles.push({
          type: vKey,
          count: 1,
          ownerMemberId: profile.members[0]?.id ?? '',
        });
      }
    }

    updateAssets({
      noneOfTheAbove: false,
      selectedAssets: nextSelected,
      vehicles: nextVehicles,
      ownsAgriculturalLand: nextSelected.includes('agriculturalLand') ? 'Yes' : 'No',
      landAreaAcres: nextSelected.includes('agriculturalLand') ? assets.landAreaAcres : '',
      landOwnershipDetails: nextSelected.includes('agriculturalLand')
        ? assets.landOwnershipDetails
        : '',
    });
  }

  function updateVehicle(type: VehicleDetail['type'], patch: Partial<VehicleDetail>) {
    updateAssets({
      vehicles: assets.vehicles.map((v) => (v.type === type ? { ...v, ...patch } : v)),
    });
  }

  return (
    <div className="space-y-6">
      {/* Header & None of the Above */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#22256F]">
            {h('assetsQ')} <span className="text-red-600">*</span>
          </h3>
          <p className="text-xs text-[#68718A] mt-0.5">{h('assetsHint')}</p>
        </div>

        <button
          type="button"
          aria-pressed={assets.noneOfTheAbove}
          onClick={toggleNoneOfTheAbove}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-extrabold whitespace-nowrap self-start sm:self-auto ${
            assets.noneOfTheAbove
              ? 'bg-[#22256F] border-[#22256F] text-white'
              : 'bg-white border-[#D4DAE8] text-[#252A42] hover:bg-slate-50'
          }`}
        >
          {assets.noneOfTheAbove && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
          {h('noneAbove')}
        </button>
      </div>

      {/* Selectable Asset Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {ASSET_OPTIONS.map((item) => {
          const Icon = item.icon;
          const active = assets.selectedAssets.includes(item.key);
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={active}
              onClick={() => toggleAsset(item.key)}
              className={`text-left p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                active
                  ? 'bg-[#EEF0FA] border-[#22256F] ring-2 ring-[#22256F]/15'
                  : 'bg-white border-[#E5E7EF] hover:border-[#22256F]/40'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? 'bg-[#22256F] text-white' : 'bg-[#FFFCF7] text-[#22256F]'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#22256F]">{h(item.label)}</span>
                  {active && <Check className="w-4 h-4 text-[#16834B] shrink-0" />}
                </div>
                <p className="text-xs text-[#68718A] mt-0.5">{h(item.desc)}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Vehicle Count & Owner Details */}
      {assets.vehicles.length > 0 && (
        <div className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-4">
          <h4 className="text-sm font-extrabold text-[#22256F]">{h('vehicleDetails')}</h4>
          <div className="space-y-3">
            {assets.vehicles.map((vehicle) => {
              const meta = ASSET_OPTIONS.find((a) => a.key === vehicle.type);
              return (
                <div
                  key={vehicle.type}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center p-3.5 rounded-xl bg-[#FFFCF7] border border-[#E5E7EF]"
                >
                  <span className="text-sm font-bold text-[#22256F]">{meta ? h(meta.label) : ''}</span>
                  <div>
                    <label
                      htmlFor={`veh-count-${vehicle.type}`}
                      className="block text-xs font-semibold text-[#68718A] mb-1"
                    >
                      {h('vehicleCount')}
                    </label>
                    <input
                      id={`veh-count-${vehicle.type}`}
                      type="number"
                      min={1}
                      max={20}
                      value={vehicle.count}
                      onChange={(e) =>
                        updateVehicle(vehicle.type, {
                          count: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`veh-owner-${vehicle.type}`}
                      className="block text-xs font-semibold text-[#68718A] mb-1"
                    >
                      {h('ownerOpt')}
                    </label>
                    <select
                      id={`veh-owner-${vehicle.type}`}
                      value={vehicle.ownerMemberId}
                      onChange={(e) =>
                        updateVehicle(vehicle.type, { ownerMemberId: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-[#D4DAE8] bg-white"
                    >
                      <option value="">{h('jointHousehold')}</option>
                      {profile.members.map((m, idx) => (
                        <option key={m.id} value={m.id}>
                          {memberName(m.nameOrRelationship, idx)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Agricultural Land Details */}
      {assets.selectedAssets.includes('agriculturalLand') && (
        <div className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-4">
          <h4 className="text-sm font-extrabold text-[#22256F]">{h('landTitle')}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="land-acres" className="block text-xs font-semibold text-[#252A42] mb-1.5">
                {h('landArea')}
              </label>
              <input
                id="land-acres"
                type="number"
                step="0.1"
                min={0}
                value={assets.landAreaAcres}
                onChange={(e) =>
                  updateAssets({
                    landAreaAcres: e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                placeholder={h('acresPh')}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="land-ownership" className="block text-xs font-semibold text-[#252A42] mb-1.5">
                {h('ownDetails')}
              </label>
              <select
                id="land-ownership"
                value={assets.landOwnershipDetails}
                onChange={(e) => updateAssets({ landOwnershipDetails: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white"
              >
                <option value="">{h('selectOwn')}</option>
                <option value="Solely owned by household head">{c('Solely owned by household head')}</option>
                <option value="Joint family ownership">{c('Joint family ownership')}</option>
                <option value="Owned by spouse / woman member">{c('Owned by spouse / woman member')}</option>
                <option value="Leased / Sharecropped">{c('Leased / Sharecropped')}</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Other Significant Assets */}
      {assets.selectedAssets.includes('otherAssets') && (
        <div className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-2">
          <label htmlFor="other-assets-desc" className="block text-sm font-extrabold text-[#22256F]">
            {h('otherTitle')}
          </label>
          <textarea
            id="other-assets-desc"
            rows={2}
            value={assets.otherAssetsDescription}
            onChange={(e) => updateAssets({ otherAssetsDescription: e.target.value })}
            placeholder={h('otherPh')}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white"
          />
        </div>
      )}
    </div>
  );
}
