import { useAdminLanguage } from '../i18n/adminLanguage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  authSessionExpiredEventName,
  clearStoredAuthSession,
  getStoredAccessToken,
  getStoredRefreshToken,
  setStoredAuthSession,
} from "../lib/apiClient";
import { authApi } from "../api/authApi";
import type { AuthResponse, AuthUser } from "../types/auth";
import { useAuthApi } from "./useAuthApi";

import { isAxiosError } from "axios";

function transientProfileFailure(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  const status = error.response?.status;
  if (status !== undefined) return [408, 502, 503, 504].includes(status);
  return ["ERR_NETWORK", "ETIMEDOUT", "ECONNABORTED"].includes(error.code ?? "");
}

async function verifyProfile(
  read: () => Promise<AuthUser>,
  active: () => boolean,
  pause: (ms: number) => Promise<void>,
) {
  for (let attempt = 0; active(); attempt++) {
    try {
      return await read();
    } catch (error) {
      if (!transientProfileFailure(error) || attempt >= 2) throw error;
      if (!active()) return;
      await pause(800 * (attempt + 1));
    }
  }
}

function readRoleFromJwt(token: string): "User" | "Admin" | undefined {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const role =
      payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ??
      payload.role;
    return role === "Admin" ? "Admin" : role === "User" ? "User" : undefined;
  } catch {
    return undefined;
  }
}

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  loginGoogleAdmin: (credential: string) => Promise<AuthUser>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const { login: loginApi, me, logout: logoutApi } = useAuthApi();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [retry, setRetry] = useState(0);
  const [disconnected, setDisconnected] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const token = getStoredAccessToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const profile = await verifyProfile(me,
          () => !cancelled && getStoredAccessToken() === token,
          ms => new Promise(resolve => window.setTimeout(resolve, ms)));
        if (cancelled) return;
        if (profile && getStoredAccessToken()) {
          setUser({ ...profile, role: profile.role ?? readRoleFromJwt(token) });
        }
      } catch (error) {
        if (cancelled) return;
        if (transientProfileFailure(error) && getStoredAccessToken() === token) {
          setDisconnected(true);
        } else if (getStoredAccessToken() === token) {
          clearStoredAuthSession();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void init();
    return () => { cancelled = true; };
  }, [me, retry]);

  useEffect(() => {
    const handleAuthSessionExpired = () => {
      clearStoredAuthSession();
      setUser(null);
      setLoading(false);
    };

    window.addEventListener(
      authSessionExpiredEventName,
      handleAuthSessionExpired,
    );
    return () => {
      window.removeEventListener(
        authSessionExpiredEventName,
        handleAuthSessionExpired,
      );
    };
  }, []);

  const startSession = useCallback((auth: AuthResponse, adminOnly = false) => {
    const authenticatedUser = {
      ...auth.user,
      role: auth.user.role ?? readRoleFromJwt(auth.token),
    };
    if (adminOnly && (authenticatedUser.role !== "Admin" || authenticatedUser.accountMode === "RestrictedLearner")) {
      throw new Error("Administrator access required.");
    }
    setStoredAuthSession({
      token: auth.token,
      refreshToken: auth.refreshToken,
    });
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAdmin: user?.role === "Admin",
      login: async (email, password) => startSession(await loginApi(email, password)),
      loginGoogleAdmin: async (credential) => startSession(await authApi.googleAdmin(credential), true),
      logout: () => {
        const refreshToken = getStoredRefreshToken();
        if (refreshToken) {
          void logoutApi(refreshToken).catch(() => undefined);
        }

        clearStoredAuthSession();
        setUser(null);
      },
    }),
    [user, loading, loginApi, logoutApi, startSession],
  );

  if (disconnected) {
    return (
      <main style={{ maxWidth: 420, margin: "12vh auto", padding: 24 }}>
        <h2>{zh ? '暂时无法验证登录状态' : 'Couldn’t verify your MemoPal session'}</h2>
        <p role="alert">{zh ? '网络连接已中断。重新验证登录状态后即可进入工作区。' : 'The connection was interrupted. Retry to check your session before opening the workspace.'}</p>
        <button type="button" onClick={() => {
          setLoading(true);
          setDisconnected(false);
          setRetry(value => value + 1);
        }}>{zh ? '重新连接' : 'Retry connection'}</button>
        <button type="button" style={{ marginLeft: 12 }} onClick={() => {
          clearStoredAuthSession();
          setUser(null);
          setDisconnected(false);
        }}>{zh ? '清除登录状态' : 'Forget session'}</button>
      </main>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

