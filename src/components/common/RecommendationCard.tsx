import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Info, UserCheck } from 'lucide-react';
import type { Recommendation } from '../../types';

export function RecommendationCard({ recommendation }: { recommendation: Recommendation }) {
  const { scheme, relevantMemberName, reasonSummary, eligibilityNote, verificationNotice } =
    recommendation;

  return (
    <article className="bg-white border border-[#E5E7EF] rounded-2xl p-6 flex flex-col justify-between shadow-2xs hover:shadow-md transition-all">
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#68718A]">{scheme.ministry}</span>
          <span className="font-bold text-[#16834B]">
            {scheme.schemeType === 'Central' ? 'Central' : scheme.stateName}
            {scheme.benefitSummary ? ` · ${scheme.benefitSummary}` : ''}
          </span>
        </div>

        <div>
          <h3 className="text-lg font-extrabold text-[#22256F] leading-snug mb-1.5">
            <Link to={`/schemes/${scheme.slug}`} className="hover:underline">
              {scheme.name}
            </Link>
          </h3>
          <p className="text-sm text-[#68718A] leading-relaxed">{scheme.shortDescription}</p>
        </div>

        {relevantMemberName && (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#22256F] bg-[#22256F]/6 px-3 py-1.5 rounded-lg">
            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Relevant member: {relevantMemberName}</span>
          </div>
        )}

        <div className="p-3.5 rounded-xl bg-[#FFFCF7] border border-[#E5E7EF] space-y-1.5">
          <p className="text-xs font-bold text-[#252A42]">Why this scheme was suggested</p>
          <p className="text-xs text-[#68718A] leading-relaxed">{reasonSummary}</p>
          {eligibilityNote && (
            <p className="text-xs text-[#252A42]/80 pt-1 border-t border-[#E5E7EF]/80">
              <span className="font-semibold">Eligibility summary: </span>
              {eligibilityNote}
            </p>
          )}
        </div>

        <p className="flex items-start gap-1.5 text-[11px] text-[#68718A] leading-relaxed">
          <Info className="w-3.5 h-3.5 text-[#F28C28] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{verificationNotice}</span>
        </p>
      </div>

      <div className="mt-5 pt-4 border-t border-[#E5E7EF]/70 flex items-center gap-2.5">
        <Link
          to={`/schemes/${scheme.slug}`}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#22256F] hover:bg-slate-50 whitespace-nowrap"
        >
          View Details
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
        {scheme.officialPortalUrl && (
          <a
            href={scheme.officialPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-semibold hover:bg-[#171B54] whitespace-nowrap"
          >
            Official Portal
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}
