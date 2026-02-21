import 'reflect-metadata';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UnauthorizedException, ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { User, Organization, Role, UserRoleAssignment, Permission } from '@vrushali/data';

describe('AuthService', () => {
  let service: AuthService;
  let userRepo: any;
  let orgRepo: any;
  let roleRepo: any;
  let userRoleRepo: any;
  let jwtService: any;
  let mockQb: any;

  const mockOwnerRole: Partial<Role> = {
    id: 'role-owner',
    name: 'OWNER',
    permissions: Object.values(Permission),
  };

  const mockUserRole: Partial<Role> = {
    id: 'role-user',
    name: 'USER',
    permissions: [Permission.CREATE, Permission.READ, Permission.UPDATE],
  };

  const mockOrg: Partial<Organization> = { id: 'org-1', name: 'Headquarters' };

  const mockUser: Partial<User> = {
    id: 'user-1',
    email: 'test@taskms.com',
    passwordHash: '',
    org: mockOrg as Organization,
    userRoles: [
      {
        id: 'ur-1',
        role: mockUserRole as Role,
        org: mockOrg as Organization,
      } as UserRoleAssignment,
    ],
  };

  beforeEach(async () => {
    mockUser.passwordHash = await bcrypt.hash('password123', 10);

    mockQb = {
      addSelect: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
    };

    userRepo = {
      findOne: jest.fn(),
      create: jest.fn((data) => ({ ...data, id: 'new-user-id' })),
      save: jest.fn((data) => Promise.resolve(data)),
      createQueryBuilder: jest.fn(() => mockQb),
    };

    orgRepo = {
      findOne: jest.fn(),
      create: jest.fn((data) => ({ ...data, id: 'org-new' })),
      save: jest.fn((data) => Promise.resolve(data)),
    };

    roleRepo = {
      findOne: jest.fn(),
      create: jest.fn((data) => ({ ...data, id: 'role-new' })),
      save: jest.fn((data) => Promise.resolve(data)),
    };

    userRoleRepo = {
      create: jest.fn((data) => ({ ...data, id: 'ur-new' })),
      save: jest.fn((data) => Promise.resolve(data)),
    };

    jwtService = {
      sign: jest.fn(() => 'mock-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: userRepo },
        { provide: getRepositoryToken(Organization), useValue: orgRepo },
        { provide: getRepositoryToken(Role), useValue: roleRepo },
        { provide: getRepositoryToken(UserRoleAssignment), useValue: userRoleRepo },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('should register a new user with auto-created org and OWNER role, return token', async () => {
      orgRepo.create.mockReturnValue({ id: 'org-new', name: 'Taskms' });
      orgRepo.save.mockResolvedValue({ id: 'org-new', name: 'Taskms' });
      roleRepo.findOne.mockResolvedValue(mockOwnerRole); // OWNER role exists

      const userWithRoles = {
        id: 'new-user-id',
        email: 'new@taskms.com',
        org: { id: 'org-new', name: 'Taskms' },
        userRoles: [{ role: mockOwnerRole, org: { id: 'org-new' } }],
      };

      userRepo.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(userWithRoles);

      const result = await service.register({
        email: 'new@taskms.com',
        password: 'password123',
      });

      expect(result.access_token).toBe('mock-jwt-token');
      expect(result.user.email).toBe('new@taskms.com');
      expect(result.user.role).toBe('OWNER');
      expect(result.user.permissions).toEqual(Object.values(Permission));
      expect(orgRepo.create).toHaveBeenCalledWith({ name: 'Taskms' });
      expect(orgRepo.save).toHaveBeenCalled();
      expect(userRepo.save).toHaveBeenCalled();
      expect(userRoleRepo.save).toHaveBeenCalled();
    });

    it('should throw ConflictException if email already exists', async () => {
      userRepo.findOne.mockResolvedValue(mockUser);

      await expect(
        service.register({
          email: 'test@taskms.com',
          password: 'password123',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('should return token for valid credentials', async () => {
      mockQb.getOne.mockResolvedValue(mockUser);

      const result = await service.login({
        email: 'test@taskms.com',
        password: 'password123',
      });

      expect(result.access_token).toBe('mock-jwt-token');
      expect(result.user.email).toBe('test@taskms.com');
      expect(result.user.role).toBe('USER');
    });

    it('should throw UnauthorizedException for invalid email', async () => {
      mockQb.getOne.mockResolvedValue(null);

      await expect(
        service.login({ email: 'bad@taskms.com', password: 'password123' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      mockQb.getOne.mockResolvedValue(mockUser);

      await expect(
        service.login({ email: 'test@taskms.com', password: 'wrongpassword' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getProfile', () => {
    it('should return user with role and permissions', async () => {
      userRepo.findOne.mockResolvedValue(mockUser);

      const result = await service.getProfile('user-1');

      expect(result).toHaveProperty('email', 'test@taskms.com');
      expect(result).toHaveProperty('role', 'USER');
      expect(result).toHaveProperty('permissions');
    });

    it('should throw NotFoundException for invalid user', async () => {
      userRepo.findOne.mockResolvedValue(null);

      await expect(service.getProfile('bad-id')).rejects.toThrow(NotFoundException);
    });
  });
});
