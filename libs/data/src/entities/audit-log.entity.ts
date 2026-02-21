import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';

@Entity()
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  action!: string;

  @ManyToOne('User', (user: any) => user.auditLogs, { onDelete: 'SET NULL' })
  user!: any;

  @ManyToOne('Task', (task: any) => task.auditLogs, { onDelete: 'CASCADE' })
  task!: any;
  @CreateDateColumn()
  timestamp!: Date;
}
