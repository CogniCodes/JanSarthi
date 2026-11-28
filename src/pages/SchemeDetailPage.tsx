import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileCheck2,
  HelpCircle,
  Info,
  Landmark,
  ListChecks,
  ShieldCheck,
} from 'lucide-react';
import type { Scheme } from '../types';
import { janSarthiApi } from '../services/apiClient';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { SchemeCardArtwork } from '../components/illustrations/CivicIllustrations';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StateComponents';

export function SchemeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [scheme, setScheme] = useState<Scheme | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const result = await janSarthiApi.getSchemeById(id);
        if (active) setScheme(result);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to fetch scheme details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
        <LoadingSkeleton count={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12">
        <ErrorState message={error} />
      </div>
    );
  }

  if (!scheme) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          title="Scheme not found"
          description="The requested government scheme record could not be found in the directory."
          actionLabel="Back to All Schemes"
          onAction={() => window.history.back()}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs
        items={[
          { label: 'All Schemes', to: '/schemes' },
          { label: scheme.categoryName, to: `/categories/${scheme.categorySlug}` },
          { label: scheme.name },
        ]}
      />

      {/* Scheme Hero Summary Card */}
      <div className="bg-white border border-[#E5E7EF] rounded-3xl p-6 sm:p-8 mb-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex items-start gap-5 flex-1">
            <SchemeCardArtwork kind={scheme.illustrationKey} />
            <div className="space-y-2.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#68718A]">
                <span className="inline-flex items-center gap-1.5 text-[#16834B]">
                  <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
                  {scheme.ministry}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#C26A12] font-bold">
                  {scheme.schemeType === 'Central' ? 'Central Scheme' : `${scheme.stateName} State Scheme`}
                </span>
                <span aria-hidden="true">·</span>
                <span>{scheme.categoryName}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#22256F] tracking-tight">
                {scheme.name}
              </h1>

              <p className="text-[15px] text-[#252A42]/85 leading-relaxed max-w-3xl">
                {scheme.fullDescription}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[#68718A]">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  Last updated: {scheme.lastUpdated}
                </span>
                {scheme.benefitSummary && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-[#22256F]">Key Benefit: {scheme.benefitSummary}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 lg:w-60">
            {scheme.officialPortalUrl && (
              <a
                href={scheme.officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#22256F] text-white text-sm font-semibold hover:bg-[#171B54] whitespace-nowrap"
              >
                Visit Official Portal
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            )}
            <Link
              to="/schemes"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#22256F] hover:bg-slate-50 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Directory
            </Link>
          </div>
        </div>
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Benefits */}
          <section className="bg-white border border-[#E5E7EF] rounded-2xl p-6">
            <h2 className="text-lg font-extrabold text-[#22256F] flex items-center gap-2.5 mb-4">
              <CheckCircle2 className="w-5 h-5 text-[#16834B]" aria-hidden="true" />
              Benefits
            </h2>
            <ul className="space-y-3">
              {scheme.benefits.map((benefit, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-[#252A42] leading-relaxed">
                  <span className="w-5 h-5 rounded-full bg-[#EEF7ED] text-[#16834B] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Eligibility Criteria */}
          <section className="bg-white border border-[#E5E7EF] rounded-2xl p-6">
            <h2 className="text-lg font-extrabold text-[#22256F] flex items-center gap-2.5 mb-4">
              <ShieldCheck className="w-5 h-5 text-[#22256F]" aria-hidden="true" />
              Eligibility Criteria
            </h2>
            <ul className="space-y-2.5 list-disc pl-5 text-sm text-[#252A42] leading-relaxed">
              {scheme.eligibilityCriteria.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>

          {/* How to Apply */}
          <section className="bg-white border border-[#E5E7EF] rounded-2xl p-6">
            <h2 className="text-lg font-extrabold text-[#22256F] flex items-center gap-2.5 mb-4">
              <ListChecks className="w-5 h-5 text-[#F28C28]" aria-hidden="true" />
              How to Apply
            </h2>
            <ol className="space-y-3">
              {scheme.howToApply.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-[#252A42] leading-relaxed">
                  <span className="w-6 h-6 rounded-lg bg-[#22256F]/8 text-[#22256F] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Frequently Asked Questions */}
          {scheme.faqs && scheme.faqs.length > 0 && (
            <section className="bg-white border border-[#E5E7EF] rounded-2xl p-6">
              <h2 className="text-lg font-extrabold text-[#22256F] flex items-center gap-2.5 mb-4">
                <HelpCircle className="w-5 h-5 text-[#22256F]" aria-hidden="true" />
                Frequently Asked Questions
              </h2>
              <div className="divide-y divide-[#E5E7EF]">
                {scheme.faqs.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div key={idx} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-3 text-left py-1.5 text-sm font-bold text-[#252A42] hover:text-[#22256F]"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 text-[#68718A] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="text-sm text-[#68718A] leading-relaxed pt-2 pb-1">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          {scheme.requiredDocuments && scheme.requiredDocuments.length > 0 && (
            <div className="bg-white border border-[#E5E7EF] rounded-2xl p-6">
              <h2 className="text-base font-extrabold text-[#22256F] flex items-center gap-2 mb-3.5">
                <FileCheck2 className="w-5 h-5 text-[#16834B]" aria-hidden="true" />
                Commonly Required Documents
              </h2>
              <ul className="space-y-2.5 text-sm text-[#252A42]">
                {scheme.requiredDocuments.map((doc, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22256F] mt-2 shrink-0" />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-[#FFFCF7] border border-[#E5E7EF] rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#22256F]">
              <Info className="w-4 h-4 text-[#F28C28]" aria-hidden="true" />
              Official Verification Notice
            </div>
            <p className="text-xs text-[#68718A] leading-relaxed">
              JanSarthi is an independent citizen information platform. Final eligibility, benefit
              amounts, and application deadlines are governed solely by the official department
              circulars and portal linked above.
            </p>
            <Link
              to="/profile/setup"
              className="block text-center px-4 py-2.5 rounded-xl bg-[#F28C28] text-white text-xs font-bold hover:bg-[#dc7a1b]"
            >
              Check personalised household suggestions
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
