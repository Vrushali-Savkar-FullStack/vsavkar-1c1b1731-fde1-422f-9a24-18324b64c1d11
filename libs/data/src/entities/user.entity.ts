import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { Exclude } from 'class-transformer';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', unique: true })
  email: string;

  @Column({ type: 'varchar', select: false })
  @Exclude()
  passwordHash: string;

  @ManyToOne('Organization', (org: any) => org.users, { onDelete: 'CASCADE' })
  org: any;

  @OneToMany('UserRoleAssignment', (ur: any) => ur.user, { eager: true })
  userRoles: any[];

  @OneToMany('Task', (task: any) => task.createdBy)
  createdTasks: any[];

  @OneToMany('Task', (task: any) => task.assignedTo)
  assignedTasks: any[];

  @OneToMany('AuditLog', (log: any) => log.user)
  auditLogs: any[];
}
