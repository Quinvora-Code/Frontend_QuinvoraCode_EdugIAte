import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../models/api.models';
import {
  ModulePermission,
  ModulePermissionRequest,
  ResetPasswordRequest,
  RoleAccessResponse,
  RoleCode,
  RoleResponse,
  UserCreateRequest,
  UserResponse,
  UserStatus,
  UserUpdateRequest,
} from '../models/identity.models';
import { AuditLogResponse } from '../models/dashboard.models';
import { toHttpParams } from './query-params';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  users(
    page: number,
    size: number,
    search?: string,
    role?: RoleCode,
    status?: UserStatus,
  ): Observable<PageResponse<UserResponse>> {
    return this.http.get<PageResponse<UserResponse>>(`${this.api}/users`, {
      params: toHttpParams({ page, size, search, role, status }),
    });
  }

  user(userId: number): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.api}/users/${userId}`);
  }

  createUser(request: UserCreateRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.api}/users`, request);
  }

  updateUser(userId: number, request: UserUpdateRequest): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.api}/users/${userId}`, request);
  }

  resetPassword(
    userId: number,
    request: ResetPasswordRequest,
  ): Observable<{ temporaryPassword: string }> {
    return this.http.patch<{ temporaryPassword: string }>(
      `${this.api}/users/${userId}/password`,
      request,
    );
  }

  changeUserStatus(userId: number, status: UserStatus): Observable<UserResponse> {
    return this.http.patch<UserResponse>(
      `${this.api}/users/${userId}/status`,
      {},
      { params: toHttpParams({ status }) },
    );
  }

  unlockUser(userId: number): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`${this.api}/users/${userId}/unlock`, {});
  }

  roles(): Observable<RoleResponse[]> {
    return this.http.get<RoleResponse[]>(`${this.api}/access-control/roles`);
  }

  modules(): Observable<ModulePermission[]> {
    return this.http.get<ModulePermission[]>(`${this.api}/access-control/modules`);
  }

  configurableRoles(): Observable<RoleAccessResponse[]> {
    return this.http.get<RoleAccessResponse[]>(`${this.api}/access-control/roles/configurable`);
  }

  roleAccess(roleCode: RoleCode): Observable<RoleAccessResponse> {
    return this.http.get<RoleAccessResponse>(`${this.api}/access-control/roles/${roleCode}`);
  }

  updateRoleAccess(
    roleCode: RoleCode,
    modules: ModulePermissionRequest[],
  ): Observable<RoleAccessResponse> {
    return this.http.put<RoleAccessResponse>(`${this.api}/access-control/roles/${roleCode}`, {
      modules,
    });
  }

  auditLogs(
    page: number,
    size: number,
    action?: string,
    userId?: number,
    from?: string,
    to?: string,
  ): Observable<PageResponse<AuditLogResponse>> {
    return this.http.get<PageResponse<AuditLogResponse>>(`${this.api}/audit-logs`, {
      params: toHttpParams({ page, size, action, userId, from, to }),
    });
  }
}
