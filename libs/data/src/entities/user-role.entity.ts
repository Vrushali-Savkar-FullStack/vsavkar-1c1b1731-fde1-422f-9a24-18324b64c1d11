import { Entity, PrimaryGeneratedColumn, ManyToOne, Unique } from 'typeorm';

@Entity()
@Unique(['user', 'org'])
export class UserRoleAssignment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne('User', (u: any) => u.userRoles, { onDelete: 'CASCADE' })
  user: any;

  @ManyToOne('Role', (r: any) => r.userRoles, { eager: true, onDelete: 'CASCADE' })
  role: any;

  @ManyToOne('Organization', { onDelete: 'CASCADE' })
  org: any;
}
