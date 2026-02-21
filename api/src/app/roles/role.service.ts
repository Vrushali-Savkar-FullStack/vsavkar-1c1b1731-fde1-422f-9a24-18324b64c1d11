import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Role,
  UserRoleAssignment,
  User,
  Organization,
  Permission,
  CreateRoleDto,
  UpdateRoleDto,
  AssignRoleDto,
} from '@vrushali/data';

@Injectable()
export class RoleService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(UserRoleAssignment)
    private readonly userRoleRepo: Repository<UserRoleAssignment>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
  ) {}

  async findAll(): Promise<Role[]> {
    return this.roleRepo.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<Role> {
    const role = await this.roleRepo.findOne({ where: { id } });
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  async create(dto: CreateRoleDto): Promise<Role> {
    const existing = await this.roleRepo.findOne({ where: { name: dto.name } });
    if (existing) throw new ConflictException(`Role "${dto.name}" already exists`);

    const role = this.roleRepo.create(dto);
    return this.roleRepo.save(role);
  }

  async update(id: string, dto: UpdateRoleDto): Promise<Role> {
    const role = await this.findOne(id);

    if (dto.name !== undefined) role.name = dto.name;
    if (dto.description !== undefined) role.description = dto.description;
    if (dto.permissions !== undefined) role.permissions = dto.permissions;

    return this.roleRepo.save(role);
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const role = await this.findOne(id);
    const count = await this.userRoleRepo.count({ where: { role: { id } } });
    if (count > 0) {
      throw new ConflictException(
        `Cannot delete role "${role.name}" — it is assigned to ${count} user(s)`,
      );
    }
    await this.roleRepo.remove(role);
    return { deleted: true };
  }

  async assignRole(dto: AssignRoleDto): Promise<UserRoleAssignment> {
    const user = await this.userRepo.findOne({ where: { id: dto.userId } });
    if (!user) throw new NotFoundException('User not found');

    const role = await this.roleRepo.findOne({ where: { id: dto.roleId } });
    if (!role) throw new NotFoundException('Role not found');

    const org = await this.orgRepo.findOne({ where: { id: dto.orgId } });
    if (!org) throw new NotFoundException('Organization not found');

    // Upsert — one role per user per org (unique constraint)
    let assignment = await this.userRoleRepo.findOne({
      where: { user: { id: dto.userId }, org: { id: dto.orgId } },
      relations: ['role'],
    });

    if (assignment) {
      assignment.role = role;
      return this.userRoleRepo.save(assignment);
    }

    assignment = this.userRoleRepo.create({ user, role, org });
    return this.userRoleRepo.save(assignment);
  }

  async unassignRole(userId: string, orgId: string): Promise<{ deleted: boolean }> {
    const assignment = await this.userRoleRepo.findOne({
      where: { user: { id: userId }, org: { id: orgId } },
    });
    if (!assignment) throw new NotFoundException('Role assignment not found');
    await this.userRoleRepo.remove(assignment);
    return { deleted: true };
  }

  async getUsersInOrg(orgId: string): Promise<any[]> {
    const assignments = await this.userRoleRepo.find({
      where: { org: { id: orgId } },
      relations: ['user', 'role', 'org'],
    });

    return assignments.map((a) => ({
      id: a.id,
      userId: a.user.id,
      email: a.user.email,
      role: {
        id: a.role.id,
        name: a.role.name,
        permissions: a.role.permissions,
      },
      orgId: a.org.id,
    }));
  }

  getPermissions(): string[] {
    return Object.values(Permission);
  }
}
