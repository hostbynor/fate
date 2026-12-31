'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authFetch,
  fetchAuthMode,
  fetchCurrentSession,
  logoutSession,
  startOidcPopupLogin,
  type AuthMode,
  type SessionUser,
} from '../lib/auth-client.ts';
import { AuthModal } from './AuthModal.tsx';
import {
  DEFAULT_BIRTH_INPUT,
  type BirthInput,
  type Language,
  type ReadingMode,
} from '../engines/types.ts';

export type ColorScheme = 'light' | 'dark';
export type EasternVariant = 'eastern-paper' | 'eastern-ink';

export interface SavedProfileRecord extends BirthInput {
  id: number;
  isDefault?: boolean;
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  readingMode: ReadingMode;
  setReadingMode: (mode: ReadingMode) => void;
  colorScheme: ColorScheme;
  toggleColorScheme: () => void;
  easternVariant: EasternVariant;
  toggleEasternVariant: () => void;
  activeProfile: BirthInput;
  setActiveProfile: (profile: BirthInput) => void;
  savedProfiles: SavedProfileRecord[];
  saveCurrentProfileToDb: (profileOverride?: BirthInput) => Promise<boolean>;
  deleteSavedProfile: (id: number) => Promise<void>;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  currentUser: SessionUser | null;
  userRole: 'guest' | 'user' | 'admin';
  authStatus: 'checking' | 'authenticated' | 'unauthenticated';
  authMode: AuthMode;
  authLoading: boolean;
  openAuthModal: (mode?: 'login' | 'register') => void;
  handleSignOut: () => Promise<void>;
  authError: string | null;
}

const AppContext = createContext<AppContextValue | null>(null);

const PROFILE_STORAGE_KEY = 'minhkinh_active_profile_v1';
const LANG_STORAGE_KEY = 'minhkinh_lang_v1';
const MODE_STORAGE_KEY = 'minhkinh_mode_v1';
const COLOR_SCHEME_KEY = 'minhkinh_color_scheme_v1';
const LEGACY_EASTERN_THEME_KEY = 'minhkinh_eastern_variant_v1';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('vi');
  const [readingMode, setReadingModeState] = useState<ReadingMode>('psychology');
  const [colorScheme, setColorSchemeState] = useState<ColorScheme>('dark');
  const [activeProfile, setActiveProfileState] = useState<BirthInput>(DEFAULT_BIRTH_INPUT);
  const [savedProfiles, setSavedProfiles] = useState<SavedProfileRecord[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [userRole, setUserRole] = useState<'guest' | 'user' | 'admin'>('guest');
  const [authStatus, setAuthStatus] = useState<'checking' | 'authenticated' | 'unauthenticated'>('checking');
  const [authMode, setAuthMode] = useState<AuthMode>('loading');
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
        if (savedLang === 'vi' || savedLang === 'en') setLangState(savedLang);

        const savedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
        if (savedMode === 'psychology' || savedMode === 'academic') setReadingModeState(savedMode);

        const savedScheme = window.localStorage.getItem(COLOR_SCHEME_KEY);
        if (savedScheme === 'light' || savedScheme === 'dark') {
          setColorSchemeState(savedScheme);
        } else {
          const legacyVariant = window.localStorage.getItem(LEGACY_EASTERN_THEME_KEY);
          if (legacyVariant === 'eastern-paper') {
            setColorSchemeState('light');
          } else if (legacyVariant === 'eastern-ink') {
            setColorSchemeState('dark');
          }
        }

        const savedProf = window.localStorage.getItem(PROFILE_STORAGE_KEY);
        if (savedProf) {
          const parsed = JSON.parse(savedProf) as Partial<BirthInput>;
          if (parsed.birthDate && parsed.name) {
            setActiveProfileState((prev) => ({ ...prev, ...parsed }));
          }
        }

        const params = new URLSearchParams(window.location.search);
        const ssoError = params.get('sso_error');
        if (ssoError) {
          setAuthError(`HostByNor SSO: ${ssoError}`);
          params.delete('sso_error');
          const nextSearch = params.toString();
          const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
          window.history.replaceState({}, '', nextUrl);
        }
      } catch {
        // Ignore storage restrictions
      }
    });
  }, []);

  const refreshSavedProfiles = useCallback(async (hydrateDefault = false) => {
    try {
      const res = await authFetch('/api/profiles');
      if (res.ok) {
        const data = (await res.json()) as { profiles: SavedProfileRecord[] };
        const list = data.profiles ?? [];
        setSavedProfiles(list);
        if (hydrateDefault && list.length > 0) {
          const def = list.find((p) => p.isDefault) ?? list[0];
          const normalized: BirthInput = {
            name: def.name,
            birthDate: def.birthDate,
            birthTime: def.birthTime,
            birthTimeKnown: def.birthTimeKnown,
            birthPlace: def.birthPlace,
            latitude: def.latitude,
            longitude: def.longitude,
            timezoneOffset: def.timezoneOffset,
            gender: def.gender,
          };
          setActiveProfileState(normalized);
          try {
            window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(normalized));
          } catch {
            // noop
          }
        }
      }
    } catch {
      // Guest or unavailable
    }
  }, []);

  const applyUserPreferences = useCallback((user: SessionUser) => {
    if (user.preferredLang === 'vi' || user.preferredLang === 'en') {
      setLangState(user.preferredLang);
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, user.preferredLang);
        document.documentElement.lang = user.preferredLang;
      } catch {
        // noop
      }
    }
    if (user.readingMode === 'psychology' || user.readingMode === 'academic') {
      setReadingModeState(user.readingMode);
      try {
        window.localStorage.setItem(MODE_STORAGE_KEY, user.readingMode);
      } catch {
        // noop
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [mode, user] = await Promise.all([fetchAuthMode(), fetchCurrentSession()]);
        if (!active) return;
        setAuthMode(mode);
        setCurrentUser(user);
        setUserRole(user ? user.role : 'guest');
        setAuthStatus(user ? 'authenticated' : 'unauthenticated');
        if (user) {
          applyUserPreferences(user);
          await refreshSavedProfiles(true);
        } else {
          setSavedProfiles([]);
        }
      } catch {
        if (active) {
          setAuthMode('local');
          setCurrentUser(null);
          setUserRole('guest');
          setAuthStatus('unauthenticated');
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applyUserPreferences, refreshSavedProfiles]);

  // Sync Back-Channel Logout across open tabs on visibilitychange/focus (5s throttle)
  useEffect(() => {
    if (authStatus !== 'authenticated') return;
    let lastChecked = 0;
    const recheck = async () => {
      const now = Date.now();
      if (now - lastChecked < 5000) return;
      lastChecked = now;
      const user = await fetchCurrentSession();
      if (!user) {
        setCurrentUser(null);
        setUserRole('guest');
        setAuthStatus('unauthenticated');
        setSavedProfiles([]);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void recheck();
    };
    const onFocus = () => {
      void recheck();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    };
  }, [authStatus]);

  const setLang = useCallback(
    (next: Language) => {
      setLangState(next);
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
        document.documentElement.lang = next;
      } catch {
        // noop
      }
      if (currentUser) {
        void authFetch('/api/me', {
          method: 'PATCH',
          body: JSON.stringify({ preferredLang: next }),
        }).catch(() => {});
      }
    },
    [currentUser],
  );

  const setReadingMode = useCallback(
    (next: ReadingMode) => {
      setReadingModeState(next);
      try {
        window.localStorage.setItem(MODE_STORAGE_KEY, next);
      } catch {
        // noop
      }
      if (currentUser) {
        void authFetch('/api/me', {
          method: 'PATCH',
          body: JSON.stringify({ readingMode: next }),
        }).catch(() => {});
      }
    },
    [currentUser],
  );

  const toggleColorScheme = useCallback(() => {
    const applySwitch = () => {
      setColorSchemeState((prev) => {
        const next: ColorScheme = prev === 'light' ? 'dark' : 'light';
        try {
          window.localStorage.setItem(COLOR_SCHEME_KEY, next);
          window.localStorage.setItem(
            LEGACY_EASTERN_THEME_KEY,
            next === 'light' ? 'eastern-paper' : 'eastern-ink',
          );
        } catch {
          // noop
        }
        return next;
      });
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isVisible =
      typeof document !== 'undefined' && document.visibilityState === 'visible';
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready?: Promise<unknown>;
        finished?: Promise<unknown>;
        updateCallbackDone?: Promise<unknown>;
      };
    };

    if (!reducedMotion && isVisible && typeof doc.startViewTransition === 'function') {
      try {
        const transition = doc.startViewTransition(() => applySwitch());
        transition?.ready?.catch(() => {});
        transition?.updateCallbackDone?.catch(() => {});
        transition?.finished?.catch(() => {});
      } catch {
        applySwitch();
      }
    } else {
      applySwitch();
    }
  }, []);

  const easternVariant: EasternVariant = colorScheme === 'light' ? 'eastern-paper' : 'eastern-ink';

  const setActiveProfile = useCallback((profile: BirthInput) => {
    setActiveProfileState(profile);
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // noop
    }
  }, []);

  const saveCurrentProfileToDb = useCallback(
    async (profileOverride?: BirthInput) => {
      if (!currentUser) return false;
      const targetProfile = profileOverride ?? activeProfile;
      try {
        const res = await authFetch('/api/profiles', {
          method: 'POST',
          body: JSON.stringify({ ...targetProfile, isDefault: true }),
        });
        if (res.ok) {
          await refreshSavedProfiles(false);
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },
    [activeProfile, currentUser, refreshSavedProfiles],
  );

  const deleteSavedProfile = useCallback(
    async (id: number) => {
      if (!currentUser) return;
      const res = await authFetch(`/api/profiles?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        await refreshSavedProfiles(false);
      }
    },
    [currentUser, refreshSavedProfiles],
  );

  const openAuthModal = useCallback(
    (mode: 'login' | 'register' = 'login') => {
      setAuthError(null);
      if (authMode === 'oidc') {
        void startOidcPopupLogin(window.location.pathname).then(async (result) => {
          if (!result.ok) {
            if (result.error) {
              setAuthError(`HostByNor SSO: ${result.error}`);
            }
            return;
          }
          const user = await fetchCurrentSession();
          if (user) {
            setCurrentUser(user);
            setUserRole(user.role);
            setAuthStatus('authenticated');
            applyUserPreferences(user);
            await refreshSavedProfiles(true);
          }
        });
        return;
      }
      if (authMode === 'loading') return;
      setAuthModalMode(mode);
      setAuthModalOpen(true);
    },
    [authMode, applyUserPreferences, refreshSavedProfiles],
  );

  const handleAuthSuccess = useCallback(
    async (user: SessionUser) => {
      setCurrentUser(user);
      setUserRole(user.role);
      setAuthStatus('authenticated');
      setAuthError(null);
      applyUserPreferences(user);
      // Hydrate saved default profile if user has one; otherwise preserve unsaved guest profile
      await refreshSavedProfiles(true);
    },
    [applyUserPreferences, refreshSavedProfiles],
  );

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    try {
      const { logoutUrl } = await logoutSession();
      setCurrentUser(null);
      setUserRole('guest');
      setAuthStatus('unauthenticated');
      setSavedProfiles([]);
      if (logoutUrl) {
        window.location.assign(logoutUrl);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign out.');
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        readingMode,
        setReadingMode,
        colorScheme,
        toggleColorScheme,
        easternVariant,
        toggleEasternVariant: toggleColorScheme,
        activeProfile,
        setActiveProfile,
        savedProfiles,
        saveCurrentProfileToDb,
        deleteSavedProfile,
        drawerOpen,
        setDrawerOpen,
        currentUser,
        userRole,
        authStatus,
        authMode,
        authLoading,
        openAuthModal,
        handleSignOut,
        authError,
      }}
    >
      {children}
      <AuthModal
        open={authModalOpen}
        lang={lang}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}
