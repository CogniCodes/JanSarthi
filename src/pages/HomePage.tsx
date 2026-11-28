import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Coins,
  Globe,
  Handshake,
  Home,
  Languages,
  Layers,
  Megaphone,
  ShieldCheck,
  Smartphone,
  Sprout,
  Target,
  Users,
  Wrench,
} from 'lucide-react';
import type { Category, Scheme, SchemeUpdate } from '../types';
import { janSarthiApi } from '../services/apiClient';
import { useApp } from '../context/AppContext';
import {
  ClipboardChecklistIllustration,
  IndiaGateBannerIllustration,
  IndiaMapIcon,
  ParliamentHeroIllustration,
} from '../components/illustrations/CivicIllustrations';
import { SearchBar } from '../components/common/SearchBar';
import { CategoryCard } from '../components/common/CategoryCard';
import { SchemeCard } from '../components/common/SchemeCard';
import { UpdateCard } from '../components/common/UpdateCard';
import { ErrorState, LoadingSkeleton } from '../components/ui/StateComponents';

const POPULAR_SEARCHES = [
  { label: 'Farmer', query: 'Farmer', icon: Sprout, color: 'text-[#16834B]' },
  { label: 'Scholarship', query: 'Scholarship', icon: BookOpen, color: 'text-[#F28C28]' },
  { label: 'Women', query: 'Women', icon: Users, color: 'text-[#7C3AED]' },
  { label: 'Housing', query: 'Housing', icon: Home, color: 'text-[#EA580C]' },
  { label: 'Loan', query: 'Loan', icon: Coins, color: 'text-[#D97706]' },
  { label: 'Skill Training', query: 'Skill', icon: Wrench, color: 'text-[#22256F]' },
];

export function HomePage() {
  const navigate = useNavigate();
  const { user, stats, dataSources } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [allSchemes, setAllSchemes] = useState<Scheme[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredSchemes, setFeaturedSchemes] = useState<Scheme[]>([]);
  const [latestUpdates, setLatestUpdates] = useState<SchemeUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadHomeData() {
    setLoading(true);
    setError(null);
    try {
      const [cats, featured, updates, summaries] = await Promise.all([
        janSarthiApi.getCategories(),
        janSarthiApi.getFeaturedSchemes(),
        janSarthiApi.getLatestUpdates(),
        janSarthiApi.getAllSchemesList(),
      ]);
      setCategories(cats);
      setFeaturedSchemes(featured);
      setLatestUpdates(updates);
      setAllSchemes(summaries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load homepage information.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHomeData();
  }, []);

  function handleSearchSubmit(query: string) {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    navigate(`/schemes${params.toString() ? `?${params.toString()}` : ''}`);
  }

  function renderSourceIcon(type: 'shield' | 'globe' | 'building' | 'smartphone') {
    switch (type) {
      case 'shield':
        return <ShieldCheck className="w-4 h-4 text-[#16834B]" />;
      case 'globe':
        return <Globe className="w-4 h-4 text-[#2563EB]" />;
      case 'building':
        return <Building2 className="w-4 h-4 text-[#22256F]" />;
      case 'smartphone':
        return <Smartphone className="w-4 h-4 text-[#0284C7]" />;
    }
  }

  return (
    <div className="overflow-x-clip">
      {/* SECTION C: HERO */}
      <section className="relative bg-gradient-to-b from-[#FFF9EE] via-[#FFFCF7] to-[#FFFCF7] border-b border-[#E5E7EF]/70">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-10 pb-8 lg:pt-12 lg:pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left Copy & Search */}
            <div className="lg:col-span-7 z-10 space-y-5">
              <h1 className="text-[36px] sm:text-[46px] lg:text-[50px] font-extrabold tracking-tight text-[#22256F] leading-[1.12] [text-wrap:balance]">
                Government schemes,{' '}
                <span className="text-[#F28C28]">made simple</span> for{' '}
                <span className="text-[#16834B] inline-block relative">
                  every citizen.
                  <svg
                    viewBox="0 0 240 12"
                    fill="none"
                    className="w-full h-2.5 -mt-0.5"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 7C62 2 162 2 238 8"
                      stroke="#F28C28"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <path
                      d="M14 10C78 6 168 6 226 10"
                      stroke="#16834B"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="text-base sm:text-[17px] text-[#252A42]/80 leading-relaxed max-w-xl">
                Explore, understand and apply for Central and State government welfare schemes — all
                in one place, in your language.
              </p>

              {/* Hero Search Bar */}
              <div className="pt-1 max-w-xl">
                <SearchBar
                  value={searchQuery}
                  onChange={setSearchQuery}
                  onSubmit={handleSearchSubmit}
                  suggestions={allSchemes}
                  onSelectSuggestion={(scheme) => navigate(`/schemes/${scheme.slug}`)}
                  size="hero"
                />
              </div>

              {/* Popular Search Controls */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-xs font-bold text-[#68718A] mr-1">Popular:</span>
                {POPULAR_SEARCHES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleSearchSubmit(item.query)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-[#E5E7EF] text-xs font-semibold text-[#252A42] hover:border-[#22256F]/40 hover:text-[#22256F] shadow-2xs whitespace-nowrap"
                    >
                      <Icon className={`w-3.5 h-3.5 ${item.color}`} aria-hidden="true" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Parliament Illustration */}
            <div className="lg:col-span-5">
              <ParliamentHeroIllustration />
            </div>
          </div>

          {/* SECTIONS E & F: PLATFORM STATISTICS + DATA SOURCES */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Dynamic Statistics */}
            <div className="lg:col-span-6 bg-white border border-[#E5E7EF] rounded-2xl px-5 py-4 grid grid-cols-3 divide-x divide-[#E5E7EF] shadow-2xs">
              <div className="flex items-center gap-3 pr-3">
                <div className="w-10 h-10 rounded-xl bg-[#FEF6E8] text-[#F28C28] flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xl sm:text-2xl font-extrabold text-[#22256F] tabular-nums leading-none">
                    {stats ? stats.totalSchemesLabel : '—'}
                  </p>
                  <p className="text-xs font-medium text-[#68718A] mt-1 truncate">Schemes Indexed</p>
                </div>
              </div>

              <div className="flex items-center gap-3 px-3 sm:px-4">
                <div className="w-10 h-10 rounded-xl bg-[#EEF7ED] text-[#16834B] flex items-center justify-center shrink-0">
                  <IndiaMapIcon className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xl sm:text-2xl font-extrabold text-[#22256F] tabular-nums leading-none">
                    {stats ? stats.totalStatesLabel : '—'}
                  </p>
                  <p className="text-xs font-medium text-[#68718A] mt-1 truncate">States / UTs</p>
                </div>
              </div>

              <div className="flex items-center gap-3 pl-3 sm:pl-4">
                <div className="w-10 h-10 rounded-xl bg-[#EDF3FE] text-[#22256F] flex items-center justify-center shrink-0">
                  <Languages className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xl sm:text-2xl font-extrabold text-[#22256F] tabular-nums leading-none">
                    {stats ? stats.supportedLanguagesLabel : '—'}
                  </p>
                  <p className="text-xs font-medium text-[#68718A] mt-1 truncate">Languages</p>
                </div>
              </div>
            </div>

            {/* Data Sources */}
            <div className="lg:col-span-6 bg-white border border-[#E5E7EF] rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <span className="text-xs font-bold text-[#252A42] whitespace-nowrap">
                Data Sources:
              </span>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {dataSources.map((src) => (
                  <Link
                    key={src.id}
                    to="/about#data-sources"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#252A42] hover:text-[#22256F] whitespace-nowrap"
                  >
                    {renderSourceIcon(src.iconType)}
                    <span>{src.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
          <ErrorState message={error} onRetry={loadHomeData} />
        </div>
      )}

      {/* SECTION G: BROWSE BY CATEGORY */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="flex flex-col gap-0.5 w-7" aria-hidden="true">
                <span className="h-[3px] w-full rounded-full bg-[#F28C28]" />
                <span className="h-[3px] w-full rounded-full bg-[#16834B]" />
              </span>
              <span className="text-xs font-bold text-[#22256F]">Browse by Category</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#22256F] tracking-tight">
              Find the right scheme for your need
            </h2>
            <p className="text-sm text-[#68718A] mt-1">
              From agriculture to finance, education to social security — explore schemes by category.
            </p>
          </div>
          <Link
            to="/schemes"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#22256F] hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto"
          >
            View all categories
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton count={6} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {categories.map((cat) => (
              <CategoryCard key={cat.slug} category={cat} />
            ))}
          </div>
        )}
      </section>

      {/* SECTION H: FEATURED SCHEMES */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FEF6E8] text-[#F28C28] flex items-center justify-center shrink-0 mt-0.5">
              <Award className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#22256F] tracking-tight">
                Featured Schemes
              </h2>
              <p className="text-sm text-[#68718A] mt-0.5">
                Widely accessed Central and State government welfare programmes.
              </p>
            </div>
          </div>
          <Link
            to="/schemes"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#22256F] hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto"
          >
            Browse all schemes
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton count={3} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredSchemes.map((scheme) => (
              <SchemeCard key={scheme.id} scheme={scheme} />
            ))}
          </div>
        )}
      </section>

      {/* SECTIONS D, I & J: LATEST UPDATES + BROWSE BY STATE + PERSONALIZED RECOMMENDATIONS */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Section D: Latest Updates */}
          <div className="lg:col-span-5 bg-[#F4F2FC] border border-[#E5E2F5] rounded-3xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white text-[#F28C28] flex items-center justify-center shadow-2xs">
                    <Megaphone className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-extrabold text-[#22256F]">Latest Updates</h2>
                </div>
                <span className="text-xs font-bold text-[#16834B]">Recently updated</span>
              </div>

              <div className="space-y-3">
                {latestUpdates.map((upd) => (
                  <UpdateCard key={upd.id} update={upd} />
                ))}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#E5E2F5]">
              <Link
                to="/schemes?sort=newest"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#22256F] hover:text-[#F28C28] transition-colors"
              >
                View all recently updated schemes
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right Stacked Cards: Browse by State/UT + Personalized Recommendations */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Section I: Browse by State / Union Territory */}
            <div className="relative overflow-hidden bg-gradient-to-r from-[#FFF8EC] via-white to-[#F2FBF4] border border-[#E5E7EF] rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-start gap-4 z-10">
                <IndiaMapIcon className="w-16 h-16 shrink-0" />
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#22256F]">
                    Browse by State / Union Territory
                  </h2>
                  <p className="text-sm text-[#68718A] mt-1.5 max-w-md leading-relaxed">
                    Explore welfare schemes available across all 28 States and 8 Union Territories of
                    India.
                  </p>
                  <div className="mt-4">
                    <Link
                      to="/states"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-semibold hover:bg-[#171B54] whitespace-nowrap"
                    >
                      Explore States
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
              <div className="hidden md:block w-44 shrink-0 opacity-90">
                <IndiaGateBannerIllustration />
              </div>
            </div>

            {/* Section J: Get Personalised Scheme Recommendations */}
            <div className="bg-gradient-to-r from-[#FFFCF7] via-white to-[#EEF7ED]/70 border border-[#E5E7EF] rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-[#FEF6E8] text-[#F28C28] flex items-center justify-center shrink-0">
                  <Target className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#22256F]">
                    Get Personalised Scheme Recommendations
                  </h2>
                  <p className="text-sm text-[#68718A] mt-1.5 max-w-lg leading-relaxed">
                    Create an account, share your household details, and discover schemes that may be
                    relevant to your profile, occupation and needs.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    {user ? (
                      <Link
                        to={user.hasCompletedHouseholdProfile ? '/recommendations' : '/profile/setup'}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-semibold hover:bg-[#171B54] whitespace-nowrap"
                      >
                        {user.hasCompletedHouseholdProfile
                          ? 'View My Recommendations'
                          : 'Complete Household Profile'}
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    ) : (
                      <Link
                        to="/register"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-semibold hover:bg-[#171B54] whitespace-nowrap"
                      >
                        Login / Create Account
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    )}
                    <Link
                      to="/about#how-it-works"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#22256F] hover:bg-slate-50 whitespace-nowrap"
                    >
                      How It Works
                    </Link>
                  </div>
                </div>
              </div>
              <ClipboardChecklistIllustration className="w-24 h-24 shrink-0" />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION K: MISSION */}
      <section className="relative bg-white border-t border-[#E5E7EF] mt-6">
        <div className="h-1.5 w-full tricolour-bar opacity-80" aria-hidden="true" />
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14 text-center">
          <div className="inline-flex items-center gap-3 mb-3">
            <span className="h-0.5 w-8 bg-[#16834B] rounded-full" aria-hidden="true" />
            <span className="text-xs font-extrabold tracking-widest text-[#F28C28]">
              OUR MISSION
            </span>
            <span className="h-0.5 w-8 bg-[#F28C28] rounded-full" aria-hidden="true" />
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#22256F] tracking-tight [text-wrap:balance]">
            One Nation. One Platform. Your Scheme Partner.
          </h2>
          <p className="text-[15px] text-[#68718A] max-w-2xl mx-auto mt-3 leading-relaxed">
            JanSarthi brings government welfare programmes from across India to one place, making
            information simple, accessible, and useful for every household.
          </p>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left">
            {[
              {
                title: 'Unified',
                subtitle: 'Central + State schemes together',
                icon: Handshake,
                bg: 'bg-[#FEF6E8]',
                color: 'text-[#F28C28]',
              },
              {
                title: 'Multilingual',
                subtitle: 'Designed for 22+ Indian languages',
                icon: Languages,
                bg: 'bg-[#EDF3FE]',
                color: 'text-[#22256F]',
              },
              {
                title: 'Verified Sources',
                subtitle: 'Referenced from official portals',
                icon: ShieldCheck,
                bg: 'bg-[#EEF7ED]',
                color: 'text-[#16834B]',
              },
              {
                title: 'Free & Open',
                subtitle: 'No paywall. Independent citizen guide.',
                icon: Coins,
                bg: 'bg-[#FEF5E7]',
                color: 'text-[#EA580C]',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-[#FFFCF7] border border-[#E5E7EF] rounded-2xl p-5 flex items-center gap-4"
                >
                  <div
                    className={`w-12 h-12 rounded-xl ${item.bg} ${item.color} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[#22256F]">{item.title}</h3>
                    <p className="text-xs text-[#68718A] mt-0.5">{item.subtitle}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
