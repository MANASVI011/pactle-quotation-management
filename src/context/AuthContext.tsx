'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role, AuthState, AuthToken } from '../types';
import { mockUser } from '../lib/mockData';
import { getRoleLabel } from '../lib/permissions';

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<AuthToken | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Initialize from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('pactle_auth');
    if (stored) {
      try {
        const data = JSON.parse(stored);

        // New shape: { user, token }
        if (data.user && data.token) {
          const storedUser = data.user as User;
          const storedToken = data.token as AuthToken;
          const nowInSeconds = Math.floor(Date.now() / 1000);

          // Simple expiry check for mock token
          if (storedToken.exp > nowInSeconds) {
            setUser(storedUser);
            setToken(storedToken);
            setIsAuthenticated(true);
            return;
          }

          // Token expired – clear storage
          localStorage.removeItem('pactle_auth');
          return;
        }

        // Backwards compatibility: previously we stored just the user object
        if (data && (data as User).id && (data as User).role) {
          const legacyUser = data as User;
          const legacyToken: AuthToken = {
            sub: legacyUser.id,
            role: legacyUser.role,
            exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8, // 8 hours from now
          };

          setUser(legacyUser);
          setToken(legacyToken);
          setIsAuthenticated(true);
          localStorage.setItem(
            'pactle_auth',
            JSON.stringify({ user: legacyUser, token: legacyToken }),
          );
          return;
        }

        // If structure is unexpected, clear it
        localStorage.removeItem('pactle_auth');
      } catch (e) {
        localStorage.removeItem('pactle_auth');
      }
    }
  }, []);

  const login = (email: string, role: Role) => {
    const newUser: User = {
      id: mockUser.id,
      email,
      name: getRoleLabel(role),
      role,
    };
    const newToken: AuthToken = {
      sub: newUser.id,
      role,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8, // 8 hours from now
    };

    setUser(newUser);
    setToken(newToken);
    setIsAuthenticated(true);
    localStorage.setItem('pactle_auth', JSON.stringify({ user: newUser, token: newToken }));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
    localStorage.removeItem('pactle_auth');
  };

  const switchRole = (role: Role) => {
    if (user) {
      const updatedUser = { ...user, role, name: getRoleLabel(role) };
      const updatedToken: AuthToken = {
        sub: updatedUser.id,
        role,
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8, // refresh expiry on role switch
      };

      setUser(updatedUser);
      setToken(updatedToken);
      localStorage.setItem('pactle_auth', JSON.stringify({ user: updatedUser, token: updatedToken }));
    }
  };

  const value: AuthState = {
    user,
    token,
    isAuthenticated,
    login,
    logout,
    switchRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
