import React from 'react';
import { FileCheck2, ShieldCheck } from 'lucide-react';
import type {
  DocumentAvailabilityValue,
  GovernmentDocumentAvailability,
  HouseholdProfile,
} from '../../types';
import { hasAnyDisabledMember } from '../../utils/householdCalculations';

interface Step5Props {
  profile: HouseholdProfile;
  onChange: (next: HouseholdProfile) => void;
}

interface DocumentRow {
  key: keyof GovernmentDocumentAvailability;
  label: string;
  helper: string;
  conditional?: boolean;
}

export function Step5DocumentAvailability({ profile, onChange }: Step5Props) {
  const showDisabilityCertificate = hasAnyDisabledMember(profile.members);

  const documentRows: DocumentRow[] = [
    {
      key: 'aadhaarCard',
      label: 'Aadhaar Card',
      helper: 'Availability of Aadhaar card for household members.',
    },
    {
      key: 'casteCertificate',
      label: 'Caste Certificate',
      helper: 'Issued by the competent state/district revenue authority, if applicable.',
    },
    {
      key: 'incomeCertificate',
      label: 'Income Certificate',
      helper: 'Official household income certificate issued by state e-District / Tehsil.',
    },
    {
      key: 'domicileCertificate',
      label: 'Domicile Certificate',
      helper: 'State residence / domicile proof used for state-specific welfare schemes.',
    },
    {
      key: 'rationCard',
      label: 'Ration Card',
      helper: 'State or NFSA family ration card.',
    },
    ...(showDisabilityCertificate
      ? [
          {
            key: 'disabilityCertificate' as const,
            label: 'Disability Certificate (UDID / Medical Board)',
            helper: 'Shown because a household member reported a disability in Step 1.',
            conditional: true,
          },
        ]
      : []),
    {
      key: 'landOwnershipDocuments',
      label: 'Land Ownership Documents',
      helper: 'Khatauni, 7/12 extract, patta, or state agricultural land record.',
    },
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
            Availability Only — No Uploads or Document Numbers Needed
          </p>
          <p className="mt-0.5 text-[#252A42]/80">
            Please select only <strong>YES</strong> or <strong>NO</strong> to indicate whether your
            household currently has each document. JanSarthi never asks for Aadhaar numbers,
            certificate numbers, photographs, or file uploads.
          </p>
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
                    {doc.label} <span className="text-red-600">*</span>
                  </h3>
                  <p className="text-xs text-[#68718A] mt-0.5">{doc.helper}</p>
                </div>
              </div>

              <div
                role="radiogroup"
                aria-label={`${doc.label} availability`}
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
                      {choice.toUpperCase()}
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
