import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Landmark } from 'lucide-react';
import type { Scheme } from '../../types';
import { SchemeCardArtwork } from '../illustrations/CivicIllustrations';
import { useI18n } from '../../i18n/useI18n';

export function SchemeCard({ scheme }: { scheme: Scheme }) {
  const { t, categoryLabel, schemeBlurb } = useI18n();
  return (
    <article className="bg-white border border-[#E5E7EF] rounded-2xl p-5 flex flex-col justify-between shadow-2xs hover:shadow-md hover:border-[#22256F]/25 transition-all">
      <div>
        {/* Ministry kicker */}
        <div className="flex items-center gap-2 text-xs font-medium text-[#68718A] mb-3">
          <Landmark className="w-3.5 h-3.5 text-[#16834B] shrink-0" aria-hidden="true" />
          <span className="truncate">{scheme.ministry}</span>
        </div>

        {/* Title + Artwork row */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-extrabold text-[#22256F] leading-snug mb-2">
              <Link to={`/schemes/${scheme.slug}`} className="hover:underline">
                {scheme.name}
              </Link>
            </h3>
            <p className="text-sm text-[#68718A] leading-relaxed line-clamp-3">
              {schemeBlurb(scheme.slug, scheme.shortDescription)}
            </p>
          </div>
          <SchemeCardArtwork kind={scheme.illustrationKey} />
        </div>

        {/* Clean metadata row */}
        <div className="mt-4 pt-3 border-t border-[#E5E7EF]/70 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span
            className={`font-bold ${
              scheme.schemeType === 'Central' ? 'text-[#C26A12]' : 'text-[#16834B]'
            }`}
          >
            {scheme.schemeType === 'Central' ? t('central') : scheme.stateName ?? t('stateWord')}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="font-semibold text-[#252A42]">
            {categoryLabel(scheme.categorySlug, scheme.categoryName)}
          </span>
          {scheme.benefitSummary && (
            <>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-bold text-[#22256F] tabular-nums">{scheme.benefitSummary}</span>
            </>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-5 flex items-center gap-2.5">
        <Link
          to={`/schemes/${scheme.slug}`}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#22256F] hover:bg-slate-50 whitespace-nowrap"
        >
          {t('viewDetails')}
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
        {scheme.officialPortalUrl && (
          <a
            href={scheme.officialPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-semibold hover:bg-[#171B54] whitespace-nowrap"
          >
            {t('apply')}
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}
