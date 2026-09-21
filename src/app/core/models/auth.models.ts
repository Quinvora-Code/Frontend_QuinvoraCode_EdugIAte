import { ModulePermission, RoleCode } from './identity.models';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthenticatedUser {
  id: number;
  username: string;
  email?: string;
  fullName: string;
  role: RoleCode;
  roleName: string;
  personId: number;
  studentId?: number;
  teacherId?: number;
  photoUrl?: string;
  mustChangePassword: boolean;
  modules: ModulePermission[];
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthenticatedUser;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
}
