import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface OrgUser {
  id: string;
  email: string;
  orgId: string;
  orgName: string;
  role: { id: string; name: string; permissions: string[] } | null;
}

export interface RoleInfo {
  id: string;
  name: string;
  description?: string;
  permissions: string[];
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly API = '/api/users';

  constructor(private http: HttpClient) {}

  getOrgUsers() {
    return this.http.get<OrgUser[]>(this.API);
  }

  createUser(email: string, password: string, roleId?: string) {
    return this.http.post<OrgUser>(this.API, { email, password, roleId });
  }

  deleteUser(userId: string) {
    return this.http.delete<{ deleted: boolean }>(`${this.API}/${userId}`);
  }

  getRoles() {
    return this.http.get<RoleInfo[]>('/api/roles');
  }

  assignRole(userId: string, roleId: string, orgId: string) {
    return this.http.post('/api/roles/assign', { userId, roleId, orgId });
  }
}
