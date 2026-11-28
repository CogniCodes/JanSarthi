import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import type { StateInfo } from '../types';
import { janSarthiApi } from '../services/apiClient';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { StateCard } from '../components/common/StateCard';
import { IndiaMapIcon } from '../components/illustrations/CivicIllustrations';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StateComponents';

export function StatesPage() {
  const [states, setStates] = useState<StateInfo[]>([]);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | 'State' | 'Union Territory'>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadStates() {
    setLoading(true);
    setError(null);
    try {
      const list = await janSarthiApi.getStates();
      setStates(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load States and Union Territories.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStates();
  }, []);

  const filtered = states.filter((s) => {
    if (typeFilter !== 'All' && s.type !== typeFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.abbreviation.toLowerCase().includes(q) ||
        s.languages.some((l) => l.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const statesCount = states.filter((s) => s.type === 'State').length;
  const utsCount = states.filter((s) => s.type === 'Union Territory').length;

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: 'States & Union Territories' }]} />

      <div className="bg-white border border-[#E5E7EF] rounded-3xl p-6 sm:p-8 mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <IndiaMapIcon className="w-16 h-16 shrink-0" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#22256F] tracking-tight">
              States & Union Territories
            </h1>
            <p className="text-sm sm:text-[15px] text-[#68718A] mt-1.5 max-w-xl">
              Browse welfare schemes across all {statesCount} States and {utsCount} Union Territories
              of India, including state-specific health, education, and livelihood programmes.
            </p>
          </div>
        </div>

        <div className="w-full md:w-80">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#68718A] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search state, UT, or language..."
              aria-label="Search States and Union Territories"
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-[#E5E7EF] rounded-xl bg-[#FFFCF7] focus:bg-white focus:border-[#22256F] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#E5E7EF] rounded-xl">
          {(['All', 'State', 'Union Territory'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                typeFilter === tab
                  ? 'bg-[#22256F] text-white'
                  : 'text-[#68718A] hover:text-[#22256F]'
              }`}
            >
              {tab === 'All'
                ? `All (${states.length})`
                : tab === 'State'
                ? `States (${statesCount})`
                : `Union Territories (${utsCount})`}
            </button>
          ))}
        </div>
        <p className="text-sm text-[#68718A] tabular-nums">
          Showing <span className="font-bold text-[#252A42]">{filtered.length}</span> jurisdictions
        </p>
      </div>

      {loading ? (
        <LoadingSkeleton count={9} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadStates} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No State or Union Territory matched"
          description="Try another name, two-letter code, or language."
          actionLabel="Show All 36 States & UTs"
          onAction={() => {
            setQuery('');
            setTypeFilter('All');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((st) => (
            <StateCard key={st.slug} state={st} />
          ))}
        </div>
      )}
    </div>
  );
}
