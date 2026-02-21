import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RoleService } from './role.service';
import { CreateRoleDto, UpdateRoleDto, AssignRoleDto } from '@vrushali/data';
import { JwtAuthGuard, RolesGuard, Roles, CurrentUser } from '@vrushali/auth';

@Controller('roles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get()
  @Roles('manage_roles')
  findAll() {
    return this.roleService.findAll();
  }

  @Get('permissions')
  @Roles('manage_roles')
  getPermissions() {
    return this.roleService.getPermissions();
  }

  @Get('users')
  @Roles('manage_users')
  getUsersInOrg(@Query('orgId') orgId: string) {
    return this.roleService.getUsersInOrg(orgId);
  }

  @Get(':id')
  @Roles('manage_roles')
  findOne(@Param('id') id: string) {
    return this.roleService.findOne(id);
  }

  @Post()
  @Roles('manage_roles')
  create(@Body() dto: CreateRoleDto) {
    return this.roleService.create(dto);
  }

  @Put(':id')
  @Roles('manage_roles')
  update(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.roleService.update(id, dto);
  }

  @Delete(':id')
  @Roles('manage_roles')
  remove(@Param('id') id: string) {
    return this.roleService.remove(id);
  }

  @Post('assign')
  @Roles('manage_users')
  assignRole(@Body() dto: AssignRoleDto) {
    return this.roleService.assignRole(dto);
  }

  @Delete('assign/:userId/:orgId')
  @Roles('manage_users')
  unassignRole(
    @Param('userId') userId: string,
    @Param('orgId') orgId: string,
  ) {
    return this.roleService.unassignRole(userId, orgId);
  }
}
