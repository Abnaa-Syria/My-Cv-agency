import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, ApiError, getSession, onSessionChange, setSession } from './api.js';
import { config } from '../config.js';

/**
 * Signed-in dashboard user and their permissions.
 * The UI hides what a user can't do, but the API is the real gate (every route checks permissions).
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(getSession() ? 'loading' : 'signedOut'); // loading | signedIn | signedOut
  const queryClient = useQueryClient();

  const loadMe = useCallback(async () => {
    try {
      const me = await api.get(`${config.authBase}/me`);
      if (me.scope !== config.scope) {
        setSession(null);
        setStatus('signedOut');
        return null;
      }
      setUser(me);
      setStatus('signedIn');
      return me;
    } catch {
      setUser(null);
      setStatus('signedOut');
      return null;
    }
  }, []);

  useEffect(() => {
    if (getSession()) loadMe();
    return onSessionChange((s) => {
      if (!s) {
        setUser(null);
        setStatus('signedOut');
        queryClient.clear();
      }
    });
  }, [loadMe, queryClient]);

  // The API says a temporary password must be changed first: refresh the user so routing reacts.
  useEffect(() => {
    const onRequired = () => setUser((u) => (u ? { ...u, mustChangePassword: true } : u));
    window.addEventListener('mycv:password-change-required', onRequired);
    return () => window.removeEventListener('mycv:password-change-required', onRequired);
  }, []);

  const login = useCallback(
    async ({ email, password, remember }) => {
      const res = await api.post(`${config.authBase}/login`, { identifier: email, password, rememberMe: remember });
      if (res.user.scope !== config.scope) {
        await api.post(`${config.authBase}/logout`, { refreshToken: res.refreshToken }).catch(() => {});
        throw new ApiError(403, { code: 'WRONG_DASHBOARD', message: config.wrongScopeMessage });
      }
      setSession({ accessToken: res.accessToken, refreshToken: res.refreshToken, remember });
      setUser(res.user);
      setStatus('signedIn');
      return res.user;
    },
    [],
  );

  const logout = useCallback(async () => {
    const s = getSession();
    if (s?.refreshToken) await api.post(`${config.authBase}/logout`, { refreshToken: s.refreshToken }).catch(() => {});
    setSession(null);
  }, []);

  /** Change password: the API returns a fresh token pair (other sessions are signed out). */
  const changePassword = useCallback(
    async (body) => {
      const t = await api.post(`${config.authBase}/change-password`, body);
      setSession({ ...getSession(), accessToken: t.accessToken, refreshToken: t.refreshToken });
      return loadMe();
    },
    [loadMe],
  );

  const value = useMemo(() => {
    const perms = new Set(user?.permissions ?? []);
    return {
      user,
      status,
      login,
      logout,
      changePassword,
      reload: loadMe,
      /** Owners have every permission of their dashboard. */
      can: (...codes) => Boolean(user && (user.isOwner || codes.every((c) => perms.has(c)))),
    };
  }, [user, status, login, logout, changePassword, loadMe]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
