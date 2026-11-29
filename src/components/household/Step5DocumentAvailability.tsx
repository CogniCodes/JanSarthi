import React from 'react';
import { FileCheck2, ShieldCheck } from 'lucide-react';
import type {
  DocumentAvailabilityValue,
  GovernmentDocumentAvailability,
  HouseholdProfile,
} from '../../types';
import { hasAnyDisabledMember } from '../../utils/householdCalculations';
import { useHouseholdCopy } from '../../i18n/householdCopy';
import type { HKey } from '../../i18n/householdCopy';

interface Step5Props {
  profile: HouseholdProfile;
  onChange: (next: HouseholdProfile) => void;
}

interface DocumentRow {
  key: keyof GovernmentDocumentAvailability;
  label: HKey;
  helper: HKey;
  conditional?: boolean;
}

export function Step5DocumentAvailability({ profile, onChange }: Step5Props) {
  const { h } = useHouseholdCopy();
  const showDisabilityCertificate = hasAnyDisabledMember(profile.members);

  const documentRows: DocumentRow[] = [
    { key: 'aadhaarCard', label: 'docAadhaar', helper: 'docAadhaarH' },
    { key: 'casteCertificate', label: 'docCaste', helper: 'docCasteH' },
    { key: 'incomeCertificate', label: 'docIncome', helper: 'docIncomeH' },
    { key: 'domicileCertificate', label: 'docDom', helper: 'docDomH' },
    { key: 'rationCard', label: 'docRation', helper: 'docRationH' },
    ...(showDisabilityCertificate
      ? [
          {
            key: 'disabilityCertificate' as const,
            label: 'docDis' as const,
            helper: 'docDisH' as const,
            conditional: true,
          },
        ]
      : []),
    { key: 'landOwnershipDocuments', label: 'docLand', helper: 'docLandH' },
  ];

  function setDocAvailability(
    key: keyof GovernmentDocumentAvailability,
    value: DocumentAvailabilityValue
  ) {
    onChange({
      ...profile,
      documents: {
        ...profile.documents,
        [key]: value,
      },
    });
  }

  return (
    <div className="space-y-5">
      {/* Privacy Assurance Banner — Availability Only */}
      <div className="bg-[#EEF7ED] border border-[#CBE8CB] rounded-2xl p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#16834B] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs text-[#252A42] leading-relaxed">
          <p className="font-extrabold text-[#16834B]">
            {h('availTitle')}
          </p>
          <p className="mt-0.5 text-[#252A42]/80">{h('availBody')}</p>
        </div>
      </div>

      {/* Strictly YES / NO List */}
      <div className="space-y-3">
        {documentRows.map((doc) => {
          const currentVal = profile.documents[doc.key];
          return (
            <div
              key={doc.key}
              className="bg-white border border-[#E5E7EF] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F4F6FB] text-[#22256F] flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#22256F]">
                    {h(doc.label)} <span className="text-red-600">*</span>
                  </h3>
                  <p className="text-xs text-[#68718A] mt-0.5">{h(doc.helper)}</p>
                </div>
              </div>

              <div
                role="radiogroup"
                aria-label={h('docAvail', { name: h(doc.label) })}
                className="grid grid-cols-2 gap-2.5 sm:w-52 shrink-0"
              >
                {(['Yes', 'No'] as const).map((choice) => {
                  const selected = currentVal === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setDocAvailability(doc.key, choice)}
                      className={`py-2.5 px-4 rounded-xl border text-sm font-extrabold tracking-wide transition-all ${
                        selected
                          ? choice === 'Yes'
                            ? 'bg-[#16834B] border-[#16834B] text-white shadow-2xs'
                            : 'bg-[#22256F] border-[#22256F] text-white shadow-2xs'
                          : 'bg-white border-[#D4DAE8] text-[#252A42] hover:bg-slate-50'
                      }`}
                    >
                      {choice === 'Yes' ? h('optYes') : h('optNo')}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
