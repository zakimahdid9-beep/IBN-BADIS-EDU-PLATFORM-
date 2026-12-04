import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { localDb } from './localDb';
import { dbSync } from './dbSync';
import type { AuthUser, StudentProfile, RegisterFormData, UserRole } from '../types/auth';

export const authService = {
  async register(
    data: RegisterFormData
  ): Promise<{ user: AuthUser; profile: StudentProfile }> {
    const gender = data.gender || 'boy';
    const role: UserRole = 'student';
    const address = data.address?.trim() || '';

    // 1. Supabase Auth if configured
    if (isSupabaseConfigured() && supabase) {
      const emailNorm = data.email.trim().toLowerCase();

      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: emailNorm,
        password: data.password,
        options: {
          data: {
            first_name: data.firstName.trim(),
            last_name: data.lastName.trim(),
            phone: data.phone.trim(),
            branch: data.branch.trim(),
            address,
            gender,
            role,
          },
        },
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          throw new Error('EMAIL_EXISTS');
        }
        throw new Error(authError.message);
      }

      const user = authData.user;
      if (!user) {
        throw new Error('AUTH_FAILED');
      }

      const now = new Date().toISOString();
      const profileData: StudentProfile = {
        id: user.id,
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        phone: data.phone.trim(),
        email: emailNorm,
        branch: data.branch.trim(),
        address,
        gender,
        role,
        createdAt: now,
        updatedAt: now,
      };

      const { error: profileError } = await supabase.from('profiles').upsert({
        id: user.id,
        first_name: profileData.firstName,
        last_name: profileData.lastName,
        phone: profileData.phone,
        email: profileData.email,
        branch: profileData.branch,
        address: profileData.address,
        gender: profileData.gender,
        role: profileData.role,
        created_at: profileData.createdAt,
        updated_at: profileData.updatedAt,
      });

      if (profileError) {
        console.warn('Supabase profile table sync note:', profileError.message);
      }

      // Sync to shared backend database as well
      try {
        await fetch('/api/students/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profileData),
        });
      } catch {}

      dbSync.notifyRegistration(profileData);

      return {
        user: { id: user.id, email: user.email || emailNorm, role: profileData.role },
        profile: profileData,
      };
    }

    // 2. Shared Backend Database Registration (Cross-device & multi-browser)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          email: data.email,
          branch: data.branch,
          address,
          gender,
          role,
          password: data.password,
        }),
      });

      if (res.ok) {
        const result = await res.json();
        if (result.user && result.profile) {
          // Mirror to local IndexedDB and session
          try {
            if (result.token) {
              sessionStorage.setItem('ibn_badis_auth_token', result.token);
              localStorage.setItem('ibn_badis_auth_token', result.token);
            }
            await localDb.register({
              firstName: data.firstName,
              lastName: data.lastName,
              phone: data.phone,
              email: data.email,
              branch: data.branch,
              address,
              gender,
              role,
              password: data.password,
            });
          } catch {}

          dbSync.notifyRegistration(result.profile);
          return result;
        }
      } else if (res.status === 400) {
        const errJson = await res.json();
        if (errJson.error === 'EMAIL_EXISTS') {
          throw new Error('EMAIL_EXISTS');
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
        throw err;
      }
      console.warn('Backend register note, using local engine:', err);
    }

    // 3. Persistent IndexedDB database engine fallback
    const localRes = await localDb.register({
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      email: data.email,
      branch: data.branch,
      address,
      gender,
      role,
      password: data.password,
    });

    dbSync.notifyRegistration(localRes.profile);
    return localRes;
  },

  async login(
    email: string,
    password: string
  ): Promise<{ user: AuthUser; profile: StudentProfile }> {
    if (isSupabaseConfigured() && supabase) {
      const emailNorm = email.trim().toLowerCase();

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: emailNorm,
        password,
      });

      if (authError) {
        throw new Error('INVALID_CREDENTIALS');
      }

      const user = authData.user;
      if (!user) {
        throw new Error('INVALID_CREDENTIALS');
      }

      // Fetch linked profile
      const { data: profileRow, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError || !profileRow) {
        const meta = user.user_metadata || {};
        const profile: StudentProfile = {
          id: user.id,
          firstName: meta.first_name || '',
          lastName: meta.last_name || '',
          phone: meta.phone || '',
          email: user.email || emailNorm,
          branch: meta.branch || '',
          address: meta.address || '',
          gender: meta.gender || 'boy',
          role: meta.role || 'student',
          createdAt: user.created_at || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        return { user: { id: user.id, email: user.email || emailNorm, role: profile.role }, profile };
      }

      const profile: StudentProfile = {
        id: profileRow.id,
        firstName: profileRow.first_name,
        lastName: profileRow.last_name,
        phone: profileRow.phone,
        email: profileRow.email,
        branch: profileRow.branch,
        address: profileRow.address || '',
        gender: profileRow.gender || 'boy',
        role: profileRow.role || 'student',
        createdAt: profileRow.created_at,
        updatedAt: profileRow.updated_at,
      };

      return {
        user: { id: user.id, email: user.email || emailNorm, role: profile.role },
        profile,
      };
    }

    // Shared Backend Login (Allows login across any device/browser)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        const result = await res.json();
        if (result.user && result.profile) {
          // Set active session in browser
          try {
            if (result.token) {
              sessionStorage.setItem('ibn_badis_auth_token', result.token);
              localStorage.setItem('ibn_badis_auth_token', result.token);
            }
            sessionStorage.setItem('ibn_badis_active_session', result.user.id);
            localStorage.setItem('ibn_badis_active_session', result.user.id);
            localStorage.setItem('ibn_badis_active_profile', JSON.stringify(result.profile));
          } catch {}
          return result;
        }
      } else if (res.status === 401) {
        const json = await res.json();
        if (json.error === 'USER_NOT_FOUND') {
          // Fall through to check localDb
        } else if (json.error === 'INVALID_CREDENTIALS') {
          throw new Error('INVALID_CREDENTIALS');
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'INVALID_CREDENTIALS') {
        throw err;
      }
      console.warn('Backend login note, checking local engine:', err);
    }

    return localDb.login(email, password);
  },

  async getCurrentSession(): Promise<{ user: AuthUser; profile: StudentProfile } | null> {
    if (isSupabaseConfigured() && supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData?.session;
      if (!session || !session.user) return null;

      const user = session.user;
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileRow) {
        return {
          user: { id: user.id, email: user.email || '', role: profileRow.role || 'student' },
          profile: {
            id: profileRow.id,
            firstName: profileRow.first_name,
            lastName: profileRow.last_name,
            phone: profileRow.phone,
            email: profileRow.email,
            branch: profileRow.branch,
            address: profileRow.address || '',
            gender: profileRow.gender || 'boy',
            role: profileRow.role || 'student',
            createdAt: profileRow.created_at,
            updatedAt: profileRow.updated_at,
          },
        };
      }

      const meta = user.user_metadata || {};
      return {
        user: { id: user.id, email: user.email || '', role: meta.role || 'student' },
        profile: {
          id: user.id,
          firstName: meta.first_name || '',
          lastName: meta.last_name || '',
          phone: meta.phone || '',
          email: user.email || '',
          branch: meta.branch || '',
          address: meta.address || '',
          gender: meta.gender || 'boy',
          role: meta.role || 'student',
          createdAt: user.created_at || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
    }

    return localDb.getCurrentSession();
  },

  getAuthToken(): string {
    try {
      return sessionStorage.getItem('ibn_badis_auth_token') || localStorage.getItem('ibn_badis_auth_token') || '';
    } catch {
      return '';
    }
  },

  async logout(): Promise<void> {
    try {
      sessionStorage.removeItem('ibn_badis_auth_token');
      localStorage.removeItem('ibn_badis_auth_token');
    } catch {}

    if (isSupabaseConfigured() && supabase) {
      await supabase.auth.signOut();
      return;
    }
    await localDb.logout();
  },
};
