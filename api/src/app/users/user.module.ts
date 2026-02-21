import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User, Organization, Role, UserRoleAssignment } from '@vrushali/data';
import { UserController } from './user.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User, Organization, Role, UserRoleAssignment])],
  controllers: [UserController],
})
export class UserModule {}
