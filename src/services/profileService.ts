import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { localDb } from './localDb';
import { adminAuth } from './adminAuth';
import type { StudentProfile, UserRole } from '../types/auth';

export interface CreateProfileData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  branch: string;
  address?: string;
  gender?: 'boy' | 'girl';
  role?: UserRole;
  password?: string;
}

export const profileService = {
  // Fetch single profile
  async getProfile(userId: string): Promise<StudentProfile | null> {
    if (!isSupabaseConfigured() || !supabase) {
      return localDb.getProfile(userId);
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      firstName: data.first_name,
      lastName: data.last_name,
      phone: data.phone,
      email: data.email,
      branch: data.branch,
      address: data.address || '',
      gender: data.gender || 'boy',
      role: data.role || 'student',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  // Update profile
  async updateProfile(
    userId: string,
    updates: Partial<Omit<StudentProfile, 'id' | 'createdAt'>>
  ): Promise<StudentProfile> {
    if (!isSupabaseConfigured() || !supabase) {
      return localDb.updateProfile(userId, updates);
    }

    const now = new Date().toISOString();
    const payload: Record<string, unknown> = {
      updated_at: now,
    };

    if (updates.firstName !== undefined) payload.first_name = updates.firstName.trim();
    if (updates.lastName !== undefined) payload.last_name = updates.lastName.trim();
    if (updates.phone !== undefined) payload.phone = updates.phone.trim();
    if (updates.email !== undefined) payload.email = updates.email.trim().toLowerCase();
    if (updates.branch !== undefined) payload.branch = updates.branch.trim();
    if (updates.address !== undefined) payload.address = updates.address.trim();
    if (updates.gender !== undefined) payload.gender = updates.gender;
    if (updates.role !== undefined) payload.role = updates.role;

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to update profile in public.profiles');
    }

    return {
      id: data.id,
      firstName: data.first_name,
      lastName: data.last_name,
      phone: data.phone,
      email: data.email,
      branch: data.branch,
      address: data.address || '',
      gender: data.gender || 'boy',
      role: data.role || 'student',
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  // Admin: Get all users (seamlessly returns all registered students across all devices)
  async getAllStudents(): Promise<StudentProfile[]> {
    const studentMap = new Map<string, StudentProfile>();

    // 1. Fetch from shared Backend database
    try {
      const res = await fetch('/api/students', {
        headers: adminAuth.getAdminAuthHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        const list: StudentProfile[] = json.students || [];
        for (const s of list) {
          if (s && s.id) studentMap.set(s.id, s);
        }
      }
    } catch (err) {
      console.warn('Backend students fetch note:', err);
    }

    // 2. Fetch from Supabase if configured
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data) {
          for (const d of data) {
            const p: StudentProfile = {
              id: d.id,
              firstName: d.first_name || '',
              lastName: d.last_name || '',
              phone: d.phone || '',
              email: d.email || '',
              branch: d.branch || '',
              address: d.address || '',
              gender: (d.gender as 'boy' | 'girl') || 'boy',
              role: (d.role as UserRole) || 'student',
              createdAt: d.created_at,
              updatedAt: d.updated_at,
            };
            studentMap.set(p.id, p);
          }
        }
      } catch (err) {
        console.warn('Supabase profiles fetch note:', err);
      }
    }

    // 3. Merge with localDb
    try {
      const localStudents = await localDb.getAllStudents();
      for (const s of localStudents) {
        if (s && s.id && !studentMap.has(s.id)) {
          studentMap.set(s.id, s);
        }
      }
    } catch {}

    const all = Array.from(studentMap.values());
    all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return all;
  },

  // Admin: Create new user/profile
  async createProfile(data: CreateProfileData): Promise<StudentProfile> {
    if (!isSupabaseConfigured() || !supabase) {
      const res = await localDb.register({
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email,
        branch: data.branch,
        address: data.address || '',
        gender: data.gender || 'boy',
        role: data.role || 'student',
        password: data.password || 'Student@2026',
      });
      return res.profile;
    }

    const emailNorm = data.email.trim().toLowerCase();
    const gender = data.gender || 'boy';
    const role = data.role || 'student';
    const address = data.address?.trim() || '';
    const now = new Date().toISOString();

    // If password provided, register via Supabase Auth so auth.users & public.profiles are both created
    if (data.password && data.password.trim().length >= 6) {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: emailNorm,
        password: data.password.trim(),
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
        throw new Error(authError.message);
      }

      const userId = authData.user?.id;
      if (!userId) {
        throw new Error('Failed to create auth user in Supabase');
      }

      // Upsert into public.profiles to ensure it exists immediately
      const profilePayload = {
        id: userId,
        first_name: data.firstName.trim(),
        last_name: data.lastName.trim(),
        phone: data.phone.trim(),
        email: emailNorm,
        branch: data.branch.trim(),
        address,
        gender,
        role,
        created_at: now,
        updated_at: now,
      };

      const { data: upserted, error: upsertError } = await supabase
        .from('profiles')
        .upsert(profilePayload)
        .select()
        .single();

      if (upsertError) {
        console.warn('Profile upsert note:', upsertError.message);
      }

      return {
        id: upserted?.id || userId,
        firstName: upserted?.first_name || profilePayload.first_name,
        lastName: upserted?.last_name || profilePayload.last_name,
        phone: upserted?.phone || profilePayload.phone,
        email: upserted?.email || profilePayload.email,
        branch: upserted?.branch || profilePayload.branch,
        address: upserted?.address || profilePayload.address,
        gender: (upserted?.gender as 'boy' | 'girl') || profilePayload.gender,
        role: (upserted?.role as UserRole) || profilePayload.role,
        createdAt: upserted?.created_at || profilePayload.created_at,
        updatedAt: upserted?.updated_at || profilePayload.updated_at,
      };
    }

    // Direct insertion into public.profiles
    const generatedId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : '00000000-0000-4000-8000-' + Math.floor(Math.random() * 1000000000000).toString().padStart(12, '0');

    const profileRecord = {
      id: generatedId,
      first_name: data.firstName.trim(),
      last_name: data.lastName.trim(),
      phone: data.phone.trim(),
      email: emailNorm,
      branch: data.branch.trim(),
      address,
      gender,
      role,
      created_at: now,
      updated_at: now,
    };

    const { data: inserted, error: insertError } = await supabase
      .from('profiles')
      .insert(profileRecord)
      .select()
      .single();

    if (insertError) {
      if (insertError.message.includes('foreign key') || insertError.message.includes('profiles_id_fkey')) {
        const fallbackPassword = 'User_' + Math.random().toString(36).substring(2, 10) + '!1';
        return this.createProfile({ ...data, password: fallbackPassword });
      }
      throw new Error(insertError.message);
    }

    return {
      id: inserted.id,
      firstName: inserted.first_name,
      lastName: inserted.last_name,
      phone: inserted.phone,
      email: inserted.email,
      branch: inserted.branch,
      address: inserted.address || '',
      gender: (inserted.gender as 'boy' | 'girl') || 'boy',
      role: (inserted.role as UserRole) || 'student',
      createdAt: inserted.created_at,
      updatedAt: inserted.updated_at,
    };
  },

  // Admin: update role
  async setRole(userId: string, role: UserRole): Promise<StudentProfile> {
    if (!isSupabaseConfigured() || !supabase) {
      return localDb.updateStudentRole(userId, role);
    }
    return this.updateProfile(userId, { role });
  },

  // Admin: Delete student profile
  async deleteStudent(userId: string): Promise<void> {
    try {
      await fetch(`/api/students/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: adminAuth.getAdminAuthHeaders(),
      });
    } catch {}

    if (isSupabaseConfigured() && supabase) {
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (error) {
        console.error('Supabase profile delete error, deleting locally:', error.message);
      }
    }
    await localDb.deleteStudent(userId);
  },

  // Admin: Purge all registered and mock students
  async clearAllStudents(): Promise<void> {
    try {
      await fetch('/api/students/all', {
        method: 'DELETE',
        headers: adminAuth.getAdminAuthHeaders(),
      });
    } catch {}

    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.from('profiles').delete().neq('id', 'admin-protected');
      } catch {}
    }
    await localDb.clearAllStudents();
  },
};
