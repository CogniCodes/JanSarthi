import type {
  Category,
  DataSourceInfo,
  HouseholdProfile,
  PlatformStats,
  Recommendation,
  Scheme,
  SchemeFilterParams,
  SchemeUpdate,
  StateInfo,
  SupportedLanguage,
  User,
} from '../types';
import type { FilteredSchemesResult } from '../utils/schemeFilters';
import { devDataProvider } from '../mock/devDataProvider';
import { findSchemeByIdentity } from '../utils/schemeIdentity';
import { filterAndSortSchemes } from '../utils/schemeFilters';

/**
 * Backend integration contract for JanSarthi.
 * When VITE_API_BASE_URL is configured, requests are routed to the live backend API.
 * In strictly-frontend development preview mode, requests cleanly delegate to the isolated devDataProvider.
 */
const API_BASE_URL = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL?.trim();

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('Backend API URL is not configured.');
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    credentials: 'include',
    ...init,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { message?: string };
      if (body?.message) message = body.message;
    } catch {
      // keep default error message
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export interface JanSarthiApiService {
  // Reference data
  getPlatformStats(): Promise<PlatformStats>;
  getDataSources(): Promise<DataSourceInfo[]>;
  getSupportedLanguages(): Promise<SupportedLanguage[]>;
  getCategories(): Promise<Category[]>;
  getStates(): Promise<StateInfo[]>;
  getStateBySlug(slug: string): Promise<StateInfo | null>;
  getLatestUpdates(): Promise<SchemeUpdate[]>;

  // Schemes
  getFeaturedSchemes(): Promise<Scheme[]>;
  getAllSchemesList(): Promise<Scheme[]>;
  searchSchemes(params: SchemeFilterParams): Promise<FilteredSchemesResult>;
  getSchemeById(idOrSlug: string): Promise<Scheme | null>;

  // Auth (Email & Password only)
  getCurrentSession(): Promise<User | null>;
  registerUser(payload: { fullName: string; email: string; password: string }): Promise<User>;
  loginUser(payload: { email: string; password: string; rememberMe?: boolean }): Promise<User>;
  logoutUser(): Promise<void>;
  requestPasswordReset(email: string): Promise<{ message: string }>;

  // Household profile
  getHouseholdProfile(userId: string): Promise<HouseholdProfile | null>;
  saveHouseholdDraft(userId: string, profile: HouseholdProfile): Promise<HouseholdProfile>;
  submitHouseholdProfile(userId: string, profile: HouseholdProfile): Promise<HouseholdProfile>;
  deleteProfileAndHouseholdData(userId: string): Promise<void>;

  // Personalized recommendations
  getRecommendations(userId: string): Promise<Recommendation[]>;
}

const productionApiClient: JanSarthiApiService = {
  getPlatformStats: () => requestJson<PlatformStats>('/stats'),
  getDataSources: () => requestJson<DataSourceInfo[]>('/data-sources'),
  getSupportedLanguages: () => requestJson<SupportedLanguage[]>('/languages'),
  getCategories: () => requestJson<Category[]>('/categories'),
  getStates: () => requestJson<StateInfo[]>('/states'),
  getStateBySlug: (slug) => requestJson<StateInfo | null>(`/states/${encodeURIComponent(slug)}`),
  getLatestUpdates: () => requestJson<SchemeUpdate[]>('/updates'),
  getFeaturedSchemes: () => requestJson<Scheme[]>('/schemes?featured=true'),
  getAllSchemesList: () => requestJson<Scheme[]>('/schemes/summary'),
  searchSchemes: (params) => {
    const sp = new URLSearchParams();
    if (params.query) sp.set('q', params.query);
    if (params.schemeType && params.schemeType !== 'All') sp.set('type', params.schemeType);
    if (params.categorySlug) sp.set('category', params.categorySlug);
    if (params.stateSlug) sp.set('state', params.stateSlug);
    if (params.beneficiary) sp.set('beneficiary', params.beneficiary);
    if (params.sortBy) sp.set('sort', params.sortBy);
    if (params.page) sp.set('page', String(params.page));
    if (params.pageSize) sp.set('pageSize', String(params.pageSize));
    return requestJson<FilteredSchemesResult>(`/schemes?${sp.toString()}`);
  },
  getSchemeById: (idOrSlug) => requestJson<Scheme | null>(`/schemes/${encodeURIComponent(idOrSlug)}`),
  getCurrentSession: () => requestJson<User | null>('/auth/me'),
  registerUser: (payload) =>
    requestJson<User>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  loginUser: (payload) =>
    requestJson<User>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logoutUser: () => requestJson<void>('/auth/logout', { method: 'POST' }),
  requestPasswordReset: (email) =>
    requestJson<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  getHouseholdProfile: (userId) =>
    requestJson<HouseholdProfile | null>(`/household/${encodeURIComponent(userId)}`),
  saveHouseholdDraft: (userId, profile) =>
    requestJson<HouseholdProfile>(`/household/${encodeURIComponent(userId)}/draft`, {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),
  submitHouseholdProfile: (userId, profile) =>
    requestJson<HouseholdProfile>(`/household/${encodeURIComponent(userId)}`, {
      method: 'POST',
      body: JSON.stringify(profile),
    }),
  deleteProfileAndHouseholdData: (userId) =>
    requestJson<void>(`/users/${encodeURIComponent(userId)}`, { method: 'DELETE' }),
  getRecommendations: (userId) =>
    requestJson<Recommendation[]>(`/recommendations/${encodeURIComponent(userId)}`),
};

let hostedCatalogue: Promise<Scheme[] | null> | null = null;

const HOSTED_SCHEME_URLS = [
  '/api/public/schemes',
  'https://jansarthi.vercel.app/api/public/schemes',
];

async function fetchHostedSchemes(): Promise<Scheme[] | null> {
  for (const url of HOSTED_SCHEME_URLS) {
    try {
      const response = await fetch(url);
      if (!response.ok) continue;
      const body = (await response.json()) as { schemes?: Scheme[] };
      if (body.schemes && body.schemes.length > 0) return body.schemes;
    } catch {
      // Try the next Turso-backed catalogue URL.
    }
  }
  return null;
}

function hostedSchemes(): Promise<Scheme[] | null> {
  if (!hostedCatalogue) {
    const request = fetchHostedSchemes();
    hostedCatalogue = request;
    // A failed or empty response must not stick the page on mock data.
    // The next call retries. A successful list stays cached until reload.
    void request.then((schemes) => {
      if (!schemes && hostedCatalogue === request) hostedCatalogue = null;
    });
  }
  return hostedCatalogue;
}

const LIVE_ONLY_CATEGORY_STYLE = {
  iconKey: 'social-security' as const,
  tintClass: 'bg-[#F4F6FB] border-[#E2E6F0] hover:border-[#22256F]/30',
  iconBgClass: 'bg-white',
  iconColorClass: 'text-[#22256F]',
};

function categoriesForSchemes(baseCategories: Category[], schemes: Scheme[]): Category[] {
  const counts = new Map<string, { name: string; count: number }>();
  for (const scheme of schemes) {
    if (!scheme.categorySlug) continue;
    const current = counts.get(scheme.categorySlug);
    if (current) current.count += 1;
    else counts.set(scheme.categorySlug, { name: scheme.categoryName || scheme.categorySlug, count: 1 });
  }

  const known = new Set(baseCategories.map((category) => category.slug));
  const withCounts = baseCategories.map((category) => ({
    ...category,
    schemeCount: counts.get(category.slug)?.count ?? 0,
  }));
  const extras = [...counts.entries()]
    .filter(([slug, info]) => !known.has(slug) && info.count > 0)
    .map(([slug, info]) => ({
      slug,
      name: info.name,
      description: `${info.name} schemes from the live catalogue.`,
      schemeCount: info.count,
      ...LIVE_ONLY_CATEGORY_STYLE,
    }));

  return [...withCounts, ...extras].filter((category) => category.schemeCount > 0);
}

function withHostedCatalogue(base: JanSarthiApiService): JanSarthiApiService {
  return {
    ...base,
    async getPlatformStats() {
      const schemes = await hostedSchemes();
      const stats = await base.getPlatformStats();
      if (!schemes) return stats;
      return {
        ...stats,
        totalSchemesCount: schemes.length,
        totalSchemesLabel: schemes.length.toLocaleString('en-IN'),
      };
    },
    async getCategories() {
      const schemes = await hostedSchemes();
      const categories = await base.getCategories();
      if (!schemes) return categories.filter((category) => category.schemeCount > 0);
      // Counts come from the live catalogue. Zero hides a category, and a
      // later fetch with schemeCount > 0 shows it again. Categories that
      // exist only in Turso are added from those records.
      return categoriesForSchemes(categories, schemes);
    },
    async getFeaturedSchemes() {
      const schemes = await hostedSchemes();
      if (!schemes) return base.getFeaturedSchemes();
      const featured = schemes.filter((scheme) => scheme.featured);
      return featured.length > 0 ? featured : schemes.slice(0, 6);
    },
    async getAllSchemesList() {
      const schemes = await hostedSchemes();
      return schemes ?? base.getAllSchemesList();
    },
    async searchSchemes(params) {
      const schemes = await hostedSchemes();
      if (!schemes) return base.searchSchemes(params);
      return filterAndSortSchemes(schemes, params);
    },
    async getSchemeById(idOrSlug) {
      const schemes = await hostedSchemes();
      if (!schemes) return base.getSchemeById(idOrSlug);
      // Suggestion cards link mock slugs (pm-kisan-samman-nidhi) and sometimes
      // a scheme code or numeric id. The Turso catalogue uses the code and its
      // slug (PMKISAN / pmkisan). Match any of those, and return null only when
      // none of the catalogue rows fit.
      return findSchemeByIdentity(schemes, idOrSlug);
    },
    async getLatestUpdates() {
      const schemes = await hostedSchemes();
      if (!schemes) return base.getLatestUpdates();
      return schemes.slice(0, 3).map((scheme) => ({
        id: scheme.id,
        schemeId: scheme.id,
        schemeName: scheme.name,
        stateName: scheme.stateName,
        updatedDate: scheme.lastUpdated || 'Recently updated',
        iconType: 'shield' as const,
        summary: scheme.shortDescription,
      }));
    },
  };
}

export const janSarthiApi: JanSarthiApiService = API_BASE_URL
  ? productionApiClient
  : withHostedCatalogue(devDataProvider);
