import { Component, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TaskService } from '../../../core/services/task.service';
import type { Task } from '../../../core/services/task.service';
import { UserService } from '../../../core/services/user.service';
import type { OrgUser } from '../../../core/services/user.service';

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="max-w-2xl mx-auto">
      <div class="mb-6">
        <a routerLink="/tasks" class="inline-flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
          Back to tasks
        </a>
      </div>

      <div class="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 sm:p-8">
        <h1 class="text-xl font-bold text-gray-900 dark:text-white mb-6">
          {{ isEdit ? 'Edit Task' : 'Create Task' }}
        </h1>

        @if (error()) {
          <div class="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-sm">
            {{ error() }}
          </div>
        }

        <form (ngSubmit)="onSubmit()" class="space-y-5">
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Title *</label>
            <input
              type="text"
              [(ngModel)]="title"
              name="title"
              required
              class="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
              placeholder="What needs to be done?"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Description</label>
            <textarea
              [(ngModel)]="description"
              name="description"
              rows="4"
              class="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition resize-none"
              placeholder="Add more details..."
            ></textarea>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Status</label>
              <select [(ngModel)]="status" name="status"
                      class="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none transition">
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Category</label>
              <input
                type="text"
                [(ngModel)]="category"
                name="category"
                class="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                placeholder="e.g. Bug, Feature, Research"
              />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Assign to</label>
            <select [(ngModel)]="assignedToId" name="assignedToId"
                    class="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none transition">
              <option value="">Unassigned</option>
              @for (user of orgUsers(); track user.id) {
                <option [value]="user.id">{{ user.email }}</option>
              }
            </select>
          </div>

          <div class="flex items-center gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="submit"
              [disabled]="saving()"
              class="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white font-medium rounded-lg transition text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
            >
              {{ saving() ? 'Saving...' : (isEdit ? 'Update Task' : 'Create Task') }}
            </button>
            <a routerLink="/tasks"
               class="px-6 py-2.5 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium rounded-lg transition text-sm">
              Cancel
            </a>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class TaskFormComponent implements OnInit {
  title = '';
  description = '';
  status = 'TODO';
  category = '';
  assignedToId = '';
  error = signal('');
  saving = signal(false);
  orgUsers = signal<OrgUser[]>([]);
  isEdit = false;
  taskId = '';

  constructor(
    private taskService: TaskService,
    private userService: UserService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit() {
    this.userService.getOrgUsers().subscribe({
      next: (users) => this.orgUsers.set(users),
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = true;
      this.taskId = id;
      this.taskService.getOne(id).subscribe({
        next: (task) => {
          this.title = task.title;
          this.description = task.description || '';
          this.status = task.status;
          this.category = task.category || '';
          this.assignedToId = task.assignedTo?.id || '';
        },
        error: () => this.error.set('Failed to load task'),
      });
    }
  }

  onSubmit() {
    if (!this.title.trim()) {
      this.error.set('Title is required');
      return;
    }
    this.saving.set(true);
    this.error.set('');

    const payload = {
      title: this.title.trim(),
      description: this.description.trim() || undefined,
      status: this.status,
      category: this.category.trim() || undefined,
      assignedToId: this.assignedToId.trim() || undefined,
    };

    const req = this.isEdit
      ? this.taskService.update(this.taskId, payload)
      : this.taskService.create(payload);

    req.subscribe({
      next: () => this.router.navigate(['/tasks']),
      error: (err) => {
        this.saving.set(false);
        this.error.set(err.error?.message || 'Failed to save task');
      },
    });
  }
}
