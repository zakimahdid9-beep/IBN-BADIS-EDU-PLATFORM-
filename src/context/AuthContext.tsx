import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AuthUser, StudentProfile, RegisterFormData, UserRole } from '../types/auth';

interface AuthContextType {
  user: AuthUser | null;
  profile: StudentProfile | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterFormData) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (data: Partial<StudentProfile>) => Promise<StudentProfile>;
  switchRoleForDemo: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize session on mount
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        const session = await authService.getCurrentSession();
        if (isMounted) {
          if (session) {
            setUser(session.user);
            setProfile(session.profile);
          } else {
            setUser(null);
            setProfile(null);
          }
        }
      } catch (err) {
        console.error('Error initializing auth session:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();

    // Setup Supabase auth state change listener if available
    let subscription: { unsubscribe: () => void } | null = null;
    if (isSupabaseConfigured() && supabase) {
      const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!isMounted) return;

        if (event === 'SIGNED_IN' && session?.user) {
          const authUser: AuthUser = { id: session.user.id, email: session.user.email || '' };
          setUser(authUser);
          const prof = await profileService.getProfile(session.user.id);
          if (isMounted) setProfile(prof);
        } else if (event === 'SIGNED_OUT') {
          if (isMounted) {
            setUser(null);
            setProfile(null);
          }
        }
      });
      subscription = data.subscription;
    }

    return () => {
      isMounted = false;
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await authService.login(email, password);
      setUser(res.user);
      setProfile(res.profile);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: RegisterFormData) => {
    setIsLoading(true);
    try {
      const res = await authService.register(data);
      setUser(res.user);
      setProfile(res.profile);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authService.logout();
      setUser(null);
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    try {
      const updated = await profileService.getProfile(user.id);
      if (updated) {
        setProfile(updated);
      }
    } catch (err) {
      console.error('Error refreshing profile:', err);
    }
  }, [user]);

  const updateProfile = async (data: Partial<StudentProfile>): Promise<StudentProfile> => {
    if (!user) throw new Error('Not authenticated');
    const updated = await profileService.updateProfile(user.id, data);
    setProfile(updated);
    return updated;
  };

  const switchRoleForDemo = async (newRole: UserRole) => {
    if (!user || !profile) return;
    try {
      const updated = await profileService.updateProfile(user.id, { role: newRole });
      setProfile(updated);
      setUser({ ...user, role: newRole });
    } catch {
      // In demo or when Supabase is not configured, update local state
      setProfile({ ...profile, role: newRole });
      setUser({ ...user, role: newRole });
    }
  };

  const value: AuthContextType = {
    user,
    profile,
    isAuthenticated: !!user && !!profile,
    isAdmin: profile?.role === 'admin',
    isLoading,
    login,
    register,
    logout,
    refreshProfile,
    updateProfile,
    switchRoleForDemo,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

const defaultAuthFallback: AuthContextType = {
  user: null,
  profile: null,
  isAuthenticated: false,
  isAdmin: false,
  isLoading: false,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshProfile: async () => {},
  updateProfile: async () => ({} as StudentProfile),
  switchRoleForDemo: async () => {},
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    return defaultAuthFallback;
  }
  return context;
};
