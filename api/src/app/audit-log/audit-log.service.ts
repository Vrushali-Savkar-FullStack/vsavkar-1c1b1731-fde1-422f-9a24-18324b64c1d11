import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog, User, Task } from '@vrushali/data';

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepo: Repository<AuditLog>,
  ) {}

  async log(action: string, user: User, task: Task): Promise<AuditLog> {
    const entry = this.auditLogRepo.create({
      action,
      user,
      task,
    });
    const saved = await this.auditLogRepo.save(entry);

    const roleName = user.userRoles?.[0]?.role?.name || 'N/A';
    this.logger.log(
      `[AUDIT] ${action} | User: ${user.email} (${roleName}) | Task: ${task.title} (${task.id})`,
    );

    return saved;
  }

  async findAll(
    currentUser: { orgId: string; role: string; permissions?: string[] },
    filters?: { taskId?: string; userId?: string },
  ) {
    const qb = this.auditLogRepo
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.user', 'user')
      .leftJoinAndSelect('log.task', 'task')
      .leftJoinAndSelect('task.org', 'org')
      .orderBy('log.timestamp', 'DESC');

    if (currentUser.role !== 'OWNER') {
      qb.where('org.id = :orgId', { orgId: currentUser.orgId });
    }

    if (filters?.taskId) {
      qb.andWhere('task.id = :taskId', { taskId: filters.taskId });
    }
    if (filters?.userId) {
      qb.andWhere('user.id = :userId', { userId: filters.userId });
    }

    return qb.getMany();
  }
}
