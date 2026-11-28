import type { Scheme, SchemeFilterParams } from '../types';

export interface FilteredSchemesResult {
  items: Scheme[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function filterAndSortSchemes(
  allSchemes: Scheme[],
  params: SchemeFilterParams
): FilteredSchemesResult {
  const query = (params.query ?? '').trim().toLowerCase();
  const schemeType = params.schemeType ?? 'All';
  const categorySlug = params.categorySlug ?? '';
  const stateSlug = params.stateSlug ?? '';
  const beneficiary = (params.beneficiary ?? '').trim().toLowerCase();
  const sortBy = params.sortBy ?? 'relevance';
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, params.pageSize ?? 9);

  let results = allSchemes.filter((scheme) => {
    if (schemeType !== 'All' && scheme.schemeType !== schemeType) {
      return false;
    }
    if (categorySlug && scheme.categorySlug !== categorySlug) {
      return false;
    }
    if (stateSlug) {
      // Include Central schemes or matching State schemes? For state filter, match exact stateSlug
      if (scheme.stateSlug !== stateSlug) return false;
    }
    if (beneficiary) {
      const matchesGroup = scheme.beneficiaryGroups.some((g) =>
        g.toLowerCase().includes(beneficiary)
      );
      if (!matchesGroup) return false;
    }
    if (query) {
      const haystack = [
        scheme.name,
        scheme.ministry,
        scheme.categoryName,
        scheme.stateName ?? '',
        scheme.shortDescription,
        scheme.benefitSummary ?? '',
        ...scheme.beneficiaryGroups,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  if (sortBy === 'newest') {
    results = [...results].sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));
  } else if (sortBy === 'name-asc') {
    results = [...results].sort((a, b) => a.name.localeCompare(b.name));
  } else {
    results = [...results].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }

  const totalCount = results.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: results.slice(start, start + pageSize),
    totalCount,
    page: safePage,
    pageSize,
    totalPages,
  };
}
