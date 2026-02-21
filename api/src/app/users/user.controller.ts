import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  ForbiddenException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, Organization, Role, UserRoleAssignment } from '@vrushali/data';
import { JwtAuthGuard, RolesGuard, Roles, CurrentUser } from '@vrushali/auth';

interface ReqUser {
  id: string;
  orgId: string;
  role: string;
  permissions: string[];
}

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UserController {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(UserRoleAssignment)
    private readonly userRoleRepo: Repository<UserRoleAssignment>,
  ) {}

  private async getOrgIds(currentUser: ReqUser): Promise<string[]> {
    const orgIds = [currentUser.orgId];
    if (currentUser.role === 'OWNER') {
      const childOrgs = await this.orgRepo.find({
        where: { parentOrg: { id: currentUser.orgId } },
      });
      orgIds.push(...childOrgs.map((o) => o.id));
    }
    return orgIds;
  }

  private mapUser(u: User) {
    const assignment = u.userRoles?.[0];
    return {
      id: u.id,
      email: u.email,
      orgId: u.org?.id,
      orgName: u.org?.name,
      role: assignment?.role
        ? { id: assignment.role.id, name: assignment.role.name, permissions: assignment.role.permissions }
        : null,
    };
  }

  @Get()
  @Roles('read')
  async findAll(@CurrentUser() currentUser: ReqUser) {
    const orgIds = await this.getOrgIds(currentUser);

    const users = await this.userRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.org', 'org')
      .leftJoinAndSelect('user.userRoles', 'userRoles')
      .leftJoinAndSelect('userRoles.role', 'role')
      .where('org.id IN (:...orgIds)', { orgIds })
      .orderBy('user.email', 'ASC')
      .getMany();

    return users.map((u) => this.mapUser(u));
  }

  @Post()
  @Roles('manage_users')
  async create(
    @Body() body: { email: string; password: string; roleId?: string },
    @CurrentUser() currentUser: ReqUser,
  ) {
    const existing = await this.userRepo.findOne({ where: { email: body.email } });
    if (existing) throw new ConflictException('Email already registered');

    const org = await this.orgRepo.findOne({ where: { id: currentUser.orgId } });
    if (!org) throw new NotFoundException('Organization not found');

    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = this.userRepo.create({ email: body.email, passwordHash, org });
    const saved = await this.userRepo.save(user);

    // Assign role — default to USER if no roleId provided
    let role: Role | null = null;
    if (body.roleId) {
      role = await this.roleRepo.findOne({ where: { id: body.roleId } });
    }
    if (!role) {
      role = await this.roleRepo.findOne({ where: { name: 'USER' } });
    }
    if (role) {
      await this.userRoleRepo.save(this.userRoleRepo.create({ user: saved, role, org }));
    }

    const loaded = await this.userRepo.findOne({
      where: { id: saved.id },
      relations: ['org', 'userRoles', 'userRoles.role'],
    });
    return this.mapUser(loaded!);
  }

  @Delete(':id')
  @Roles('manage_users')
  async remove(
    @Param('id') userId: string,
    @CurrentUser() currentUser: ReqUser,
  ) {
    if (userId === currentUser.id) {
      throw new ForbiddenException('You cannot remove yourself');
    }

    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['org'],
    });
    if (!user) throw new NotFoundException('User not found');

    const orgIds = await this.getOrgIds(currentUser);
    if (!orgIds.includes(user.org?.id)) {
      throw new ForbiddenException('User does not belong to your organization');
    }

    await this.userRepo.remove(user);
    return { deleted: true };
  }
}
