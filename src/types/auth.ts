export type UserRole = 'student' | 'teacher' | 'admin';
export type UserGender = 'boy' | 'girl';

export interface StudentProfile {
  id: string; // matches auth user UUID
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  branch: string;
  address?: string;
  gender: UserGender;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role?: UserRole;
}

export interface RegisterFormData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  branch: string;
  address?: string;
  gender: UserGender;
  password: string;
  confirmPassword?: string;
}

export interface AuthResult {
  user: AuthUser | null;
  profile: StudentProfile | null;
  error: string | null;
}
