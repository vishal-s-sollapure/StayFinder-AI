import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiHttpError } from '../services/apiClient';
import {
  fetchCurrentSession,
  loginAccount,
  logoutAccount,
  refreshAuthSession,
  registerAccount,
  updateMyProfile,
} from '../services/authService';
import type {
  AuthPayload,
  AuthSession,
  AuthUser,
  LoginInput,
  ProfileUpdateInput,
  RegisterInput,
  UserProfile,
} from '../types/auth';

export const AUTH_SESSION_STORAGE_KEY = 'stayfinder_ai_session_v1';

export interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  session: AuthSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  register: (input: RegisterInput) => Promise<AuthPayload>;
  login: (input: LoginInput) => Promise<AuthPayload>;
  logout: () => Promise<void>;
  updateProfile: (updates: ProfileUpdateInput) => Promise<UserProfile>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      typeof parsed.accessToken === 'string' &&
      parsed.accessToken.length > 0 &&
      typeof parsed.refreshToken === 'string' &&
      parsed.refreshToken.length > 0
    ) {
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
        expiresAt:
          typeof parsed.expiresAt === 'number' ? parsed.expiresAt : null,
        expiresIn: typeof parsed.expiresIn === 'number' ? parsed.expiresIn : 3600,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredSession(session: AuthSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        AUTH_SESSION_STORAGE_KEY,
        JSON.stringify(session)
      );
    }
  } catch {
    // Ignore private mode / quota errors
  }
}

function isTokenExpiringSoon(expiresAt: number | null): boolean {
  if (!expiresAt) return false;
  const nowSeconds = Math.floor(Date.now() / 1000);
  return expiresAt - nowSeconds < 60;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() =>
    readStoredSession()
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const applyAuthPayload = useCallback((payload: AuthPayload | null) => {
    if (!payload || !payload.session) {
      setUser(null);
      setProfile(null);
      setSession(null);
      writeStoredSession(null);
      return;
    }

    setUser(payload.user);
    setProfile(payload.profile);
    setSession(payload.session);
    writeStoredSession(payload.session);
  }, []);

  const restoreSession = useCallback(async () => {
    const stored = readStoredSession();
    if (!stored) {
      setIsLoading(false);
      return;
    }

    try {
      if (isTokenExpiringSoon(stored.expiresAt)) {
        const refreshed = await refreshAuthSession(stored.refreshToken);
        applyAuthPayload(refreshed);
        return;
      }

      const current = await fetchCurrentSession(stored.accessToken);
      setUser(current.user);
      setProfile(current.profile);
      setSession(stored);
    } catch (err) {
      if (
        err instanceof ApiHttpError &&
        err.status === 401 &&
        stored.refreshToken
      ) {
        try {
          const refreshed = await refreshAuthSession(stored.refreshToken);
          applyAuthPayload(refreshed);
          return;
        } catch {
          applyAuthPayload(null);
          return;
        }
      }
      applyAuthPayload(null);
    } finally {
      setIsLoading(false);
    }
  }, [applyAuthPayload]);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === AUTH_SESSION_STORAGE_KEY) {
        const next = readStoredSession();
        if (!next) {
          setUser(null);
          setProfile(null);
          setSession(null);
        } else {
          void restoreSession();
        }
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [restoreSession]);

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthPayload> => {
      const payload = await registerAccount(input);
      if (payload.session) {
        applyAuthPayload(payload);
      }
      return payload;
    },
    [applyAuthPayload]
  );

  const login = useCallback(
    async (input: LoginInput): Promise<AuthPayload> => {
      const payload = await loginAccount(input);
      applyAuthPayload(payload);
      return payload;
    },
    [applyAuthPayload]
  );

  const logout = useCallback(async () => {
    const token = session?.accessToken;
    applyAuthPayload(null);
    try {
      await logoutAccount(token);
    } catch {
      // Session is already cleared locally
    }
  }, [session?.accessToken, applyAuthPayload]);

  const updateProfile = useCallback(
    async (updates: ProfileUpdateInput): Promise<UserProfile> => {
      if (!session?.accessToken) {
        throw new Error('You must be signed in to update your profile.');
      }
      const updated = await updateMyProfile(session.accessToken, updates);
      setProfile(updated);
      return updated;
    },
    [session?.accessToken]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      session,
      isAuthenticated: Boolean(user && session?.accessToken),
      isLoading,
      register,
      login,
      logout,
      updateProfile,
    }),
    [user, profile, session, isLoading, register, login, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
