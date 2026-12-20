'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: 'user' | 'admin' | 'vip' | string;
  avatar?: string;
  favorites?: string[];
  isPremium?: boolean;
  premiumExpiresAt?: string;
  hasPassword?: boolean;
  authProvider?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  updateFavorites: (favorites: string[]) => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isVip: boolean;
  isPremium: boolean;
  premiumExpiresAt?: string;
  checkAuth: () => Promise<void>;
  upgradeToVip: (plan?: string, months?: number) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const checkAuth = async () => {
    if (typeof window === 'undefined') return;
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        setUser(null);
      }

      // Fetch fresh profile from API
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
        const res = await fetch(`${apiUrl}/users/profile`, {
          headers: { Authorization: `Bearer ${storedToken}` }
        });
        if (res.ok) {
          const profile = await res.json();
          const updatedUser: User = {
            id: profile._id,
            name: profile.name || profile.username || profile.email,
            username: profile.username,
            email: profile.email,
            role: profile.role,
            isPremium: Boolean(profile.isPremium || profile.role === 'vip'),
            premiumExpiresAt: profile.premiumExpiresAt,
            hasPassword: profile.hasPassword !== false,
            authProvider: profile.authProvider || 'local',
            avatar: profile.avatar,
            favorites: profile.favorites?.map((f: any) => typeof f === 'object' ? f._id : f) || []
          };
          setUser(updatedUser);
          localStorage.setItem('user', JSON.stringify(updatedUser));
        } else if (res.status === 401) {
          logout();
        }
      } catch (err) {
        // Fallback to stored user
      }
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', newToken);
      localStorage.setItem('user', JSON.stringify(newUser));
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  };

  const updateUser = (updates: Partial<User>) => {
    if (!user) return;
    const updatedUser = { ...user, ...updates };
    setUser(updatedUser);
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const updateFavorites = (favorites: string[]) => {
    if (!user) return;
    const updatedUser = { ...user, favorites };
    setUser(updatedUser);
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const isVip = Boolean(user?.isPremium || user?.role === 'vip' || user?.role === 'admin');

  const upgradeToVip = async (plan = 'premium', months = 1): Promise<boolean> => {
    const activeToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!activeToken) return false;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
      const res = await fetch(`${apiUrl}/subscriptions/upgrade`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeToken}`
        },
        body: JSON.stringify({
          plan,
          months,
          provider: 'vietqr_momo'
        })
      });

      if (res.ok) {
        const data = await res.json();
        const updatedUser: User = {
          ...(user || (JSON.parse(localStorage.getItem('user') || '{}'))),
          isPremium: true,
          role: user?.role === 'admin' ? 'admin' : 'vip'
        };
        setUser(updatedUser);
        if (typeof window !== 'undefined') {
          localStorage.setItem('user', JSON.stringify(updatedUser));
        }
        return true;
      }
      return false;
    } catch (e) {
      console.error('Upgrade VIP error:', e);
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        updateUser,
        updateFavorites,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        isVip,
        isPremium: isVip,
        premiumExpiresAt: user?.premiumExpiresAt,
        checkAuth,
        upgradeToVip
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
