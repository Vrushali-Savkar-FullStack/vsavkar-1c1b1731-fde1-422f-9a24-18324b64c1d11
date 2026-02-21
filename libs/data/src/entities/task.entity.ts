import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';

export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

@Entity()
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  title: string;

  @Column({ type: 'varchar', nullable: true })
  description: string;

  @Column({
    type: 'simple-enum',
    enum: TaskStatus,
    default: TaskStatus.TODO,
  })
  status: TaskStatus;

  @ManyToOne('User', (user: any) => user.createdTasks, { onDelete: 'SET NULL' })
  createdBy: any;

  @ManyToOne('User', (user: any) => user.assignedTasks, { onDelete: 'SET NULL' })
  assignedTo: any;

  @Column({ type: 'varchar', nullable: true })
  category: string;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @ManyToOne('Organization', (org: any) => org.tasks, { onDelete: 'CASCADE' })
  org: any;

  @OneToMany('AuditLog', (log: any) => log.task)
  auditLogs: any[];
}