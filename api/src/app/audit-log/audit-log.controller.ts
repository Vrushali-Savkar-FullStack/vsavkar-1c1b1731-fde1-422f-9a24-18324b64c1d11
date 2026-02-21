import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditLogService } from './audit-log.service';
import { JwtAuthGuard, RolesGuard, Roles, CurrentUser } from '@vrushali/auth';

@Controller('audit-log')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  @Roles('view_audit_log')
  findAll(
    @CurrentUser() user: { orgId: string; role: string; permissions: string[] },
    @Query('taskId') taskId?: string,
    @Query('userId') userId?: string,
  ) {
    return this.auditLogService.findAll(user, { taskId, userId });
  }
}
