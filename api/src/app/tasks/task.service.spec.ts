import 'reflect-metadata';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { TaskService } from './task.service';
import { Task, User, Organization, Permission, TaskStatus } from '@vrushali/data';
import { AuditLogService } from '../audit-log/audit-log.service';

describe('TaskService', () => {
  let service: TaskService;
  let taskRepo: any;
  let userRepo: any;
  let orgRepo: any;
  let auditLogService: any;

  const allPerms = Object.values(Permission);
  const adminPerms = allPerms.filter((p) => p !== Permission.MANAGE_ROLES);
  const userPerms = [Permission.CREATE, Permission.READ, Permission.UPDATE];

  const ownerUser = { id: 'owner-1', orgId: 'org-1', role: 'OWNER', permissions: allPerms };
  const adminUser = { id: 'admin-1', orgId: 'org-1', role: 'ADMIN', permissions: adminPerms };
  const regularUser = { id: 'user-1', orgId: 'org-1', role: 'USER', permissions: userPerms };

  const mockOrg: Partial<Organization> = { id: 'org-1', name: 'Headquarters' };
  const mockChildOrg: Partial<Organization> = { id: 'org-2', name: 'Engineering', parentOrg: mockOrg as Organization };

  const mockTask: Partial<Task> = {
    id: 'task-1',
    title: 'Test task',
    status: TaskStatus.TODO,
    org: mockOrg as Organization,
    createdBy: { id: 'user-1', email: 'user@taskms.com' } as User,
    assignedTo: null as any,
  };

  const mockTaskOtherOrg: Partial<Task> = {
    id: 'task-2',
    title: 'Other org task',
    status: TaskStatus.TODO,
    org: { id: 'org-99', name: 'Other' } as Organization,
    createdBy: { id: 'other-1' } as User,
    assignedTo: null as any,
  };

  beforeEach(async () => {
    const mockQb = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([mockTask]),
    };

    taskRepo = {
      findOne: jest.fn(),
      create: jest.fn((data) => ({ ...data, id: 'new-task' })),
      save: jest.fn((data) => Promise.resolve(data)),
      remove: jest.fn().mockResolvedValue(undefined),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      createQueryBuilder: jest.fn(() => mockQb),
    };

    userRepo = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
    };

    orgRepo = {
      find: jest.fn().mockResolvedValue([mockChildOrg]),
      findOne: jest.fn(),
    };

    auditLogService = {
      log: jest.fn().mockResolvedValue({ id: 'log-1' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TaskService,
        { provide: getRepositoryToken(Task), useValue: taskRepo },
        { provide: getRepositoryToken(User), useValue: userRepo },
        { provide: getRepositoryToken(Organization), useValue: orgRepo },
        { provide: AuditLogService, useValue: auditLogService },
      ],
    }).compile();

    service = module.get<TaskService>(TaskService);
  });

  describe('create', () => {
    it('should create a task and log audit', async () => {
      userRepo.findOne.mockResolvedValue({
        id: 'owner-1',
        email: 'owner@taskms.com',
        org: mockOrg,
        userRoles: [],
      });

      const result = await service.create(
        { title: 'New task', description: 'desc' },
        ownerUser,
      );

      expect(taskRepo.create).toHaveBeenCalled();
      expect(taskRepo.save).toHaveBeenCalled();
      expect(auditLogService.log).toHaveBeenCalledWith(
        'TASK_CREATED',
        expect.any(Object),
        expect.any(Object),
      );
    });

    it('should throw NotFoundException if user not found', async () => {
      userRepo.findOne.mockResolvedValue(null);

      await expect(
        service.create({ title: 'task' }, ownerUser),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll - RBAC scoping', () => {
    it('OWNER should query own org + child orgs', async () => {
      await service.findAll(ownerUser);

      // Should fetch child orgs for OWNER
      expect(orgRepo.find).toHaveBeenCalled();
      const qb = taskRepo.createQueryBuilder();
      expect(qb.where).toHaveBeenCalled();
    });

    it('ADMIN should query only own org', async () => {
      await service.findAll(adminUser);

      const qb = taskRepo.createQueryBuilder();
      expect(qb.where).toHaveBeenCalled();
    });

    it('USER should query only own tasks', async () => {
      await service.findAll(regularUser);

      const qb = taskRepo.createQueryBuilder();
      expect(qb.where).toHaveBeenCalled();
    });
  });

  describe('findOne - access control', () => {
    it('should return task for OWNER', async () => {
      taskRepo.findOne.mockResolvedValue(mockTask);

      const result = await service.findOne('task-1', ownerUser);
      expect(result.title).toBe('Test task');
    });

    it('should throw ForbiddenException for ADMIN accessing other org task', async () => {
      taskRepo.findOne.mockResolvedValue(mockTaskOtherOrg);

      await expect(
        service.findOne('task-2', adminUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException for USER accessing tasks not their own', async () => {
      const otherUserTask = {
        ...mockTask,
        createdBy: { id: 'other-user' } as User,
        assignedTo: null,
      };
      taskRepo.findOne.mockResolvedValue(otherUserTask);

      await expect(
        service.findOne('task-1', regularUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException for non-existent task', async () => {
      taskRepo.findOne.mockResolvedValue(null);

      await expect(
        service.findOne('bad-id', ownerUser),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should allow OWNER to delete any task in scope', async () => {
      taskRepo.findOne.mockResolvedValue(mockTask);
      userRepo.findOneBy.mockResolvedValue({ id: 'owner-1', email: 'owner@taskms.com' });

      const result = await service.remove('task-1', ownerUser);

      expect(result).toEqual({ deleted: true });
      expect(taskRepo.remove).toHaveBeenCalled();
      expect(auditLogService.log).toHaveBeenCalledWith(
        'TASK_DELETED',
        expect.any(Object),
        expect.any(Object),
      );
    });

    it('should deny USER deleting task they did not create', async () => {
      const otherTask = {
        ...mockTask,
        createdBy: { id: 'other-user' } as User,
        assignedTo: { id: 'user-1' } as User, // assigned but not creator
      };
      taskRepo.findOne.mockResolvedValue(otherTask);

      await expect(
        service.remove('task-1', regularUser),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
