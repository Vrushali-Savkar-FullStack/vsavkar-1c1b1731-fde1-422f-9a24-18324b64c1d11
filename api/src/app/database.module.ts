import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User, Organization, Task, AuditLog, Role, UserRoleAssignment } from '@vrushali/data';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'sqlite' as const,
        database: config.get<string>('DB_DATABASE', 'db.sqlite'),
        entities: [User, Organization, Task, AuditLog, Role, UserRoleAssignment],
        synchronize: true,
        logging: config.get<string>('NODE_ENV') !== 'production',
      }),
    }),
  ],
})
export class DatabaseModule {}
