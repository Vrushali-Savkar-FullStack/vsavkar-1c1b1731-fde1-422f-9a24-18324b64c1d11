import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Task, User, Organization, CreateTaskDto, UpdateTaskDto } from '@vrushali/data';
import { AuditLogService } from '../audit-log/audit-log.service';

interface ReqUser {
  id: string;
  orgId: string;
  role: string;
  permissions: string[];
}

@Injectable()
export class TaskService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepo: Repository<Task>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @Inject(AuditLogService)
    private readonly auditLogService: AuditLogService,
  ) {}

  async create(dto: CreateTaskDto, currentUser: ReqUser) {
    const user = await this.userRepo.findOne({
      where: { id: currentUser.id },
      relations: ['org', 'userRoles', 'userRoles.role'],
    });
    if (!user) throw new NotFoundException('User not found');

    const task = this.taskRepo.create({
      title: dto.title,
      description: dto.description,
      status: dto.status as any,
      category: dto.category,
      createdBy: user,
      org: user.org,
    });

    if (dto.assignedToId) {
      const assignee = await this.userRepo.findOne({
        where: { id: dto.assignedToId },
      });
      if (assignee) {
        task.assignedTo = assignee;
      }
    }

    const saved = await this.taskRepo.save(task);
    await this.auditLogService.log('TASK_CREATED', user, saved);
    return saved;
  }

  async findAll(
    currentUser: ReqUser,
    filters?: { status?: string; category?: string; sort?: string; order?: 'ASC' | 'DESC' },
  ) {
    const qb = this.taskRepo
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.createdBy', 'createdBy')
      .leftJoinAndSelect('task.assignedTo', 'assignedTo')
      .leftJoinAndSelect('task.org', 'org');

    if (currentUser.role === 'OWNER') {
      // Owner sees tasks from their org + child orgs
      const childOrgs = await this.orgRepo.find({
        where: { parentOrg: { id: currentUser.orgId } },
      });
      const orgIds = [currentUser.orgId, ...childOrgs.map((o) => o.id)];
      qb.where('task.orgId IN (:...orgIds)', { orgIds });
    } else if (currentUser.role === 'ADMIN') {
      // Admin sees all tasks in their org
      qb.where('task.orgId = :orgId', { orgId: currentUser.orgId });
    } else {
      // Other roles see only their own tasks (created or assigned)
      qb.where(
        '(task.createdById = :userId OR task.assignedToId = :userId)',
        { userId: currentUser.id },
      );
    }

    if (filters?.status) {
      qb.andWhere('task.status = :status', { status: filters.status });
    }
    if (filters?.category) {
      qb.andWhere('task.category = :category', { category: filters.category });
    }

    const sortField = filters?.sort || 'sortOrder';
    const sortOrder = filters?.order || 'ASC';
    qb.orderBy(`task.${sortField}`, sortOrder);

    return qb.getMany();
  }

  async findOne(taskId: string, currentUser: ReqUser) {
    const task = await this.taskRepo.findOne({
      where: { id: taskId },
      relations: ['createdBy', 'assignedTo', 'org'],
    });
    if (!task) throw new NotFoundException('Task not found');

    this.checkAccess(task, currentUser);
    return task;
  }

  async update(
    taskId: string,
    dto: UpdateTaskDto,
    currentUser: ReqUser,
  ) {
    const task = await this.findOne(taskId, currentUser);

    // Users without 'delete' permission can only update tasks they created
    const hasFullAccess = currentUser.permissions?.includes('delete');
    if (!hasFullAccess && task.createdBy?.id !== currentUser.id) {
      throw new ForbiddenException('You can only edit tasks you created');
    }

    Object.assign(task, {
      ...(dto.title !== undefined && { title: dto.title }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.status !== undefined && { status: dto.status }),
      ...(dto.category !== undefined && { category: dto.category }),
    });

    if (dto.assignedToId !== undefined) {
      if (dto.assignedToId) {
        const assignee = await this.userRepo.findOne({
          where: { id: dto.assignedToId },
        });
        if (assignee) task.assignedTo = assignee;
      } else {
        task.assignedTo = null as any;
      }
    }

    const user = await this.userRepo.findOneBy({ id: currentUser.id });
    const saved = await this.taskRepo.save(task);
    await this.auditLogService.log('TASK_UPDATED', user!, saved);
    return saved;
  }

  async remove(taskId: string, currentUser: ReqUser) {
    const task = await this.findOne(taskId, currentUser);

    // Only users with 'delete' permission can delete others' tasks
    const hasDelete = currentUser.permissions?.includes('delete');
    if (!hasDelete && task.createdBy?.id !== currentUser.id) {
      throw new ForbiddenException('You can only delete tasks you created');
    }

    const user = await this.userRepo.findOneBy({ id: currentUser.id });
    await this.auditLogService.log('TASK_DELETED', user!, task);
    await this.taskRepo.remove(task);
    return { deleted: true };
  }

  async reorder(taskIds: string[], currentUser: ReqUser) {
    for (let i = 0; i < taskIds.length; i++) {
      await this.taskRepo.update(taskIds[i], { sortOrder: i });
    }
    return { reordered: true };
  }

  private checkAccess(task: Task, currentUser: ReqUser) {
    if (currentUser.role === 'OWNER') {
      // Owner can access tasks in own org or child orgs
      return;
    }
    if (currentUser.role === 'ADMIN') {
      if (task.org?.id !== currentUser.orgId) {
        throw new ForbiddenException('You do not have access to this task');
      }
      return;
    }
    // Other roles — only own tasks
    if (
      task.createdBy?.id !== currentUser.id &&
      task.assignedTo?.id !== currentUser.id
    ) {
      throw new ForbiddenException('You do not have access to this task');
    }
  }
}
