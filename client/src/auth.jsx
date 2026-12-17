import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setCsrf } from './api.js';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, permissions: [], error: '' });

  const refresh = useCallback(async () => {
    try {
      const d = await api('/me');
      setCsrf(d.csrfToken);
      setState({ loading: false, user: d.user, permissions: d.permissions, error: '' });
    } catch (e) {
      setState({ loading: false, user: null, permissions: [], error: 'Não foi possível conectar ao servidor.' });
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const value = useMemo(() => ({
    ...state,
    can: (code) => state.permissions.includes(code),
    login: async (email, password) => { await api('/login', { method: 'POST', body: { email, password } }); await refresh(); },
    logout: async () => { await api('/logout', { method: 'POST' }); await refresh(); },
  }), [state, refresh]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
