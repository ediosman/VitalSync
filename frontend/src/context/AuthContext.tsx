import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types';
import { authApi } from '../services/api';

interface Ctx {
  user: User | null;
  login: (email: string, password: string, otp?: string) => Promise<any>;
  logout: () => void;
  setUser: (u: User) => void;
  loading: boolean;
}

const AuthContext = createContext<Ctx>({} as Ctx);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]     = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('vs_token');
    if (token) {
      authApi.me()
        .then(setUser)
        .catch(logout)
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string, otp?: string) => {
    const data = await authApi.login(email, password, otp);
    // If backend returns requires2FA, don't set token yet — return to UI
    if (data.requires2FA) return data;
    localStorage.setItem('vs_token', data.token);
    setUser(data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('vs_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, setUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
