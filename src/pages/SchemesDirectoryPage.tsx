import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { Category, Scheme, SchemeType, StateInfo } from '../types';
import { janSarthiApi } from '../services/apiClient';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { SearchBar } from '../components/common/SearchBar';
import { SchemeCard } from '../components/common/SchemeCard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StateComponents';

interface SchemesDirectoryPageProps {
  mode: 'all' | 'central' | 'category';
}

const BENEFICIARY_OPTIONS = [
  'Farmers',
  'Students',
  'Women',
  'Rural Households',
  'Urban Households',
  'Low-Income',
  'Persons with Disabilities',
  'Self-Employed',
  'Senior Citizens',
];

export function SchemesDirectoryPage({ mode }: SchemesDirectoryPageProps) {
  const { category: routeCategorySlug } = useParams<{ category?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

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
      ? 'Central Government Schemes'
      : mode === 'category'
      ? `${activeCategory?.name ?? 'Category'} Schemes`
      : 'All Government Schemes';

  const pageDescription =
    mode === 'central'
      ? 'Explore welfare schemes funded and administered by Central Government ministries across India.'
      : mode === 'category'
      ? activeCategory?.description ?? 'Explore government schemes in this welfare category.'
      : 'Search, filter, and compare Central and State government welfare programmes in one directory.';

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs
        items={
          mode === 'category'
            ? [
                { label: 'All Schemes', to: '/schemes' },
                { label: activeCategory?.name ?? 'Category' },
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
              placeholder="Search by scheme name, ministry, or keyword..."
            />
          </div>
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="md:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#22256F]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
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
            <span>Filter Schemes</span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#68718A] hover:text-[#22256F]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Scheme Type */}
          {mode !== 'central' && (
            <div>
              <label htmlFor="filter-type" className="block text-xs font-semibold text-[#68718A] mb-1.5">
                Government Level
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
                <option value="All">All (Central & State)</option>
                <option value="Central">Central Schemes</option>
                <option value="State">State / UT Schemes</option>
              </select>
            </div>
          )}

          {/* Category */}
          <div>
            <label htmlFor="filter-category" className="block text-xs font-semibold text-[#68718A] mb-1.5">
              Category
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
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* State Filter */}
          {mode !== 'central' && (
            <div>
              <label htmlFor="filter-state" className="block text-xs font-semibold text-[#68718A] mb-1.5">
                State / UT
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
                <option value="">All States & UTs</option>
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
              Beneficiary Group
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
              <option value="">All Beneficiaries</option>
              {BENEFICIARY_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div>
            <label htmlFor="filter-sort" className="block text-xs font-semibold text-[#68718A] mb-1.5">
              Sort By
            </label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'relevance' | 'newest' | 'name-asc')}
              className="w-full px-3 py-2.5 text-sm border border-[#E5E7EF] rounded-xl bg-white text-[#252A42]"
            >
              <option value="relevance">Featured & Relevance</option>
              <option value="newest">Recently Updated</option>
              <option value="name-asc">Name (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-[#68718A] tabular-nums">
          Showing <span className="font-bold text-[#252A42]">{schemes.length}</span> of{' '}
          <span className="font-bold text-[#252A42]">{totalCount}</span> matching schemes
        </p>
      </div>

      {/* Content Grid */}
      {loading ? (
        <LoadingSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={resetFilters} />
      ) : schemes.length === 0 ? (
        <EmptyState
          title="No matching schemes found"
          description="Try broadening your search keywords or clearing one or more filters to explore available government schemes."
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
