export type RoleCode = 'DIRECTOR' | 'SECRETARIA' | 'DOCENTE' | 'ESTUDIANTE';

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED';

export type DocumentType = 'DNI' | 'CARNET_EXTRANJERIA' | 'PASAPORTE' | 'CEDULA';

export type Gender = 'MASCULINO' | 'FEMENINO' | 'OTRO';

export type ModuleCategory = 'GENERAL' | 'ALUMNO' | 'DOCENTE' | 'ADMINISTRACION' | 'DIRECCION';

export interface PersonRequest {
  documentType: DocumentType;
  documentNumber: string;
  firstName: string;
  paternalSurname: string;
  maternalSurname?: string | null;
  birthDate?: string | null;
  gender?: Gender | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
}

export interface PersonResponse {
  id: number;
  documentType: DocumentType;
  documentNumber: string;
  firstName: string;
  paternalSurname: string;
  maternalSurname?: string;
  fullName: string;
  listingName: string;
  birthDate?: string;
  gender?: Gender;
  phone?: string;
  email?: string;
  address?: string;
  photoUrl?: string;
}

export interface ModulePermission {
  moduleId: number;
  code: string;
  name: string;
  description?: string;
  category: ModuleCategory;
  frontendPath?: string;
  icon?: string;
  displayOrder: number;
  configurable: boolean;
  canView: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

export interface RoleResponse {
  id: number;
  code: RoleCode;
  name: string;
  description?: string;
  systemRole: boolean;
  active: boolean;
}

export interface RoleAccessResponse {
  role: RoleResponse;
  modules: ModulePermission[];
}

export interface ModulePermissionRequest {
  moduleCode: string;
  canView: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

export interface UserResponse {
  id: number;
  username: string;
  email?: string;
  role: RoleCode;
  roleName: string;
  status: UserStatus;
  mustChangePassword: boolean;
  locked: boolean;
  lastLoginAt?: string;
  person: PersonResponse;
}

export interface UserCreateRequest {
  personId: number;
  role: RoleCode;
  username: string;
  email?: string | null;
  password?: string | null;
}

export interface UserUpdateRequest {
  username: string;
  email?: string | null;
  role: RoleCode;
  status: UserStatus;
}

export interface ResetPasswordRequest {
  newPassword?: string | null;
  forceChangeOnNextLogin: boolean;
}
