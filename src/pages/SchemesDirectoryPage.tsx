import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { Category, Scheme, SchemeType, StateInfo } from '../types';
import { janSarthiApi } from '../services/apiClient';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { SearchBar } from '../components/common/SearchBar';
import { SchemeCard } from '../components/common/SchemeCard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StateComponents';
import { useI18n } from '../i18n/useI18n';
import type { MessageKey } from '../i18n/messages';

interface SchemesDirectoryPageProps {
  mode: 'all' | 'central' | 'category';
}

const BENEFICIARY_OPTIONS: { value: string; key: MessageKey }[] = [
  { value: 'Farmers', key: 'benFarmers' },
  { value: 'Students', key: 'benStudents' },
  { value: 'Women', key: 'benWomen' },
  { value: 'Rural Households', key: 'benRural' },
  { value: 'Urban Households', key: 'benUrban' },
  { value: 'Low-Income', key: 'benLow' },
  { value: 'Persons with Disabilities', key: 'benDisabled' },
  { value: 'Self-Employed', key: 'benSelf' },
  { value: 'Senior Citizens', key: 'benSenior' },
];

export function SchemesDirectoryPage({ mode }: SchemesDirectoryPageProps) {
  const { category: routeCategorySlug } = useParams<{ category?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t, categoryLabel } = useI18n();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [schemeType, setSchemeType] = useState<'All' | SchemeType>(
    mode === 'central'
      ? 'Central'
      : ((searchParams.get('type') as 'All' | SchemeType) || 'All')
  );
  const [categorySlug, setCategorySlug] = useState(
    mode === 'category' ? routeCategorySlug ?? '' : searchParams.get('category') ?? ''
  );
  const [stateSlug, setStateSlug] = useState(searchParams.get('state') ?? '');
  const [beneficiary, setBeneficiary] = useState(searchParams.get('beneficiary') ?? '');
  const [sortBy, setSortBy] = useState<'relevance' | 'newest' | 'name-asc'>(
    (searchParams.get('sort') as 'relevance' | 'newest' | 'name-asc') || 'relevance'
  );
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState<Category[]>([]);
  const [states, setStates] = useState<StateInfo[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Sync mode or route category changes
  useEffect(() => {
    if (mode === 'central') {
      setSchemeType('Central');
      setStateSlug('');
    } else if (mode === 'category') {
      setCategorySlug(routeCategorySlug ?? '');
      setSchemeType('All');
    } else {
      setQuery(searchParams.get('q') ?? '');
      setCategorySlug(searchParams.get('category') ?? '');
      setStateSlug(searchParams.get('state') ?? '');
      const sortParam = searchParams.get('sort');
      if (sortParam === 'newest' || sortParam === 'name-asc' || sortParam === 'relevance') {
        setSortBy(sortParam);
      }
    }
    setPage(1);
  }, [mode, routeCategorySlug, searchParams]);

  useEffect(() => {
    Promise.all([janSarthiApi.getCategories(), janSarthiApi.getStates()])
      .then(([cats, sts]) => {
        setCategories(cats);
        setStates(sts);
      })
      .catch(() => {
        // handled via primary load error if needed
      });
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchSchemes() {
      setLoading(true);
      setError(null);
      try {
        const res = await janSarthiApi.searchSchemes({
          query,
          schemeType: mode === 'central' ? 'Central' : schemeType,
          categorySlug: mode === 'category' ? routeCategorySlug : categorySlug,
          stateSlug: mode === 'central' ? '' : stateSlug,
          beneficiary,
          sortBy,
          page,
          pageSize: 9,
        });
        if (!active) return;
        setSchemes(res.items);
        setTotalCount(res.totalCount);
        setTotalPages(res.totalPages);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to fetch government schemes.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchSchemes();
    return () => {
      active = false;
    };
  }, [mode, routeCategorySlug, query, schemeType, categorySlug, stateSlug, beneficiary, sortBy, page]);

  const activeCategory = categories.find(
    (c) => c.slug === (mode === 'category' ? routeCategorySlug : categorySlug)
  );

  function resetFilters() {
    setQuery('');
    if (mode !== 'central') setSchemeType('All');
    if (mode !== 'category') setCategorySlug('');
    setStateSlug('');
    setBeneficiary('');
    setSortBy('relevance');
    setPage(1);
    if (mode === 'all') setSearchParams({});
  }

  const pageTitle =
    mode === 'central'
      ? t('dirCentral')
      : mode === 'category'
      ? t('dirCategory', {
          name: activeCategory ? categoryLabel(activeCategory.slug, activeCategory.name) : t('category'),
        })
      : t('dirAll');

  const pageDescription =
    mode === 'central'
      ? t('dirCentralSub')
      : mode === 'category'
      ? t('dirCategorySub')
      : t('dirAllSub');

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs
        items={
          mode === 'category'
            ? [
                { label: t('navSchemes'), to: '/schemes' },
                { label: activeCategory ? categoryLabel(activeCategory.slug, activeCategory.name) : t('category') },
              ]
            : [{ label: pageTitle }]
        }
      />

      {/* Directory Header */}
      <div className="bg-white border border-[#E5E7EF] rounded-3xl p-6 sm:p-8 mb-6 shadow-2xs">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#22256F] tracking-tight">
            {pageTitle}
          </h1>
          <p className="text-sm sm:text-[15px] text-[#68718A] mt-2 leading-relaxed">
            {pageDescription}
          </p>
        </div>

        <div className="mt-6 flex flex-col md:flex-row gap-3">
          <div className="flex-1">
            <SearchBar
              value={query}
              onChange={(val) => {
                setQuery(val);
                setPage(1);
              }}
              onSubmit={(val) => {
                setQuery(val);
                setPage(1);
              }}
              placeholder={t('searchDirectory')}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="md:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#22256F]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {t('filters')}
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div
        className={`${
          showMobileFilters ? 'block' : 'hidden md:block'
        } bg-white border border-[#E5E7EF] rounded-2xl p-5 mb-6`}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#22256F]">
            <Filter className="w-4 h-4" aria-hidden="true" />
            <span>{t('filterSchemes')}</span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#68718A] hover:text-[#22256F]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            {t('resetFilters')}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Scheme Type */}
          {mode !== 'central' && (
            <div>
              <label htmlFor="filter-type" className="block text-xs font-semibold text-[#68718A] mb-1.5">
                {t('govLevel')}
              </label>
              <select
                id="filter-type"
                value={schemeType}
                onChange={(e) => {
                  const next = e.target.value as 'All' | SchemeType;
                  setSchemeType(next);
                  if (next === 'Central') setStateSlug('');
                  setPage(1);
                }}
                className="w-full px-3 py-2.5 text-sm border border-[#E5E7EF] rounded-xl bg-white text-[#252A42]"
              >
                <option value="All">{t('allLevels')}</option>
                <option value="Central">{t('centralSchemes')}</option>
                <option value="State">{t('stateSchemes')}</option>
              </select>
            </div>
          )}

          {/* Category */}
          <div>
            <label htmlFor="filter-category" className="block text-xs font-semibold text-[#68718A] mb-1.5">
              {t('category')}
            </label>
            <select
              id="filter-category"
              value={mode === 'category' ? routeCategorySlug ?? '' : categorySlug}
              onChange={(e) => {
                const next = e.target.value;
                if (mode === 'category') {
                  navigate(next ? `/categories/${next}` : '/schemes');
                } else {
                  setCategorySlug(next);
                  setPage(1);
                }
              }}
              className="w-full px-3 py-2.5 text-sm border border-[#E5E7EF] rounded-xl bg-white text-[#252A42]"
            >
              <option value="">{t('allCategories')}</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {categoryLabel(cat.slug, cat.name)}
                </option>
              ))}
            </select>
          </div>

          {/* State Filter */}
          {mode !== 'central' && (
            <div>
              <label htmlFor="filter-state" className="block text-xs font-semibold text-[#68718A] mb-1.5">
                {t('stateUt')}
              </label>
              <select
                id="filter-state"
                value={stateSlug}
                onChange={(e) => {
                  setStateSlug(e.target.value);
                  if (e.target.value) setSchemeType('State');
                  setPage(1);
                }}
                className="w-full px-3 py-2.5 text-sm border border-[#E5E7EF] rounded-xl bg-white text-[#252A42]"
              >
                <option value="">{t('allStatesUts')}</option>
                {states.map((st) => (
                  <option key={st.slug} value={st.slug}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Beneficiary */}
          <div>
            <label htmlFor="filter-beneficiary" className="block text-xs font-semibold text-[#68718A] mb-1.5">
              {t('beneficiary')}
            </label>
            <select
              id="filter-beneficiary"
              value={beneficiary}
              onChange={(e) => {
                setBeneficiary(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2.5 text-sm border border-[#E5E7EF] rounded-xl bg-white text-[#252A42]"
            >
              <option value="">{t('allBeneficiaries')}</option>
              {BENEFICIARY_OPTIONS.map((b) => (
                <option key={b.value} value={b.value}>
                  {t(b.key)}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div>
            <label htmlFor="filter-sort" className="block text-xs font-semibold text-[#68718A] mb-1.5">
              {t('sortBy')}
            </label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'relevance' | 'newest' | 'name-asc')}
              className="w-full px-3 py-2.5 text-sm border border-[#E5E7EF] rounded-xl bg-white text-[#252A42]"
            >
              <option value="relevance">{t('sortRelevance')}</option>
              <option value="newest">{t('sortNewest')}</option>
              <option value="name-asc">{t('sortName')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-[#68718A] tabular-nums">
          {t('showing', { shown: schemes.length, total: totalCount })}
        </p>
      </div>

      {/* Content Grid */}
      {loading ? (
        <LoadingSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={resetFilters} />
      ) : schemes.length === 0 ? (
        <EmptyState
          title={t('noSchemes')}
          description={t('noSchemesHint')}
          actionLabel="Clear All Filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {schemes.map((scheme) => (
              <SchemeCard key={scheme.id} scheme={scheme} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Schemes pagination"
              className="mt-8 flex items-center justify-center gap-2"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#22256F] disabled:opacity-40 hover:bg-slate-50"
              >
                Previous
              </button>
              <span className="px-3 text-sm font-semibold text-[#68718A] tabular-nums">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#22256F] disabled:opacity-40 hover:bg-slate-50"
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
