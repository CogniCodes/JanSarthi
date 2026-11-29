import React from 'react';
import { Edit3, ShieldCheck } from 'lucide-react';
import type { HouseholdProfile } from '../../types';
import { useHouseholdCopy } from '../../i18n/householdCopy';
import {
  annualizeIncome,
  calculateTotalAnnualHouseholdIncome,
  formatINR,
  getHouseholdHead,
  hasAnyDisabledMember,
  syncOccupationsWithMembers,
} from '../../utils/householdCalculations';

interface Step9Props {
  profile: HouseholdProfile;
  onEditStep: (stepNumber: number) => void;
  onConsentChange: (accepted: boolean) => void;
}

function ReviewSectionCard({
  number,
  title,
  onEdit,
  children,
}: {
  number: number;
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  const { h } = useHouseholdCopy();
  return (
    <section className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#E5E7EF]/80">
        <h3 className="text-sm font-extrabold text-[#22256F]">
          {number}. {title}
        </h3>
        <button
          type="button"
          onClick={onEdit}
          aria-label={h('edit', { title })}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EF] text-xs font-bold text-[#22256F] hover:bg-[#FFFCF7]"
        >
          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          {h('editWord')}
        </button>
      </div>
      {children}
    </section>
  );
}

export function Step9ReviewSubmit({ profile, onEditStep, onConsentChange }: Step9Props) {
  const { h, c, t } = useHouseholdCopy();
  const head = getHouseholdHead(profile);
  const occupations = syncOccupationsWithMembers(profile.members, profile.occupations);
  const totalAnnualIncome = calculateTotalAnnualHouseholdIncome(occupations);
  const showDisabilityDoc = hasAnyDisabledMember(profile.members);

  const memberNameById = (id: string) =>
    profile.members.find((m) => m.id === id)?.nameOrRelationship || h('familyMember');

  const formatPlace = (p: HouseholdProfile['locations']['permanent']) =>
    [p.locality, p.district, p.stateName, p.classification ? `(${c(p.classification)})` : '']
      .filter(Boolean)
      .join(', ') || h('notSpecified');

  return (
    <div className="space-y-4">
      {/* 1. Family Details */}
      <ReviewSectionCard number={1} title={t('hh1')} onEdit={() => onEditStep(1)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[#68718A]">{h('totalMembers')} </span>
            <span className="font-bold text-[#252A42] tabular-nums">{profile.members.length}</span>
          </div>
          <div>
            <span className="text-[#68718A]">{h('whoHead')} </span>
            <span className="font-bold text-[#252A42]">
              {head.member?.nameOrRelationship || h('notSelected')}
              {head.age !== '' ? ` (Age ${head.age})` : ''}
            </span>
          </div>
        </div>
        <div className="divide-y divide-[#E5E7EF]/70 text-xs">
          {profile.members.map((m, i) => (
            <div key={m.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#252A42]">
                {i + 1}. {m.nameOrRelationship || h('memberN', { n: i + 1 })}
              </span>
              <span className="text-[#68718A]">
                {h('age')} {m.age !== '' ? m.age : '—'} · {c(m.gender)} · {c(m.maritalStatus)}
                {m.casteCategory ? ` · ${c(m.casteCategory)}` : ''}
                {m.isStudent === 'Yes' ? ` · ${h('occStudent')}` : ''}
                {m.hasDisability === 'Yes'
                  ? ` · ${h('disability')}${m.disabilityPercentage ? ` (${m.disabilityPercentage}%)` : ''}`
                  : ''}
                {m.pregnancyStatus === 'Yes' ? ` · ${h('pregOpt')}` : ''}
              </span>
            </div>
          ))}
        </div>
      </ReviewSectionCard>

      {/* 2. Occupation & Income */}
      <ReviewSectionCard number={2} title={t('hh2')} onEdit={() => onEditStep(2)}>
        <div className="p-3 rounded-xl bg-[#EEF7ED] border border-[#CBE8CB] flex items-center justify-between">
          <span className="text-xs font-bold text-[#16834B]">{h('totalIncome')}</span>
          <span className="text-base font-extrabold text-[#16834B] tabular-nums">
            {formatINR(totalAnnualIncome)} / year
          </span>
        </div>
        <div className="divide-y divide-[#E5E7EF]/70 text-xs">
          {profile.members.map((m, idx) => {
            const occ = occupations[idx];
            return (
              <div key={m.id} className="py-2 flex flex-wrap justify-between gap-2">
                <span className="font-bold text-[#252A42]">
                  {m.nameOrRelationship || h('memberN', { n: idx + 1 })}:{' '}
                  <span className="font-medium text-[#68718A]">
                    {occ?.occupation ? c(occ.occupation) : '—'} ({occ?.employmentStatus ? c(occ.employmentStatus) : '—'})
                  </span>
                </span>
                <span className="font-semibold text-[#22256F] tabular-nums">
                  {occ?.income.notApplicableOrUnknown
                    ? h('notKnown')
                    : `${formatINR(annualizeIncome(occ.income))}/yr`}
                </span>
              </div>
            );
          })}
        </div>
      </ReviewSectionCard>

      {/* 3. Household Conditions */}
      <ReviewSectionCard number={3} title={t('hh3')} onEdit={() => onEditStep(3)}>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <dt className="text-[#68718A]">{h('basicNeedsLabel')}</dt>
            <dd className="font-bold text-[#252A42] mt-0.5">
              {profile.conditions.basicNeedsStatus ? c(profile.conditions.basicNeedsStatus) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#68718A]">{h('houseBoth')}</dt>
            <dd className="font-bold text-[#252A42] mt-0.5">
              {profile.conditions.houseType ? c(profile.conditions.houseType) : '—'} ·{' '}
              {profile.conditions.houseOwnership ? c(profile.conditions.houseOwnership) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#68718A]">{h('roomsLabel')}</dt>
            <dd className="font-bold text-[#252A42] mt-0.5 tabular-nums">
              {profile.conditions.numberOfRooms !== '' ? profile.conditions.numberOfRooms : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#68718A]">{h('utilLabel')}</dt>
            <dd className="font-bold text-[#252A42] mt-0.5">
              {h('electricity')}: {profile.conditions.hasElectricity ? c(profile.conditions.hasElectricity) : '—'} · {h('water')}:{' '}
              {profile.conditions.hasWater ? c(profile.conditions.hasWater) : '—'}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[#68718A]">{h('rationLabel')}</dt>
            <dd className="font-bold text-[#252A42] mt-0.5">
              {profile.conditions.hasRationCard ? c(profile.conditions.hasRationCard) : '—'}
              {profile.conditions.rationCardCategory
                ? ` (${c(profile.conditions.rationCardCategory)})`
                : ''}
            </dd>
          </div>
        </dl>
      </ReviewSectionCard>

      {/* 4. Location Details */}
      <ReviewSectionCard number={4} title={t('hh4')} onEdit={() => onEditStep(4)}>
        <dl className="space-y-2 text-xs">
          <div>
            <dt className="text-[#68718A]">{h('permTitle')}</dt>
            <dd className="font-bold text-[#252A42]">{formatPlace(profile.locations.permanent)}</dd>
          </div>
          <div>
            <dt className="text-[#68718A]">{h('currentTitle')}</dt>
            <dd className="font-bold text-[#252A42]">
              {profile.locations.currentSameAsPermanent
                ? h('samePermShort')
                : formatPlace(profile.locations.current)}
            </dd>
          </div>
          <div>
            <dt className="text-[#68718A]">{h('workTitle')}</dt>
            <dd className="font-bold text-[#252A42]">
              {!profile.locations.workplaceApplicable
                ? h('workNA')
                : profile.locations.workplaceSameAsCurrent
                ? h('workSameShort')
                : formatPlace(profile.locations.workplace)}
            </dd>
          </div>
        </dl>
      </ReviewSectionCard>

      {/* 5. Government Documents (Strictly Yes/No Availability) */}
      <ReviewSectionCard number={5} title={t('hh5')} onEdit={() => onEditStep(5)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {(
            [
              { label: h('docAadhaar'), val: profile.documents.aadhaarCard },
              { label: h('docCaste'), val: profile.documents.casteCertificate },
              { label: h('docIncome'), val: profile.documents.incomeCertificate },
              { label: h('docDom'), val: profile.documents.domicileCertificate },
              { label: h('docRation'), val: profile.documents.rationCard },
              ...(showDisabilityDoc
                ? [{ label: h('docDis'), val: profile.documents.disabilityCertificate }]
                : []),
              { label: h('docLand'), val: profile.documents.landOwnershipDocuments },
            ] as const
          ).map((doc) => (
            <div
              key={doc.label}
              className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFFCF7] border border-[#E5E7EF]"
            >
              <span className="text-[#252A42] font-medium">{doc.label}</span>
              <span
                className={`font-extrabold ${
                  doc.val === 'Yes' ? 'text-[#16834B]' : 'text-[#68718A]'
                }`}
              >
                {doc.val ? c(doc.val) : '—'}
              </span>
            </div>
          ))}
        </div>
      </ReviewSectionCard>

      {/* 6. Existing Government Benefits */}
      <ReviewSectionCard number={6} title={t('hh6')} onEdit={() => onEditStep(6)}>
        {profile.existingBenefits.noneOfTheAbove ? (
          <p className="text-xs font-semibold text-[#68718A]">{h('noneSelected')}</p>
        ) : profile.existingBenefits.schemes.length === 0 ? (
          <p className="text-xs text-[#68718A]">{h('noSchemes')}</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {profile.existingBenefits.schemes.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2">
                <span className="font-bold text-[#252A42]">{s.schemeName}</span>
                <span className="text-[#68718A]">
                  {memberNameById(s.memberId)} · {c(s.applicationStatus)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {profile.existingBenefits.hasPreviousAssistance === 'Yes' && (
          <p className="text-xs text-[#68718A] pt-1">
            Previous assistance: {profile.existingBenefits.previousAssistanceNotes || 'Yes'}
          </p>
        )}
      </ReviewSectionCard>

      {/* 7. Loans & Financial Status */}
      <ReviewSectionCard number={7} title={t('hh7')} onEdit={() => onEditStep(7)}>
        <div className="space-y-2 text-xs">
          <p>
            <span className="text-[#68718A]">{h('activeLoans')} </span>
            <span className="font-bold text-[#252A42]">
              {profile.loansAndFinance.hasActiveLoan === 'Yes'
                ? `${profile.loansAndFinance.loans.length} active loan(s)`
                : profile.loansAndFinance.hasActiveLoan || '—'}
            </span>
          </p>
          {profile.loansAndFinance.loans.map((l) => (
            <p key={l.id} className="text-[#68718A] pl-3">
              • {c(l.loanType)} ({memberNameById(l.memberId)})
              {l.outstandingAmount ? ` · ${formatINR(Number(l.outstandingAmount))}` : ''}
              {l.institutionName ? ` · ${l.institutionName}` : ''}
            </p>
          ))}
          <p>
            <span className="text-[#68718A]">{h('bankAvail')} </span>
            <span className="font-bold text-[#16834B]">
              {profile.loansAndFinance.bankAccount.hasBankAccountForBenefits
                ? c(profile.loansAndFinance.bankAccount.hasBankAccountForBenefits)
                : '—'}
            </span>
          </p>
        </div>
      </ReviewSectionCard>

      {/* 8. Assets & Vehicles */}
      <ReviewSectionCard number={8} title={t('hh8')} onEdit={() => onEditStep(8)}>
        {profile.assets.noneOfTheAbove ? (
          <p className="text-xs font-semibold text-[#68718A]">{h('noneSelected')}</p>
        ) : (
          <div className="space-y-1.5 text-xs">
            <p className="font-bold text-[#252A42]">
              {h('selectedAssets')}{' '}
              {profile.assets.selectedAssets.length > 0
                ? profile.assets.selectedAssets.join(', ')
                : h('none')}
            </p>
            {profile.assets.selectedAssets.includes('agriculturalLand') && (
              <p className="text-[#68718A]">
                {h('agriLine')}{' '}
                {profile.assets.landAreaAcres !== ''
                  ? h('acres', { n: profile.assets.landAreaAcres })
                  : h('owned')}
                {profile.assets.landOwnershipDetails
                  ? ` · ${c(profile.assets.landOwnershipDetails)}`
                  : ''}
              </p>
            )}
            {profile.assets.otherAssetsDescription && (
              <p className="text-[#68718A]">{h('otherLine')} {profile.assets.otherAssetsDescription}</p>
            )}
          </div>
        )}
      </ReviewSectionCard>

      {/* Informed Consent Checkbox */}
      <div className="bg-[#EEF0FA] border border-[#D4DAE8] rounded-2xl p-5">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={profile.consentAccepted}
            onChange={(e) => onConsentChange(e.target.checked)}
            className="w-5 h-5 mt-0.5 rounded accent-[#22256F] shrink-0"
          />
          <span className="text-xs sm:text-sm text-[#252A42] leading-relaxed">
            <strong className="text-[#22256F] flex items-center gap-1.5 mb-1">
              <ShieldCheck className="w-4 h-4 text-[#16834B]" aria-hidden="true" />
              {h('consentTitle')}
            </strong>
            {h('consentBody')}
          </span>
        </label>
      </div>
    </div>
  );
}
