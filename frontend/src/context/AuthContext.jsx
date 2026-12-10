import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

/**
 * Keeps track of who is logged in. The token itself lives in an httpOnly cookie
 * that JavaScript can't read, so on page load we ask the API "who am I?".
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState({ user: null, role: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/auth/me')
      .then(({ data }) => setSession({ user: data.user, role: data.role }))
      .catch(() => setSession({ user: null, role: null }))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setSession({ user: data.user, role: data.role });
  }, []);

  const adminLogin = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/admin/login', { email, password });
    setSession({ user: data.user, role: data.role });
  }, []);

  const signup = useCallback(async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    setSession({ user: data.user, role: data.role });
  }, []);

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {});
    setSession({ user: null, role: null });
  }, []);

  const value = useMemo(
    () => ({ ...session, loading, login, adminLogin, signup, logout }),
    [session, loading, login, adminLogin, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
