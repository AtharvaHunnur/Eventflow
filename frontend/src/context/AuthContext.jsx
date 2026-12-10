import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { tokenStorage } from '../utils/tokenStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setUser(null);
      setOrganization(null);
      setIsLoading(false);
      return;
    }
    try {
      const data = await authService.getMe();
      setUser(data.user);
      setOrganization(data.organization);
    } catch {
      tokenStorage.clearTokens();
      setUser(null);
      setOrganization(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setOrganization(null);
    };
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, []);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    tokenStorage.setTokens(data.tokens);
    setUser(data.user);
    setOrganization(data.organization);
    return data;
  };

  const adminLogin = async (credentials) => {
    const data = await authService.adminLogin(credentials);
    tokenStorage.setTokens(data.tokens);
    setUser(data.user);
    setOrganization(null);
    return data;
  };

  const signup = async (formData) => {
    const data = await authService.signup(formData);
    tokenStorage.setTokens(data.tokens);
    setUser(data.user);
    setOrganization(data.organization);
    return data;
  };

  const logout = async () => {
    const refresh = tokenStorage.getRefreshToken();
    try {
      if (refresh) {
        await authService.logout(refresh);
      }
    } catch {
      // Ignore network/blacklist errors during local session cleanup
    } finally {
      tokenStorage.clearTokens();
      setUser(null);
      setOrganization(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        setOrganization,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        adminLogin,
        signup,
        logout,
        refreshUser: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

