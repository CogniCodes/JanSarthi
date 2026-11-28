import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Category, Scheme, StateInfo } from '../types';
import { janSarthiApi } from '../services/apiClient';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { SearchBar } from '../components/common/SearchBar';
import { SchemeCard } from '../components/common/SchemeCard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StateComponents';

export function StateDetailPage() {
  const { state: stateSlug } = useParams<{ state: string }>();
  const [stateInfo, setStateInfo] = useState<StateInfo | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!stateSlug) return;
      setLoading(true);
      setError(null);
      try {
        const [st, cats, res] = await Promise.all([
          janSarthiApi.getStateBySlug(stateSlug),
          janSarthiApi.getCategories(),
          janSarthiApi.searchSchemes({
            stateSlug,
            query,
            categorySlug: selectedCategory,
            pageSize: 30,
          }),
        ]);
        if (!active) return;
        setStateInfo(st);
        setCategories(cats);
        setSchemes(res.items);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load state details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [stateSlug, query, selectedCategory]);

  if (!loading && !stateInfo) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          title="State or Union Territory not found"
          description="We could not find information for this jurisdiction."
          actionLabel="Browse All States & UTs"
          onAction={() => window.history.back()}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs
        items={[
          { label: 'States & UTs', to: '/states' },
          { label: stateInfo?.name ?? 'State Details' },
        ]}
      />

      {stateInfo && (
        <div className="bg-white border border-[#E5E7EF] rounded-3xl p-6 sm:p-8 mb-6 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-bold text-[#16834B]">
                {stateInfo.type} · {stateInfo.abbreviation} · Languages: {stateInfo.languages.join(', ')}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#22256F]">
                {stateInfo.name} Government Schemes
              </h1>
              <p className="text-sm sm:text-[15px] text-[#68718A] leading-relaxed">
                {stateInfo.introduction}
              </p>
            </div>
            <div className="bg-[#FFFCF7] border border-[#E5E7EF] rounded-2xl px-6 py-4 text-center shrink-0">
              <p className="text-3xl font-extrabold text-[#22256F] tabular-nums">
                {stateInfo.schemeCount}
              </p>
              <p className="text-xs font-semibold text-[#68718A] mt-0.5">State Schemes Indexed</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-8">
              <SearchBar
                value={query}
                onChange={setQuery}
                onSubmit={setQuery}
                placeholder={`Search schemes in ${stateInfo.name}...`}
              />
            </div>
            <div className="md:col-span-4">
              <select
                aria-label="Filter state schemes by category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EF] rounded-xl bg-white text-[#252A42]"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSkeleton count={3} />
      ) : error ? (
        <ErrorState message={error} />
      ) : schemes.length === 0 ? (
        <div className="bg-white border border-[#E5E7EF] rounded-2xl p-8 text-center space-y-4">
          <h2 className="text-lg font-bold text-[#252A42]">
            No state-specific preview records matched in {stateInfo?.name}
          </h2>
          <p className="text-sm text-[#68718A] max-w-xl mx-auto">
            Residents of {stateInfo?.name} are also eligible to apply for Central Government welfare
            schemes across India. Full state-level scheme directories are synced through the backend
            data service.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {(query || selectedCategory) && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedCategory('');
                }}
                className="px-4 py-2.5 rounded-xl border border-[#E5E7EF] text-sm font-semibold text-[#22256F]"
              >
                Clear Filters
              </button>
            )}
            <Link
              to="/central"
              className="px-5 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-semibold hover:bg-[#171B54]"
            >
              Explore Central Schemes
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {schemes.map((scheme) => (
            <SchemeCard key={scheme.id} scheme={scheme} />
          ))}
        </div>
      )}
    </div>
  );
}
