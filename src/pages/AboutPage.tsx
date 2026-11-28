import React from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  Database,
  FileText,
  Info,
  Lock,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Breadcrumbs } from '../components/common/Breadcrumbs';

export function AboutPage() {
  const { dataSources } = useApp();

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'About JanSarthi' }]} />

      {/* Header */}
      <section className="bg-white border border-[#E5E7EF] rounded-3xl p-6 sm:p-10 shadow-2xs">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#16834B] mb-2">
          <span className="w-7 h-1 rounded-full tricolour-bar inline-block" aria-hidden="true" />
          Independent Civic Information Initiative
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#22256F] tracking-tight">
          About JanSarthi
        </h1>
        <p className="text-[15px] text-[#68718A] leading-relaxed max-w-3xl mt-3">
          JanSarthi (<span className="font-semibold text-[#252A42]">जन योजनाओं तक आपका साथी</span>)
          helps Indian citizens discover Central and State government welfare schemes, understand
          benefits and application steps in plain language, and identify potentially relevant
          programmes based on household circumstances.
        </p>

        <div
          id="disclaimer"
          className="mt-6 p-4 rounded-2xl bg-[#FEF6E8] border border-[#FBE3C2] flex items-start gap-3"
        >
          <ShieldAlert className="w-5 h-5 text-[#C26A12] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-[#252A42] leading-relaxed">
            <strong>Important Disclaimer:</strong> JanSarthi is an independent citizen information
            platform and is <strong>not</strong> an official website of the Government of India or
            any State Government. JanSarthi does not process official applications or guarantee
            scheme eligibility.
          </p>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white border border-[#E5E7EF] rounded-3xl p-6 sm:p-8">
        <h2 className="text-2xl font-extrabold text-[#22256F] flex items-center gap-2.5 mb-6">
          <Sparkles className="w-6 h-6 text-[#F28C28]" aria-hidden="true" />
          How Personalised Scheme Discovery Works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: 'Create an Email Account',
              desc: 'Register securely using your email address and a strong password — no mobile OTP or document uploads required.',
            },
            {
              step: '02',
              title: 'Share Household Details (9 Steps)',
              desc: 'Provide structured family, occupation, housing, location, and Yes/No document availability details at your own pace.',
            },
            {
              step: '03',
              title: 'Review Suggested Schemes',
              desc: 'Explore grouped scheme recommendations relevant to your household, then apply directly on official government portals.',
            },
          ].map((item) => (
            <div key={item.step} className="p-5 rounded-2xl bg-[#FFFCF7] border border-[#E5E7EF]">
              <span className="text-xs font-extrabold text-[#F28C28] tabular-nums">{item.step}</span>
              <h3 className="text-base font-extrabold text-[#22256F] mt-1">{item.title}</h3>
              <p className="text-sm text-[#68718A] mt-2 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-6">
          <Link
            to="/profile/setup"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-semibold hover:bg-[#171B54]"
          >
            Start Household Profile
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Data Sources */}
      <section id="data-sources" className="bg-white border border-[#E5E7EF] rounded-3xl p-6 sm:p-8">
        <h2 className="text-2xl font-extrabold text-[#22256F] flex items-center gap-2.5 mb-4">
          <Database className="w-6 h-6 text-[#16834B]" aria-hidden="true" />
          Public Data Sources
        </h2>
        <p className="text-sm text-[#68718A] mb-5 max-w-3xl">
          Scheme information displayed on JanSarthi is structured from publicly published official
          scheme portals and datasets provided through our backend catalog.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {dataSources.map((src) => (
            <div key={src.id} className="p-4 rounded-2xl border border-[#E5E7EF] bg-[#FFFCF7]">
              <h3 className="text-sm font-extrabold text-[#22256F]">{src.name}</h3>
              <p className="text-xs text-[#68718A] mt-1 leading-relaxed">{src.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy, Terms, Accessibility, Sitemap */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section id="privacy" className="bg-white border border-[#E5E7EF] rounded-2xl p-6 space-y-3">
          <h2 className="text-lg font-extrabold text-[#22256F] flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#22256F]" aria-hidden="true" />
            Privacy Policy & Data Minimalism
          </h2>
          <p className="text-sm text-[#68718A] leading-relaxed">
            JanSarthi follows strict data minimisation. We never request Aadhaar numbers,
            certificate numbers, document file uploads, bank account numbers, IFSC codes, or vehicle
            registration numbers. Sensitive fields such as social category or pregnancy status are
            strictly optional and collected with informed consent solely to suggest relevant schemes.
            You may edit or delete your profile anytime.
          </p>
        </section>

        <section id="terms" className="bg-white border border-[#E5E7EF] rounded-2xl p-6 space-y-3">
          <h2 className="text-lg font-extrabold text-[#22256F] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#F28C28]" aria-hidden="true" />
            Terms of Use
          </h2>
          <p className="text-sm text-[#68718A] leading-relaxed">
            Information on JanSarthi is provided for citizen awareness and discovery. Always confirm
            official eligibility criteria, documentation checklists, and deadlines on the linked
            government portal prior to submitting any formal application.
          </p>
        </section>

        <section id="accessibility" className="bg-white border border-[#E5E7EF] rounded-2xl p-6 space-y-3">
          <h2 className="text-lg font-extrabold text-[#22256F] flex items-center gap-2">
            <Accessibility className="w-5 h-5 text-[#16834B]" aria-hidden="true" />
            Accessibility Statement
          </h2>
          <p className="text-sm text-[#68718A] leading-relaxed">
            JanSarthi is built with semantic HTML landmarks, keyboard navigation support, visible
            focus indicators, high-contrast typography, and clear form labels so citizens using
            assistive technologies can navigate seamlessly.
          </p>
        </section>

        <section id="sitemap" className="bg-white border border-[#E5E7EF] rounded-2xl p-6 space-y-3">
          <h2 className="text-lg font-extrabold text-[#22256F] flex items-center gap-2">
            <Info className="w-5 h-5 text-[#22256F]" aria-hidden="true" />
            Sitemap
          </h2>
          <div className="grid grid-cols-2 gap-2 text-sm text-[#22256F] font-semibold">
            <Link to="/" className="hover:underline">Home</Link>
            <Link to="/schemes" className="hover:underline">All Schemes</Link>
            <Link to="/central" className="hover:underline">Central Schemes</Link>
            <Link to="/states" className="hover:underline">States & UTs</Link>
            <Link to="/login" className="hover:underline">Login</Link>
            <Link to="/register" className="hover:underline">Register</Link>
            <Link to="/profile/setup" className="hover:underline">Household Setup</Link>
            <Link to="/recommendations" className="hover:underline">Recommendations</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
