import React from 'react';
import { Edit3, ShieldCheck } from 'lucide-react';
import type { HouseholdProfile } from '../../types';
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
  return (
    <section className="bg-white border border-[#E5E7EF] rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#E5E7EF]/80">
        <h3 className="text-sm font-extrabold text-[#22256F]">
          {number}. {title}
        </h3>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${title}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EF] text-xs font-bold text-[#22256F] hover:bg-[#FFFCF7]"
        >
          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          Edit
        </button>
      </div>
      {children}
    </section>
  );
}

export function Step9ReviewSubmit({ profile, onEditStep, onConsentChange }: Step9Props) {
  const head = getHouseholdHead(profile);
  const occupations = syncOccupationsWithMembers(profile.members, profile.occupations);
  const totalAnnualIncome = calculateTotalAnnualHouseholdIncome(occupations);
  const showDisabilityDoc = hasAnyDisabledMember(profile.members);

  const memberNameById = (id: string) =>
    profile.members.find((m) => m.id === id)?.nameOrRelationship || 'Household Member';

  const formatPlace = (p: HouseholdProfile['locations']['permanent']) =>
    [p.locality, p.district, p.stateName, p.classification ? `(${p.classification})` : '']
      .filter(Boolean)
      .join(', ') || 'Not specified';

  return (
    <div className="space-y-4">
      {/* 1. Family Details */}
      <ReviewSectionCard number={1} title="Family Details" onEdit={() => onEditStep(1)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[#68718A]">Total Family Members: </span>
            <span className="font-bold text-[#252A42] tabular-nums">{profile.members.length}</span>
          </div>
          <div>
            <span className="text-[#68718A]">Household Head: </span>
            <span className="font-bold text-[#252A42]">
              {head.member?.nameOrRelationship || 'Not selected'}
              {head.age !== '' ? ` (Age ${head.age})` : ''}
            </span>
          </div>
        </div>
        <div className="divide-y divide-[#E5E7EF]/70 text-xs">
          {profile.members.map((m, i) => (
            <div key={m.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#252A42]">
                {i + 1}. {m.nameOrRelationship || `Member ${i + 1}`}
              </span>
              <span className="text-[#68718A]">
                Age {m.age !== '' ? m.age : '—'} · {m.gender} · {m.maritalStatus}
                {m.casteCategory ? ` · ${m.casteCategory}` : ''}
                {m.isStudent === 'Yes' ? ' · Student' : ''}
                {m.hasDisability === 'Yes'
                  ? ` · Disability${m.disabilityPercentage ? ` (${m.disabilityPercentage}%)` : ''}`
                  : ''}
                {m.pregnancyStatus === 'Yes' ? ' · Pregnancy: Yes' : ''}
              </span>
            </div>
          ))}
        </div>
      </ReviewSectionCard>

      {/* 2. Occupation & Income */}
      <ReviewSectionCard number={2} title="Occupation & Income" onEdit={() => onEditStep(2)}>
        <div className="p-3 rounded-xl bg-[#EEF7ED] border border-[#CBE8CB] flex items-center justify-between">
          <span className="text-xs font-bold text-[#16834B]">Total Annual Household Income</span>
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
                  {m.nameOrRelationship || `Member ${idx + 1}`}:{' '}
                  <span className="font-medium text-[#68718A]">
                    {occ?.occupation || '—'} ({occ?.employmentStatus || '—'})
                  </span>
                </span>
                <span className="font-semibold text-[#22256F] tabular-nums">
                  {occ?.income.notApplicableOrUnknown
                    ? 'Not applicable / Unknown'
                    : `${formatINR(annualizeIncome(occ.income))}/yr`}
                </span>
              </div>
            );
          })}
        </div>
      </ReviewSectionCard>

      {/* 3. Household Conditions */}
      <ReviewSectionCard number={3} title="Household Conditions" onEdit={() => onEditStep(3)}>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div>
            <dt className="text-[#68718A]">Basic Needs</dt>
            <dd className="font-bold text-[#252A42] mt-0.5">
              {profile.conditions.basicNeedsStatus || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#68718A]">House Type & Ownership</dt>
            <dd className="font-bold text-[#252A42] mt-0.5">
              {profile.conditions.houseType || '—'} · {profile.conditions.houseOwnership || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#68718A]">Rooms</dt>
            <dd className="font-bold text-[#252A42] mt-0.5 tabular-nums">
              {profile.conditions.numberOfRooms !== '' ? profile.conditions.numberOfRooms : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#68718A]">Electricity / Water</dt>
            <dd className="font-bold text-[#252A42] mt-0.5">
              Electricity: {profile.conditions.hasElectricity || '—'} · Water:{' '}
              {profile.conditions.hasWater || '—'}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[#68718A]">Ration Card</dt>
            <dd className="font-bold text-[#252A42] mt-0.5">
              {profile.conditions.hasRationCard || '—'}
              {profile.conditions.rationCardCategory
                ? ` (${profile.conditions.rationCardCategory})`
                : ''}
            </dd>
          </div>
        </dl>
      </ReviewSectionCard>

      {/* 4. Location Details */}
      <ReviewSectionCard number={4} title="Location Details" onEdit={() => onEditStep(4)}>
        <dl className="space-y-2 text-xs">
          <div>
            <dt className="text-[#68718A]">Permanent Residence</dt>
            <dd className="font-bold text-[#252A42]">{formatPlace(profile.locations.permanent)}</dd>
          </div>
          <div>
            <dt className="text-[#68718A]">Current Residence</dt>
            <dd className="font-bold text-[#252A42]">
              {profile.locations.currentSameAsPermanent
                ? 'Same as permanent residence'
                : formatPlace(profile.locations.current)}
            </dd>
          </div>
          <div>
            <dt className="text-[#68718A]">Workplace Location</dt>
            <dd className="font-bold text-[#252A42]">
              {!profile.locations.workplaceApplicable
                ? 'Not separately applicable'
                : profile.locations.workplaceSameAsCurrent
                ? 'Same as current residence'
                : formatPlace(profile.locations.workplace)}
            </dd>
          </div>
        </dl>
      </ReviewSectionCard>

      {/* 5. Government Documents (Strictly Yes/No Availability) */}
      <ReviewSectionCard number={5} title="Government Documents (Availability Only)" onEdit={() => onEditStep(5)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {[
            { label: 'Aadhaar Card', val: profile.documents.aadhaarCard },
            { label: 'Caste Certificate', val: profile.documents.casteCertificate },
            { label: 'Income Certificate', val: profile.documents.incomeCertificate },
            { label: 'Domicile Certificate', val: profile.documents.domicileCertificate },
            { label: 'Ration Card', val: profile.documents.rationCard },
            ...(showDisabilityDoc
              ? [{ label: 'Disability Certificate', val: profile.documents.disabilityCertificate }]
              : []),
            { label: 'Land Ownership Docs', val: profile.documents.landOwnershipDocuments },
          ].map((doc) => (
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
                {doc.val || '—'}
              </span>
            </div>
          ))}
        </div>
      </ReviewSectionCard>

      {/* 6. Existing Government Benefits */}
      <ReviewSectionCard number={6} title="Existing Government Benefits" onEdit={() => onEditStep(6)}>
        {profile.existingBenefits.noneOfTheAbove ? (
          <p className="text-xs font-semibold text-[#68718A]">None of the Above selected.</p>
        ) : profile.existingBenefits.schemes.length === 0 ? (
          <p className="text-xs text-[#68718A]">No schemes listed.</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {profile.existingBenefits.schemes.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2">
                <span className="font-bold text-[#252A42]">{s.schemeName}</span>
                <span className="text-[#68718A]">
                  {memberNameById(s.memberId)} · {s.applicationStatus}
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
      <ReviewSectionCard number={7} title="Loans & Financial Status" onEdit={() => onEditStep(7)}>
        <div className="space-y-2 text-xs">
          <p>
            <span className="text-[#68718A]">Active Loans: </span>
            <span className="font-bold text-[#252A42]">
              {profile.loansAndFinance.hasActiveLoan === 'Yes'
                ? `${profile.loansAndFinance.loans.length} active loan(s)`
                : profile.loansAndFinance.hasActiveLoan || '—'}
            </span>
          </p>
          {profile.loansAndFinance.loans.map((l) => (
            <p key={l.id} className="text-[#68718A] pl-3">
              • {l.loanType} ({memberNameById(l.memberId)})
              {l.outstandingAmount ? ` · ${formatINR(Number(l.outstandingAmount))}` : ''}
              {l.institutionName ? ` · ${l.institutionName}` : ''}
            </p>
          ))}
          <p>
            <span className="text-[#68718A]">Bank Account Available for Benefits: </span>
            <span className="font-bold text-[#16834B]">
              {profile.loansAndFinance.bankAccount.hasBankAccountForBenefits || '—'}
            </span>
          </p>
        </div>
      </ReviewSectionCard>

      {/* 8. Assets & Vehicles */}
      <ReviewSectionCard number={8} title="Assets & Vehicles" onEdit={() => onEditStep(8)}>
        {profile.assets.noneOfTheAbove ? (
          <p className="text-xs font-semibold text-[#68718A]">None of the Above selected.</p>
        ) : (
          <div className="space-y-1.5 text-xs">
            <p className="font-bold text-[#252A42]">
              Selected assets:{' '}
              {profile.assets.selectedAssets.length > 0
                ? profile.assets.selectedAssets.join(', ')
                : 'None'}
            </p>
            {profile.assets.selectedAssets.includes('agriculturalLand') && (
              <p className="text-[#68718A]">
                Agricultural Land:{' '}
                {profile.assets.landAreaAcres !== ''
                  ? `${profile.assets.landAreaAcres} acres`
                  : 'Owned'}
                {profile.assets.landOwnershipDetails
                  ? ` · ${profile.assets.landOwnershipDetails}`
                  : ''}
              </p>
            )}
            {profile.assets.otherAssetsDescription && (
              <p className="text-[#68718A]">Other: {profile.assets.otherAssetsDescription}</p>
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
              Informed Consent for Personalised Scheme Suggestions
            </strong>
            I confirm that the household information shared above is accurate to the best of my
            knowledge and consent to JanSarthi processing these details solely to suggest
            potentially relevant Central and State government welfare schemes. I understand that
            JanSarthi is an independent platform and official scheme eligibility is verified only by
            the respective government portals.
          </span>
        </label>
      </div>
    </div>
  );
}
