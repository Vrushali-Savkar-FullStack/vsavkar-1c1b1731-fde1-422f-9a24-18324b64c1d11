import {
  Injectable,
  Inject,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, Organization, Role, UserRoleAssignment, Permission } from '@vrushali/data';
import { JwtPayload } from '@vrushali/auth';
import { LoginDto, RegisterDto } from '@vrushali/data';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(UserRoleAssignment)
    private readonly userRoleRepo: Repository<UserRoleAssignment>,
    @Inject(JwtService)
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.userRepo.findOne({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const orgName = dto.email.split('@')[1]?.split('.')[0] || 'My Organization';
    const org = this.orgRepo.create({ name: orgName.charAt(0).toUpperCase() + orgName.slice(1) });
    await this.orgRepo.save(org);

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({
      email: dto.email,
      passwordHash,
      org,
    });
    const saved = await this.userRepo.save(user);

    let ownerRole = await this.roleRepo.findOne({ where: { name: 'OWNER' } });
    if (!ownerRole) {
      ownerRole = this.roleRepo.create({
        name: 'OWNER',
        description: 'Full access owner role',
        permissions: Object.values(Permission),
      });
      ownerRole = await this.roleRepo.save(ownerRole);
    }

    const assignment = this.userRoleRepo.create({
      user: saved,
      role: ownerRole,
      org,
    });
    await this.userRoleRepo.save(assignment);

    const userWithRoles = await this.userRepo.findOne({
      where: { id: saved.id },
      relations: ['org', 'userRoles', 'userRoles.role'],
    });

    return this.buildTokenResponse(userWithRoles!);
  }

  async login(dto: LoginDto) {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .leftJoinAndSelect('user.org', 'org')
      .leftJoinAndSelect('user.userRoles', 'userRoles')
      .leftJoinAndSelect('userRoles.role', 'role')
      .where('user.email = :email', { email: dto.email })
      .getOne();
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.buildTokenResponse(user);
  }

  async getProfile(userId: string) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['org', 'userRoles', 'userRoles.role'],
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const { passwordHash, ...result } = user;
    const roleAssignment = user.userRoles?.[0];
    return {
      ...result,
      role: roleAssignment?.role?.name || 'USER',
      permissions: roleAssignment?.role?.permissions || [],
    };
  }

  private buildTokenResponse(user: User) {
    const roleAssignment = user.userRoles?.[0];
    const roleName = roleAssignment?.role?.name || 'USER';
    const permissions: string[] = roleAssignment?.role?.permissions || [];

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: roleName,
      permissions,
      orgId: user.org?.id,
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        role: roleName,
        permissions,
        orgId: user.org?.id,
      },
    };
  }
}
