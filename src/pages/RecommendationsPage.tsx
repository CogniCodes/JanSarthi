import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Edit3, Info, Sparkles } from 'lucide-react';
import type { Recommendation } from '../types';
import { useApp } from '../context/AppContext';
import { janSarthiApi } from '../services/apiClient';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { RecommendationCard } from '../components/common/RecommendationCard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StateComponents';

export function RecommendationsPage() {
  const { user, authLoading, householdProfile } = useApp();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadRecommendations() {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await janSarthiApi.getRecommendations(user.id);
      setRecommendations(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to fetch personalized scheme recommendations.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!authLoading) {
      loadRecommendations();
    }
  }, [user, authLoading, householdProfile?.submittedAt]);

  if (authLoading) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
        <LoadingSkeleton count={3} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-lg mx-auto bg-white border border-[#E5E7EF] rounded-3xl p-8 text-center space-y-4 shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-[#FEF6E8] text-[#F28C28] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#22256F]">
            Personalised Scheme Recommendations
          </h1>
          <p className="text-sm text-[#68718A] leading-relaxed">
            Log in or create an account and share your household profile to explore Central and
            State welfare schemes relevant to your family.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/register"
              className="px-5 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-bold hover:bg-[#171B54]"
            >
              Create Account
            </Link>
            <Link
              to="/login"
              state={{ from: '/recommendations' }}
              className="px-5 py-2.5 rounded-xl border border-[#E5E7EF] text-[#22256F] text-sm font-bold hover:bg-slate-50"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!householdProfile?.submittedAt) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-xl mx-auto bg-white border border-[#E5E7EF] rounded-3xl p-8 text-center space-y-4 shadow-2xs">
          <h1 className="text-2xl font-extrabold text-[#22256F]">
            Complete your household profile first
          </h1>
          <p className="text-sm text-[#68718A] leading-relaxed">
            Share your 9-step household information so our recommendation engine can identify
            welfare schemes tailored to your family members, occupation, housing, and state.
          </p>
          <Link
            to="/profile/setup"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#22256F] text-white text-sm font-bold hover:bg-[#171B54]"
          >
            Go to Household Setup
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  // Group recommendations dynamically based on backend-provided groupKey/groupTitle
  const groupedMap = new Map<string, { title: string; items: Recommendation[] }>();
  recommendations.forEach((rec) => {
    const existing = groupedMap.get(rec.groupKey);
    if (existing) {
      existing.items.push(rec);
    } else {
      groupedMap.set(rec.groupKey, { title: rec.groupTitle, items: [rec] });
    }
  });
  const groups = Array.from(groupedMap.entries());

  const visibleGroups =
    selectedGroup === 'all' ? groups : groups.filter(([key]) => key === selectedGroup);

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'Recommended Schemes' }]} />

      {/* Header Banner */}
      <section className="bg-white border border-[#E5E7EF] rounded-3xl p-6 sm:p-8 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <p className="text-xs font-extrabold text-[#16834B] mb-1">
              Personalised Dashboard · {user.fullName}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#22256F] tracking-tight">
              Schemes Potentially Relevant to Your Household
            </h1>
            <p className="text-sm text-[#68718A] mt-1.5 max-w-2xl leading-relaxed">
              Based on your submitted household profile ({householdProfile.members.length} family
              member{householdProfile.members.length === 1 ? '' : 's'}), here are Central and State
              schemes you may wish to review and verify.
            </p>
          </div>
          <Link
            to="/profile/setup"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EF] bg-[#FFFCF7] text-sm font-bold text-[#22256F] hover:bg-slate-50 whitespace-nowrap self-start md:self-auto"
          >
            <Edit3 className="w-4 h-4" aria-hidden="true" />
            Update Household Info
          </Link>
        </div>

        {/* Clear Notice Distinguishing Potential Relevance vs Official Eligibility */}
        <div className="mt-5 p-4 rounded-2xl bg-[#FEF6E8] border border-[#FBE3C2] flex items-start gap-3">
          <Info className="w-5 h-5 text-[#C26A12] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs sm:text-sm text-[#252A42] leading-relaxed">
            <strong>Potentially relevant — not officially verified eligibility:</strong> Recommendations
            are generated for citizen discovery based on the information you provided. Official
            eligibility, document checks, and final approval are always conducted by the respective
            Central or State Government portal.
          </p>
        </div>
      </section>

      {/* Group Filter Tabs */}
      {!loading && groups.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedGroup('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
              selectedGroup === 'all'
                ? 'bg-[#22256F] border-[#22256F] text-white'
                : 'bg-white border-[#E5E7EF] text-[#252A42] hover:bg-slate-50'
            }`}
          >
            All Suggestions ({recommendations.length})
          </button>
          {groups.map(([key, grp]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedGroup(key)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                selectedGroup === key
                  ? 'bg-[#22256F] border-[#22256F] text-white'
                  : 'bg-white border-[#E5E7EF] text-[#252A42] hover:bg-slate-50'
              }`}
            >
              {grp.title} ({grp.items.length})
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadRecommendations} />
      ) : recommendations.length === 0 ? (
        <EmptyState
          title="No recommendations available yet"
          description="Try adding more details to your household profile or explore the full scheme directory."
          actionLabel="Browse All Schemes"
          onAction={() => (window.location.href = '/schemes')}
        />
      ) : (
        <div className="space-y-8">
          {visibleGroups.map(([key, group]) => (
            <section key={key} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-[#22256F]">{group.title}</h2>
                <span className="text-xs font-bold text-[#68718A] tabular-nums">
                  {group.items.length} scheme{group.items.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {group.items.map((rec) => (
                  <RecommendationCard key={rec.id} recommendation={rec} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
