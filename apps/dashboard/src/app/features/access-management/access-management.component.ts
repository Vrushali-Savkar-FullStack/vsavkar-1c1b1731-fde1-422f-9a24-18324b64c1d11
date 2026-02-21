import { Component, signal, computed } from '@angular/core';
import type { OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../core/services/user.service';
import type { OrgUser, RoleInfo } from '../../core/services/user.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-access-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900 dark:text-white">Access Management</h1>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manage users and their permissions in your organization
          </p>
        </div>
        <button (click)="showAddForm.set(!showAddForm())"
                class="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition text-sm">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
          Add User
        </button>
      </div>

      <!-- Add User Form -->
      @if (showAddForm()) {
        <div class="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white mb-4">Add New User</h2>

          @if (addError()) {
            <div class="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm">
              {{ addError() }}
            </div>
          }

          <form (ngSubmit)="onAddUser()" class="flex flex-col sm:flex-row gap-3 items-end">
            <div class="flex-1">
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email *</label>
              <input type="email" [(ngModel)]="newEmail" name="newEmail" required
                     class="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none transition text-sm"
                     placeholder="user@example.com" />
            </div>

            <div class="flex-1">
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password *</label>
              <input type="password" [(ngModel)]="newPassword" name="newPassword" required minlength="8"
                     class="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none transition text-sm"
                     placeholder="Min 8 characters" />
            </div>

            <div class="w-40">
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Role</label>
              <select [(ngModel)]="newRoleId" name="newRoleId"
                      class="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none transition text-sm">
                @for (role of roles(); track role.id) {
                  <option [value]="role.id">{{ role.name }}</option>
                }
              </select>
            </div>

            <div class="flex gap-2">
              <button type="submit" [disabled]="addingSaving()"
                      class="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white font-medium rounded-lg transition text-sm">
                {{ addingSaving() ? 'Adding...' : 'Add' }}
              </button>
              <button type="button" (click)="showAddForm.set(false)"
                      class="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition text-sm">
                Cancel
              </button>
            </div>
          </form>
        </div>
      }

      @if (successMsg()) {
        <div class="p-3 rounded-lg bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-sm">
          {{ successMsg() }}
        </div>
      }

      <!-- Users Table -->
      @if (loading()) {
        <div class="flex justify-center py-12">
          <div class="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
        </div>
      } @else {
        <div class="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <table class="w-full">
            <thead>
              <tr class="bg-gray-50 dark:bg-gray-800/80 border-b border-gray-200 dark:border-gray-700">
                <th class="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Email</th>
                <th class="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Role</th>
                <th class="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">Permissions</th>
                <th class="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden lg:table-cell">Organization</th>
                <th class="px-4 py-3 w-24"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
              @for (user of users(); track user.id) {
                <tr class="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <div class="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                        <span class="text-xs font-semibold text-primary-600 dark:text-primary-400">
                          {{ user.email.charAt(0).toUpperCase() }}
                        </span>
                      </div>
                      <div>
                        <p class="text-sm font-medium text-gray-900 dark:text-white">{{ user.email }}</p>
                        @if (user.id === currentUserId) {
                          <p class="text-xs text-primary-600 dark:text-primary-400">(You)</p>
                        }
                      </div>
                    </div>
                  </td>
                  <td class="px-4 py-3">
                    @if (user.id !== currentUserId && user.role?.name !== 'OWNER') {
                      <select [ngModel]="user.role?.id || ''"
                              (ngModelChange)="onRoleChange(user, $event)"
                              class="px-2 py-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-primary-500 outline-none transition">
                        @for (role of assignableRoles(); track role.id) {
                          <option [value]="role.id">{{ role.name }}</option>
                        }
                      </select>
                    } @else {
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                            [class]="getRoleBadgeClass(user.role?.name)">
                        {{ user.role?.name || 'No Role' }}
                      </span>
                    }
                  </td>
                  <td class="px-4 py-3 hidden md:table-cell">
                    <div class="flex flex-wrap gap-1">
                      @for (perm of user.role?.permissions || []; track perm) {
                        <span class="text-xs px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                          {{ perm }}
                        </span>
                      }
                      @if (!user.role?.permissions?.length) {
                        <span class="text-xs text-gray-400">None</span>
                      }
                    </div>
                  </td>
                  <td class="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 hidden lg:table-cell">
                    {{ user.orgName }}
                  </td>
                  <td class="px-4 py-3">
                    @if (user.id !== currentUserId && user.role?.name !== 'OWNER') {
                      <button (click)="onDeleteUser(user)"
                              class="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition"
                              title="Remove user">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    }
                  </td>
                </tr>
              }
              @if (users().length === 0) {
                <tr>
                  <td colspan="5" class="text-center py-12 text-gray-500 dark:text-gray-400 text-sm">
                    No users found
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Permission Legend -->
        <div class="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 class="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Role Permissions Summary</h3>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            @for (role of roles(); track role.id) {
              <div class="p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50">
                <p class="text-sm font-medium text-gray-900 dark:text-white mb-2">
                  <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mr-1"
                        [class]="getRoleBadgeClass(role.name)">
                    {{ role.name }}
                  </span>
                </p>
                <div class="flex flex-wrap gap-1">
                  @for (perm of role.permissions; track perm) {
                    <span class="text-xs px-1.5 py-0.5 rounded bg-white dark:bg-gray-600 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-500">
                      {{ perm }}
                    </span>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class AccessManagementComponent implements OnInit {
  users = signal<OrgUser[]>([]);
  roles = signal<RoleInfo[]>([]);
  loading = signal(true);
  showAddForm = signal(false);
  addError = signal('');
  successMsg = signal('');
  addingSaving = signal(false);

  newEmail = '';
  newPassword = '';
  newRoleId = '';

  currentUserId = '';

  assignableRoles = computed(() => this.roles().filter((r) => r.name !== 'OWNER'));

  constructor(
    private userService: UserService,
    private auth: AuthService,
  ) {}

  ngOnInit() {
    this.currentUserId = this.auth.currentUser()?.id || '';
    this.loadData();
  }

  loadData() {
    this.loading.set(true);
    this.userService.getRoles().subscribe({
      next: (roles) => {
        this.roles.set(roles);
        const userRole = roles.find((r) => r.name === 'USER');
        if (userRole) this.newRoleId = userRole.id;

        this.userService.getOrgUsers().subscribe({
          next: (users) => {
            this.users.set(users);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      },
      error: () => this.loading.set(false),
    });
  }

  onAddUser() {
    if (!this.newEmail || !this.newPassword) {
      this.addError.set('Email and password are required');
      return;
    }
    if (this.newPassword.length < 8) {
      this.addError.set('Password must be at least 8 characters');
      return;
    }

    this.addingSaving.set(true);
    this.addError.set('');
    this.successMsg.set('');

    this.userService.createUser(this.newEmail, this.newPassword, this.newRoleId).subscribe({
      next: (user) => {
        this.users.update((list) => [...list, user].sort((a, b) => a.email.localeCompare(b.email)));
        this.newEmail = '';
        this.newPassword = '';
        this.addingSaving.set(false);
        this.showAddForm.set(false);
        this.showSuccess(`User ${user.email} added successfully`);
      },
      error: (err) => {
        this.addingSaving.set(false);
        this.addError.set(err.error?.message || 'Failed to add user');
      },
    });
  }

  onRoleChange(user: OrgUser, roleId: string) {
    this.successMsg.set('');
    const orgId = user.orgId;
    this.userService.assignRole(user.id, roleId, orgId).subscribe({
      next: () => {
        this.userService.getOrgUsers().subscribe({
          next: (users) => {
            this.users.set(users);
            const newRole = this.roles().find((r) => r.id === roleId);
            this.showSuccess(`${user.email} is now ${newRole?.name || 'updated'}`);
          },
        });
      },
      error: () => this.showSuccess('Failed to update role'),
    });
  }

  onDeleteUser(user: OrgUser) {
    if (!window.confirm(`Remove "${user.email}" from the organization? This cannot be undone.`)) return;

    this.successMsg.set('');
    this.userService.deleteUser(user.id).subscribe({
      next: () => {
        this.users.update((list) => list.filter((u) => u.id !== user.id));
        this.showSuccess(`${user.email} has been removed`);
      },
      error: (err) => {
        this.showSuccess(err.error?.message || 'Failed to remove user');
      },
    });
  }

  getRoleBadgeClass(roleName?: string): string {
    switch (roleName) {
      case 'OWNER':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
      case 'ADMIN':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'USER':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  }

  private showSuccess(msg: string) {
    this.successMsg.set(msg);
    setTimeout(() => this.successMsg.set(''), 3000);
  }
}
function confirm(arg0: string) {
  throw new Error('Function not implemented.');
}

