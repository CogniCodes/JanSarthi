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
import {
  calculateTotalAnnualHouseholdIncome,
  createInitialHouseholdProfile,
  hasAnyDisabledMember,
  isPregnancyStatusRelevant,
} from '../utils/householdCalculations';
import { filterAndSortSchemes, type FilteredSchemesResult } from '../utils/schemeFilters';
import {
  MOCK_CATEGORIES,
  MOCK_DATA_SOURCES,
  MOCK_LANGUAGES,
  MOCK_LATEST_UPDATES,
  MOCK_PLATFORM_STATS,
  MOCK_SCHEMES,
} from './schemesData';
import { MOCK_STATES_AND_UTS } from './statesData';

const STORAGE_USER_KEY = 'jansarthi_dev_user';
const STORAGE_PROFILE_KEY = 'jansarthi_dev_household_profile';
const STORAGE_USERS_DB_KEY = 'jansarthi_dev_registered_users';

interface StoredAccount {
  user: User;
  passwordHash: string; // Dev preview only; real auth handled by backend
}

function delay(ms = 140): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getStoredAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_DB_KEY);
    if (!raw) {
      const demoUser: StoredAccount = {
        user: {
          id: 'user-demo-rohit',
          fullName: 'Rohit Kumar',
          email: 'rohit.kumar@example.in',
          createdAt: '2026-07-01T10:00:00Z',
          hasCompletedHouseholdProfile: false,
        },
        passwordHash: 'JanSarthi@2026',
      };
      localStorage.setItem(STORAGE_USERS_DB_KEY, JSON.stringify([demoUser]));
      return [demoUser];
    }
    return JSON.parse(raw) as StoredAccount[];
  } catch {
    return [];
  }
}

function saveStoredAccounts(accounts: StoredAccount[]) {
  try {
    localStorage.setItem(STORAGE_USERS_DB_KEY, JSON.stringify(accounts));
  } catch {
    // ignore storage quota errors in restricted preview
  }
}

export const devDataProvider = {
  // ---- Reference & Directory ----
  async getPlatformStats(): Promise<PlatformStats> {
    await delay(60);
    return MOCK_PLATFORM_STATS;
  },

  async getDataSources(): Promise<DataSourceInfo[]> {
    await delay(60);
    return MOCK_DATA_SOURCES;
  },

  async getSupportedLanguages(): Promise<SupportedLanguage[]> {
    await delay(40);
    return MOCK_LANGUAGES;
  },

  async getCategories(): Promise<Category[]> {
    await delay(80);
    return MOCK_CATEGORIES;
  },

  async getStates(): Promise<StateInfo[]> {
    await delay(80);
    return MOCK_STATES_AND_UTS;
  },

  async getStateBySlug(slug: string): Promise<StateInfo | null> {
    await delay(70);
    return MOCK_STATES_AND_UTS.find((s) => s.slug === slug) ?? null;
  },

  async getLatestUpdates(): Promise<SchemeUpdate[]> {
    await delay(80);
    return MOCK_LATEST_UPDATES;
  },

  async getFeaturedSchemes(): Promise<Scheme[]> {
    await delay(90);
    return MOCK_SCHEMES.filter((s) => s.featured);
  },

  async getAllSchemesList(): Promise<Scheme[]> {
    await delay(70);
    return MOCK_SCHEMES;
  },

  async searchSchemes(params: SchemeFilterParams): Promise<FilteredSchemesResult> {
    await delay(90);
    return filterAndSortSchemes(MOCK_SCHEMES, params);
  },

  async getSchemeById(idOrSlug: string): Promise<Scheme | null> {
    await delay(80);
    return MOCK_SCHEMES.find((s) => s.id === idOrSlug || s.slug === idOrSlug) ?? null;
  },

  // ---- Authentication (Dev Preview Adapter — Email & Password Only) ----
  async getCurrentSession(): Promise<User | null> {
    try {
      const raw = localStorage.getItem(STORAGE_USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  },

  async registerUser(payload: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<User> {
    await delay(220);
    const accounts = getStoredAccounts();
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (accounts.some((a) => a.user.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with this email address already exists. Please sign in.');
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      fullName: payload.fullName.trim(),
      email: normalizedEmail,
      createdAt: new Date().toISOString(),
      hasCompletedHouseholdProfile: false,
    };

    accounts.push({ user: newUser, passwordHash: payload.password });
    saveStoredAccounts(accounts);
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(newUser));
    return newUser;
  },

  async loginUser(payload: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }): Promise<User> {
    await delay(200);
    const accounts = getStoredAccounts();
    const normalizedEmail = payload.email.trim().toLowerCase();
    const match = accounts.find((a) => a.user.email.toLowerCase() === normalizedEmail);

    if (!match || match.passwordHash !== payload.password) {
      throw new Error('Invalid email address or password. Please check your credentials and try again.');
    }

    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(match.user));
    return match.user;
  },

  async logoutUser(): Promise<void> {
    await delay(80);
    localStorage.removeItem(STORAGE_USER_KEY);
  },

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    await delay(200);
    return {
      message: `If an account is registered with ${email.trim()}, a password reset link has been sent to that email address.`,
    };
  },

  // ---- Household Profile ----
  async getHouseholdProfile(userId: string): Promise<HouseholdProfile | null> {
    await delay(100);
    try {
      const raw = localStorage.getItem(`${STORAGE_PROFILE_KEY}_${userId}`);
      if (!raw) return null;
      return JSON.parse(raw) as HouseholdProfile;
    } catch {
      return null;
    }
  },

  async saveHouseholdDraft(userId: string, profile: HouseholdProfile): Promise<HouseholdProfile> {
    await delay(140);
    const updated: HouseholdProfile = {
      ...profile,
      userId,
      lastSavedAt: new Date().toISOString(),
    };
    localStorage.setItem(`${STORAGE_PROFILE_KEY}_${userId}`, JSON.stringify(updated));
    return updated;
  },

  async submitHouseholdProfile(userId: string, profile: HouseholdProfile): Promise<HouseholdProfile> {
    await delay(260);
    const submitted: HouseholdProfile = {
      ...profile,
      userId,
      lastSavedAt: new Date().toISOString(),
      submittedAt: new Date().toISOString(),
    };
    localStorage.setItem(`${STORAGE_PROFILE_KEY}_${userId}`, JSON.stringify(submitted));

    // Update user profile completion flag
    const accounts = getStoredAccounts();
    const updatedAccounts = accounts.map((acc) =>
      acc.user.id === userId
        ? { ...acc, user: { ...acc.user, hasCompletedHouseholdProfile: true } }
        : acc
    );
    saveStoredAccounts(updatedAccounts);
    const currentUser = await this.getCurrentSession();
    if (currentUser && currentUser.id === userId) {
      const nextUser: User = { ...currentUser, hasCompletedHouseholdProfile: true };
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(nextUser));
    }

    return submitted;
  },

  async deleteProfileAndHouseholdData(userId: string): Promise<void> {
    await delay(200);
    localStorage.removeItem(`${STORAGE_PROFILE_KEY}_${userId}`);
    const accounts = getStoredAccounts().filter((a) => a.user.id !== userId);
    saveStoredAccounts(accounts);
    localStorage.removeItem(STORAGE_USER_KEY);
  },

  // ---- Recommendations (Dev Preview Mock Feed — Real model will supply this via API) ----
  async getRecommendations(userId: string): Promise<Recommendation[]> {
    await delay(220);
    const profile =
      (await this.getHouseholdProfile(userId)) ?? createInitialHouseholdProfile(userId);
    const recommendations: Recommendation[] = [];
    const addedSchemeIds = new Set<string>();
    const verificationNotice =
      'Potentially relevant based on your submitted household details. Official eligibility is verified by the respective government authority during application.';

    const pushRec = (
      schemeId: string,
      groupKey: Recommendation['groupKey'],
      groupTitle: string,
      reasonSummary: string,
      relevantMemberName?: string,
      eligibilityNote?: string
    ) => {
      if (addedSchemeIds.has(schemeId)) return;
      const scheme = MOCK_SCHEMES.find((s) => s.id === schemeId);
      if (!scheme) return;
      addedSchemeIds.add(schemeId);
      recommendations.push({
        id: `rec-${scheme.id}`,
        scheme,
        groupKey,
        groupTitle,
        relevantMemberName,
        reasonSummary,
        eligibilityNote,
        verificationNotice,
      });
    };

    const totalIncome = calculateTotalAnnualHouseholdIncome(profile.occupations);
    const farmerMember = profile.members.find((_, idx) => profile.occupations[idx]?.occupation === 'Farmer');
    const ownsAgriLand =
      profile.assets.ownsAgriculturalLand === 'Yes' ||
      profile.assets.selectedAssets.includes('agriculturalLand');

    if (farmerMember || ownsAgriLand) {
      pushRec(
        'pm-kisan-samman-nidhi',
        'agriculture',
        'Agriculture-related schemes',
        'Suggested because your household reported farming occupation or agricultural landholding.',
        farmerMember?.nameOrRelationship,
        'Applies to landholding farmer families subject to state land record verification.'
      );
      pushRec(
        'pm-fasal-bima-yojana',
        'agriculture',
        'Agriculture-related schemes',
        'Provides subsidised crop loss protection for agricultural households.',
        farmerMember?.nameOrRelationship,
        'Open to farmers cultivating notified crops in notified districts.'
      );
    }

    const studentMember = profile.members.find(
      (m, idx) => m.isStudent === 'Yes' || profile.occupations[idx]?.occupation === 'Student'
    );
    if (studentMember) {
      pushRec(
        'national-scholarship-portal-post-matric',
        'education',
        'Education and scholarship schemes',
        'Suggested because a household member is currently enrolled as a student.',
        studentMember.nameOrRelationship,
        'Scholarship eligibility depends on course level, category, and household income ceilings.'
      );
    }

    const pregnantMember = profile.members.find(
      (m) => isPregnancyStatusRelevant(m) && m.pregnancyStatus === 'Yes'
    );
    if (pregnantMember) {
      pushRec(
        'pm-matru-vandana-yojana',
        'healthcare',
        'Healthcare and maternal welfare schemes',
        'Suggested for maternal nutrition and maternity financial assistance.',
        pregnantMember.nameOrRelationship,
        'Available for eligible pregnant and lactating mothers.'
      );
    }

    pushRec(
      'ayushman-bharat-pm-jay',
      'healthcare',
      'Healthcare and maternal welfare schemes',
      totalIncome > 0 && totalIncome <= 300000
        ? 'Suggested to help protect your household against major secondary and tertiary hospitalisation expenses.'
        : 'Suggested as a key national healthcare protection programme to check family eligibility.',
      'Entire Household',
      'Eligibility is determined by official SECC / state beneficiary records.'
    );

    const adultWoman = profile.members.find(
      (m) => m.gender === 'Female' && (m.age === '' || Number(m.age) >= 18)
    );
    if (adultWoman) {
      pushRec(
        'pm-ujjwala-yojana',
        'household',
        'Schemes relevant to your household',
        'Suggested for clean cooking fuel support for eligible households with an adult woman member.',
        adultWoman.nameOrRelationship,
        'For eligible households without an existing LPG connection.'
      );
    }

    if (hasAnyDisabledMember(profile.members)) {
      const disabledMember = profile.members.find((m) => m.hasDisability === 'Yes');
      pushRec(
        'indira-gandhi-national-disability-pension',
        'household',
        'Schemes relevant to your household',
        'Suggested because a family member reported a disability status.',
        disabledMember?.nameOrRelationship,
        'Requires valid disability certification meeting official threshold criteria.'
      );
    }

    const widowedMember = profile.members.find(
      (m) => m.gender === 'Female' && m.maritalStatus === 'Widowed'
    );
    if (widowedMember) {
      pushRec(
        'indira-gandhi-national-widow-pension',
        'household',
        'Schemes relevant to your household',
        'Suggested as social security pension support for widowed women.',
        widowedMember.nameOrRelationship,
        'Subject to state age and BPL verification norms.'
      );
    }

    if (
      profile.conditions.houseType === 'Kutcha' ||
      profile.conditions.houseType === 'Semi-pucca' ||
      profile.conditions.houseOwnership === 'Rented house'
    ) {
      const isRural = profile.locations.permanent.classification === 'Rural';
      pushRec(
        isRural ? 'pm-awas-yojana-gramin' : 'pm-awas-yojana-urban',
        'housing',
        'Housing and welfare assistance',
        'Suggested based on your current house type, ownership, and residence classification.',
        'Household',
        'Verified through local Gram Sabha or Urban Local Body housing lists.'
      );
    } else {
      pushRec(
        'pm-surya-ghar-muft-bijli',
        'housing',
        'Housing and welfare assistance',
        'Suggested for homeowners interested in rooftop solar electricity subsidies.',
        'Household',
        'Available for residential households with an active electricity connection.'
      );
    }

    const selfEmployedMember = profile.members.find((_, idx) => {
      const occ = profile.occupations[idx]?.occupation;
      return occ === 'Self-employed' || occ === 'Business owner' || occ === 'Daily wage worker';
    });
    if (selfEmployedMember || profile.loansAndFinance.hasActiveLoan === 'Yes') {
      pushRec(
        'pm-mudra-yojana',
        'finance',
        'Financial assistance',
        'Suggested for micro-enterprise or self-employment credit requirements.',
        selfEmployedMember?.nameOrRelationship,
        'Collateral-free credit evaluated by participating banks.'
      );
      pushRec(
        'pm-vishwakarma-yojana',
        'finance',
        'Financial assistance',
        'Offers skill certification, toolkit grant, and concessional loans for traditional craftspeople.',
        selfEmployedMember?.nameOrRelationship,
        'Covers 18 notified artisan trades across India.'
      );
    }

    if (profile.locations.permanent.classification === 'Rural') {
      pushRec(
        'mgnrega',
        'household',
        'Schemes relevant to your household',
        'Suggested for rural households seeking supplemental guaranteed wage employment.',
        'Adult Household Members',
        'Open to rural resident adult volunteers through local Gram Panchayat.'
      );
    }

    // State-specific schemes matching permanent or current state
    const userStates = [
      profile.locations.permanent.stateSlug,
      profile.locations.currentSameAsPermanent ? '' : profile.locations.current.stateSlug,
    ].filter(Boolean);

    MOCK_SCHEMES.filter((s) => s.schemeType === 'State' && s.stateSlug && userStates.includes(s.stateSlug)).forEach(
      (stateScheme) => {
        pushRec(
          stateScheme.id,
          'location',
          'Schemes based on residential location',
          `Suggested because your household listed ${stateScheme.stateName} as a residence location.`,
          'Household',
          `Administered for eligible residents of ${stateScheme.stateName}.`
        );
      }
    );

    return recommendations;
  },
};
