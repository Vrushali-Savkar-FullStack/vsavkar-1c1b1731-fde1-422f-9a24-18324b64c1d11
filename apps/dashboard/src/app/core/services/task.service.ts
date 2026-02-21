import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
  category: string | null;
  sortOrder: number;
  createdBy: { id: string; email: string };
  assignedTo: { id: string; email: string } | null;
  org: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  status?: string;
  assignedToId?: string;
  category?: string;
}

export interface TaskFilters {
  status?: string;
  category?: string;
  sort?: string;
  order?: 'ASC' | 'DESC';
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly API = '/api/tasks';

  constructor(private http: HttpClient) {}

  getAll(filters?: TaskFilters) {
    let params = new HttpParams();
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.category) params = params.set('category', filters.category);
    if (filters?.sort) params = params.set('sort', filters.sort);
    if (filters?.order) params = params.set('order', filters.order);
    return this.http.get<Task[]>(this.API, { params });
  }

  getOne(id: string) {
    return this.http.get<Task>(`${this.API}/${id}`);
  }

  create(data: CreateTaskPayload) {
    return this.http.post<Task>(this.API, data);
  }

  update(id: string, data: Partial<CreateTaskPayload>) {
    return this.http.put<Task>(`${this.API}/${id}`, data);
  }

  delete(id: string) {
    return this.http.delete(`${this.API}/${id}`);
  }

  reorder(taskIds: string[]) {
    return this.http.put(`${this.API}/reorder/batch`, { taskIds });
  }
}
