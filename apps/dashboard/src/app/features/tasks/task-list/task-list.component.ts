import { Component, signal, computed } from '@angular/core';
import type { OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  CdkDrag,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import type { CdkDragDrop } from '@angular/cdk/drag-drop';
import { TaskService } from '../../../core/services/task.service';
import type { Task, TaskFilters } from '../../../core/services/task.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, CdkDropList, CdkDrag],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900 dark:text-white">Tasks</h1>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {{ filteredTasks().length }} task{{ filteredTasks().length !== 1 ? 's' : '' }}
          </p>
        </div>
        @if (auth.hasPermission('create')) {
          <a routerLink="/tasks/new"
             class="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition text-sm">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            New Task
          </a>
        }
      </div>

      <!-- Filters -->
      <div class="flex flex-wrap gap-3 items-center bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
        <div class="flex items-center gap-2">
          <label class="text-sm font-medium text-gray-600 dark:text-gray-400">Status:</label>
          <select [(ngModel)]="statusFilter" (ngModelChange)="loadTasks()"
                  class="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-primary-500 outline-none">
            <option value="">All</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="DONE">Done</option>
          </select>
        </div>

        <div class="flex items-center gap-2">
          <label class="text-sm font-medium text-gray-600 dark:text-gray-400">Category:</label>
          <select [(ngModel)]="categoryFilter" (ngModelChange)="loadTasks()"
                  class="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-primary-500 outline-none">
            <option value="">All</option>
            @for (cat of categories(); track cat) {
              <option [value]="cat">{{ cat }}</option>
            }
          </select>
        </div>

        <div class="flex items-center gap-2 ml-auto">
          <label class="text-sm font-medium text-gray-600 dark:text-gray-400">View:</label>
          <div class="flex rounded-lg border border-gray-300 dark:border-gray-600 overflow-hidden">
            <button (click)="viewMode.set('board')"
                    [ngClass]="viewMode() === 'board' ? 'bg-primary-50 text-primary-600 dark:bg-primary-900/30' : ''"
                    class="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition">
              Board
            </button>
            <button (click)="viewMode.set('list')"
                    [ngClass]="viewMode() === 'list' ? 'bg-primary-50 text-primary-600 dark:bg-primary-900/30' : ''"
                    class="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition border-l border-gray-300 dark:border-gray-600">
              List
            </button>
          </div>
        </div>
      </div>

      @if (loading()) {
        <div class="flex justify-center py-12">
          <div class="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
        </div>
      } @else if (viewMode() === 'board') {
        <!-- Kanban Board View -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          @for (col of columns; track col.status) {
            <div class="bg-gray-100 dark:bg-gray-800/50 rounded-xl p-4">
              <div class="flex items-center gap-2 mb-4">
                <div class="w-3 h-3 rounded-full" [class]="col.dotColor"></div>
                <h2 class="font-semibold text-gray-700 dark:text-gray-300 text-sm uppercase tracking-wider">{{ col.label }}</h2>
                <span class="ml-auto text-xs bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full px-2 py-0.5">
                  {{ tasksByStatus()[col.status]?.length || 0 }}
                </span>
              </div>

              <div cdkDropList [cdkDropListData]="col.status"
                   (cdkDropListDropped)="onDrop($event)"
                   [cdkDropListConnectedTo]="['TODO','IN_PROGRESS','DONE']"
                   [id]="col.status"
                   class="space-y-3 min-h-[60px]">
                @for (task of tasksByStatus()[col.status] || []; track task.id) {
                  <div cdkDrag [cdkDragData]="task"
                       class="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700 cursor-grab active:cursor-grabbing hover:shadow-md transition group">
                    <div class="flex items-start justify-between gap-2">
                      <h3 class="font-medium text-gray-900 dark:text-white text-sm">{{ task.title }}</h3>
                      <div class="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                        @if (auth.hasPermission('update')) {
                          <a [routerLink]="['/tasks', task.id, 'edit']" class="p-1 rounded text-gray-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 transition">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </a>
                        }
                        @if (auth.hasPermission('delete')) {
                          <button (click)="deleteTask(task)" class="p-1 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        }
                      </div>
                    </div>
                    @if (task.description) {
                      <p class="text-xs text-gray-500 dark:text-gray-400 mt-1.5 line-clamp-2">{{ task.description }}</p>
                    }
                    <div class="flex items-center gap-2 mt-3">
                      @if (task.category) {
                        <span class="text-xs px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                          {{ task.category }}
                        </span>
                      }
                      @if (task.assignedTo) {
                        <span class="text-xs text-gray-500 dark:text-gray-400 ml-auto" title="Assigned to">
                          {{ task.assignedTo.email }}
                        </span>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      } @else {
        <!-- List View -->
        <div class="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <table class="w-full">
            <thead>
              <tr class="bg-gray-50 dark:bg-gray-800/80 border-b border-gray-200 dark:border-gray-700">
                <th class="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Title</th>
                <th class="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">Status</th>
                <th class="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">Category</th>
                <th class="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden lg:table-cell">Assigned</th>
                <th class="px-4 py-3 w-20"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
              @for (task of filteredTasks(); track task.id) {
                <tr class="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
                  <td class="px-4 py-3">
                    <p class="font-medium text-gray-900 dark:text-white text-sm">{{ task.title }}</p>
                    @if (task.description) {
                      <p class="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate max-w-xs">{{ task.description }}</p>
                    }
                  </td>
                  <td class="px-4 py-3 hidden sm:table-cell">
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                          [class]="getStatusClass(task.status)">
                      {{ getStatusLabel(task.status) }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 hidden md:table-cell">{{ task.category || '—' }}</td>
                  <td class="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 hidden lg:table-cell">{{ task.assignedTo?.email || '—' }}</td>
                  <td class="px-4 py-3">
                    <div class="flex gap-1 justify-end">
                      @if (auth.hasPermission('update')) {
                        <a [routerLink]="['/tasks', task.id, 'edit']" class="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30 transition">
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </a>
                      }
                      @if (auth.hasPermission('delete')) {
                        <button (click)="deleteTask(task)" class="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 transition">
                          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
              @if (filteredTasks().length === 0) {
                <tr>
                  <td colspan="5" class="text-center py-12 text-gray-500 dark:text-gray-400">
                    <svg class="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <p class="text-sm">No tasks found</p>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class TaskListComponent implements OnInit {
  tasks = signal<Task[]>([]);
  loading = signal(true);
  viewMode = signal<'board' | 'list'>('board');

  statusFilter = '';
  categoryFilter = '';

  columns = [
    { status: 'TODO' as const, label: 'To Do', dotColor: 'bg-yellow-400' },
    { status: 'IN_PROGRESS' as const, label: 'In Progress', dotColor: 'bg-blue-400' },
    { status: 'DONE' as const, label: 'Done', dotColor: 'bg-green-400' },
  ];

  filteredTasks = computed(() => this.tasks());

  categories = computed(() => {
    const cats = new Set(this.tasks().map((t) => t.category).filter(Boolean));
    return [...cats] as string[];
  });

  tasksByStatus = computed(() => {
    const map: Record<string, Task[]> = { TODO: [], IN_PROGRESS: [], DONE: [] };
    for (const task of this.tasks()) {
      const status = task.status as 'TODO' | 'IN_PROGRESS' | 'DONE';
      if (status in map) {
        map[status]!.push(task);
      }
    }
    return map;
  });

  constructor(
    private taskService: TaskService,
    public auth: AuthService
  ) {}

  ngOnInit() {
    this.loadTasks();
  }

  loadTasks() {
    this.loading.set(true);
    const filters: TaskFilters = {};
    if (this.statusFilter) filters.status = this.statusFilter;
    if (this.categoryFilter) filters.category = this.categoryFilter;

    this.taskService.getAll(filters).subscribe({
      next: (tasks) => {
        this.tasks.set(tasks);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onDrop(event: CdkDragDrop<string>) {
    const task: Task = event.item.data;
    const newStatus = event.container.data as Task['status'];

    if (task.status !== newStatus) {
      const oldStatus = task.status;
      // Optimistic update
      this.tasks.update((tasks) =>
        tasks.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t))
      );
      this.taskService.update(task.id, { status: newStatus }).subscribe({
        error: () => {
          // Rollback
          this.tasks.update((tasks) =>
            tasks.map((t) => (t.id === task.id ? { ...t, status: oldStatus } : t))
          );
        },
      });
    } else if (event.previousIndex !== event.currentIndex) {
      const columnTasks = [...(this.tasksByStatus()[newStatus] || [])];
      moveItemInArray(columnTasks, event.previousIndex, event.currentIndex);
      const taskIds = columnTasks.map((t) => t.id);

      // Optimistic — reorder locally
      this.tasks.update((all) => {
        const others = all.filter((t) => t.status !== newStatus);
        return [...others, ...columnTasks];
      });

      this.taskService.reorder(taskIds).subscribe({
        error: () => this.loadTasks(),
      });
    }
  }

  deleteTask(task: Task) {
    if (!confirm(`Delete "${task.title}"?`)) return;
    this.tasks.update((tasks) => tasks.filter((t) => t.id !== task.id));
    this.taskService.delete(task.id).subscribe({
      error: () => this.loadTasks(),
    });
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      TODO: 'To Do',
      IN_PROGRESS: 'In Progress',
      DONE: 'Done',
    };
    return labels[status] || status;
  }

  getStatusClass(status: string): string {
    const classes: Record<string, string> = {
      TODO: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
      IN_PROGRESS: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
      DONE: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    };
    return classes[status] || '';
  }
}
