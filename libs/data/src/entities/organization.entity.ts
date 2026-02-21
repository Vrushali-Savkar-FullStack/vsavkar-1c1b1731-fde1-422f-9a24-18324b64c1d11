import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';

@Entity()
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  name: string;

  @ManyToOne(() => Organization, (org) => org.children, { nullable: true })
  parentOrg: Organization;

  @OneToMany(() => Organization, (org) => org.parentOrg)
  children: Organization[];

  @OneToMany('User', (user: any) => user.org)
  users: any[];

  @OneToMany('Task', (task: any) => task.org)
  tasks: any[];
}
