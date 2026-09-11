import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/auth';
import { storage } from '../lib/storage';
import { emitLogout } from '../lib/events';
import type { User } from '../types';

export { emitLogout };

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isLoading: true,
  login: async () => {},
  logout: async () => {},
});

const AUTH_LOGOUT_EVENT = 'auth:logout';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const storedToken = await storage.getItem('token');
        const storedUser = await storage.getItem('user');
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch {
        await storage.deleteItem('token');
        await storage.deleteItem('user');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const handleLogout = async () => {
      setToken(null);
      setUser(null);
      await storage.deleteItem('token');
      await storage.deleteItem('user');
    };

    if (typeof window !== 'undefined') {
      window.addEventListener(AUTH_LOGOUT_EVENT, handleLogout);
      return () => window.removeEventListener(AUTH_LOGOUT_EVENT, handleLogout);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await authApi.login(email, password);
    await storage.setItem('token', data.access_token);
    await storage.setItem('user', JSON.stringify(data.user));
    setToken(data.access_token);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    await storage.deleteItem('token');
    await storage.deleteItem('user');
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
