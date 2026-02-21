import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '@vrushali/data';

@Injectable()
export class OrgAccessGuard implements CanActivate {
  constructor(
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException('No user found in request');
    }

    const targetOrgId =
      request.body?.organizationId ||
      request.query?.organizationId ||
      request.params?.orgId;

    // If no target org specified, allow (will be scoped later in service)
    if (!targetOrgId) {
      return true;
    }

    if (targetOrgId === user.orgId) {
      return true;
    }

    if (user.role === 'OWNER') {
      const childOrg = await this.orgRepo.findOne({
        where: { id: targetOrgId },
        relations: ['parentOrg'],
      });
      if (childOrg?.parentOrg?.id === user.orgId) {
        return true;
      }
    }

    throw new ForbiddenException('You do not have access to this organization');
  }
}
