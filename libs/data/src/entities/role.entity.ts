import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';

export enum Permission {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  MANAGE_USERS = 'manage_users',
  MANAGE_ROLES = 'manage_roles',
  VIEW_AUDIT_LOG = 'view_audit_log',
  REORDER = 'reorder',
}

@Entity()
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', unique: true })
  name: string;

  @Column({ type: 'varchar', nullable: true })
  description: string;

  @Column({ type: 'simple-json' })
  permissions: Permission[];

  @OneToMany('UserRoleAssignment', (ur: any) => ur.role)
  userRoles: any[];
}
