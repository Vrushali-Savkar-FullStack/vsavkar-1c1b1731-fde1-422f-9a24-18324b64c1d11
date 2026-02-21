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
import { TaskService } from './task.service';
import { CreateTaskDto, UpdateTaskDto } from '@vrushali/data';
import { JwtAuthGuard, RolesGuard, Roles, CurrentUser } from '@vrushali/auth';

interface ReqUser {
  id: string;
  orgId: string;
  role: string;
  permissions: string[];
}

@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Post()
  @Roles('create')
  create(
    @Body() dto: CreateTaskDto,
    @CurrentUser() user: ReqUser,
  ) {
    return this.taskService.create(dto, user);
  }

  @Get()
  @Roles('read')
  findAll(
    @CurrentUser() user: ReqUser,
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('sort') sort?: string,
    @Query('order') order?: 'ASC' | 'DESC',
  ) {
    return this.taskService.findAll(user, { status, category, sort, order });
  }

  @Get(':id')
  @Roles('read')
  findOne(
    @Param('id') id: string,
    @CurrentUser() user: ReqUser,
  ) {
    return this.taskService.findOne(id, user);
  }

  @Put(':id')
  @Roles('update')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() user: ReqUser,
  ) {
    return this.taskService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('delete')
  remove(
    @Param('id') id: string,
    @CurrentUser() user: ReqUser,
  ) {
    return this.taskService.remove(id, user);
  }

  @Put('reorder/batch')
  @Roles('reorder')
  reorder(
    @Body('taskIds') taskIds: string[],
    @CurrentUser() user: ReqUser,
  ) {
    return this.taskService.reorder(taskIds, user);
  }
}
