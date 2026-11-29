import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  DataSourceInfo,
  HouseholdProfile,
  PlatformStats,
  SupportedLanguage,
  User,
} from '../types';
import { janSarthiApi } from '../services/apiClient';
import { isLang } from '../i18n/messages';

const LANGUAGE_KEY = 'jansarthi_language';

function storedLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    return saved && isLang(saved) ? saved : 'en';
  } catch {
    return 'en';
  }
}

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  householdProfile: HouseholdProfile | null;
  selectedLanguage: string;
  languages: SupportedLanguage[];
  stats: PlatformStats | null;
  dataSources: DataSourceInfo[];
  setSelectedLanguage: (code: string) => void;
  login: (payload: { email: string; password: string; rememberMe?: boolean }) => Promise<User>;
  register: (payload: { fullName: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshHouseholdProfile: () => Promise<HouseholdProfile | null>;
  saveHouseholdDraft: (profile: HouseholdProfile) => Promise<HouseholdProfile>;
  submitHouseholdProfile: (profile: HouseholdProfile) => Promise<HouseholdProfile>;
  deleteAccountAndProfile: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [householdProfile, setHouseholdProfile] = useState<HouseholdProfile | null>(null);
  const [selectedLanguage, setSelectedLanguageState] = useState(storedLanguage);

  const setSelectedLanguage = useCallback((code: string) => {
    const next = isLang(code) ? code : 'en';
    setSelectedLanguageState(next);
    try {
      localStorage.setItem(LANGUAGE_KEY, next);
    } catch {
      /* Private browsing can block storage; the choice still applies for this visit. */
    }
    document.documentElement.lang = next;
  }, []);

  useEffect(() => {
    document.documentElement.lang = selectedLanguage;
  }, [selectedLanguage]);
  const [languages, setLanguages] = useState<SupportedLanguage[]>([]);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [dataSources, setDataSources] = useState<DataSourceInfo[]>([]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const [sessionUser, langs, platformStats, sources] = await Promise.all([
          janSarthiApi.getCurrentSession(),
          janSarthiApi.getSupportedLanguages(),
          janSarthiApi.getPlatformStats(),
          janSarthiApi.getDataSources(),
        ]);
        if (!active) return;
        setUser(sessionUser);
        setLanguages(langs);
        setStats(platformStats);
        setDataSources(sources);
        if (sessionUser) {
          const hp = await janSarthiApi.getHouseholdProfile(sessionUser.id);
          if (active) setHouseholdProfile(hp);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const refreshHouseholdProfile = useCallback(async () => {
    if (!user) return null;
    const hp = await janSarthiApi.getHouseholdProfile(user.id);
    setHouseholdProfile(hp);
    return hp;
  }, [user]);

  const login = useCallback(
    async (payload: { email: string; password: string; rememberMe?: boolean }) => {
      const loggedIn = await janSarthiApi.loginUser(payload);
      setUser(loggedIn);
      const hp = await janSarthiApi.getHouseholdProfile(loggedIn.id);
      setHouseholdProfile(hp);
      return loggedIn;
    },
    []
  );

  const register = useCallback(
    async (payload: { fullName: string; email: string; password: string }) => {
      const created = await janSarthiApi.registerUser(payload);
      setUser(created);
      setHouseholdProfile(null);
      return created;
    },
    []
  );

  const logout = useCallback(async () => {
    await janSarthiApi.logoutUser();
    setUser(null);
    setHouseholdProfile(null);
  }, []);

  const saveHouseholdDraft = useCallback(
    async (profile: HouseholdProfile) => {
      if (!user) throw new Error('You must be signed in to save household information.');
      const saved = await janSarthiApi.saveHouseholdDraft(user.id, profile);
      setHouseholdProfile(saved);
      return saved;
    },
    [user]
  );

  const submitHouseholdProfile = useCallback(
    async (profile: HouseholdProfile) => {
      if (!user) throw new Error('You must be signed in to submit household information.');
      const submitted = await janSarthiApi.submitHouseholdProfile(user.id, profile);
      setHouseholdProfile(submitted);
      setUser((prev) => (prev ? { ...prev, hasCompletedHouseholdProfile: true } : prev));
      return submitted;
    },
    [user]
  );

  const deleteAccountAndProfile = useCallback(async () => {
    if (!user) return;
    await janSarthiApi.deleteProfileAndHouseholdData(user.id);
    setUser(null);
    setHouseholdProfile(null);
  }, [user]);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        householdProfile,
        selectedLanguage,
        languages,
        stats,
        dataSources,
        setSelectedLanguage,
        login,
        register,
        logout,
        refreshHouseholdProfile,
        saveHouseholdDraft,
        submitHouseholdProfile,
        deleteAccountAndProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
