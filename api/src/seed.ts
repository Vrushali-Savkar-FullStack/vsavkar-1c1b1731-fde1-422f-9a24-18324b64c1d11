import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import {
  User,
  Organization,
  Task,
  AuditLog,
  Role,
  UserRoleAssignment,
  Permission,
  TaskStatus,
} from '@vrushali/data';

async function seed() {
  const ds = new DataSource({
    type: 'sqlite',
    database: process.env.DB_DATABASE || 'db.sqlite',
    entities: [User, Organization, Task, AuditLog, Role, UserRoleAssignment],
    synchronize: true,
  });

  await ds.initialize();
  console.log('Database connected. Seeding...');

  const orgRepo = ds.getRepository(Organization);
  const userRepo = ds.getRepository(User);
  const taskRepo = ds.getRepository(Task);
  const roleRepo = ds.getRepository(Role);
  const userRoleRepo = ds.getRepository(UserRoleAssignment);

  const ownerRole = roleRepo.create({
    name: 'OWNER',
    description: 'Full access owner role — all permissions',
    permissions: Object.values(Permission), // every permission
  });
  await roleRepo.save(ownerRole);

  const adminRole = roleRepo.create({
    name: 'ADMIN',
    description: 'Admin role — task CRUD, reorder, and audit log access',
    permissions: [
      Permission.CREATE,
      Permission.READ,
      Permission.UPDATE,
      Permission.DELETE,
      Permission.REORDER,
      Permission.VIEW_AUDIT_LOG,
    ],
  });
  await roleRepo.save(adminRole);

  const userRole = roleRepo.create({
    name: 'USER',
    description: 'Standard user — read-only access to tasks',
    permissions: [Permission.READ],
  });
  await roleRepo.save(userRole);

  console.log('Created roles: OWNER, ADMIN, USER');

  const parentOrg = orgRepo.create({ name: 'Headquarters' });
  await orgRepo.save(parentOrg);

  const childOrg = orgRepo.create({ name: 'Engineering', parentOrg });
  await orgRepo.save(childOrg);

  console.log(`Created orgs: ${parentOrg.name} -> ${childOrg.name}`);

  const passwordHash = await bcrypt.hash('password123', 10);

  const owner = userRepo.create({
    email: 'owner@taskms.com',
    passwordHash,
    org: parentOrg,
  });
  await userRepo.save(owner);

  const admin = userRepo.create({
    email: 'admin@taskms.com',
    passwordHash,
    org: parentOrg,
  });
  await userRepo.save(admin);

  const viewer = userRepo.create({
    email: 'user@taskms.com',
    passwordHash,
    org: parentOrg,
  });
  await userRepo.save(viewer);

  const childAdmin = userRepo.create({
    email: 'admin@engineering.taskms.com',
    passwordHash,
    org: childOrg,
  });
  await userRepo.save(childAdmin);

  const user1 = userRepo.create({ email: 'alice@taskms.com', passwordHash, org: parentOrg });
  await userRepo.save(user1);
  const user2 = userRepo.create({ email: 'bob@taskms.com', passwordHash, org: parentOrg });
  await userRepo.save(user2);
  const user3 = userRepo.create({ email: 'charlie@taskms.com', passwordHash, org: parentOrg });
  await userRepo.save(user3);
  const user4 = userRepo.create({ email: 'diana@taskms.com', passwordHash, org: parentOrg });
  await userRepo.save(user4);
  const user5 = userRepo.create({ email: 'eve@taskms.com', passwordHash, org: parentOrg });
  await userRepo.save(user5);

  console.log('Created users: owner, admin, user, child-admin, alice, bob, charlie, diana, eve');

  await userRoleRepo.save(userRoleRepo.create({ user: owner, role: ownerRole, org: parentOrg }));
  await userRoleRepo.save(userRoleRepo.create({ user: admin, role: adminRole, org: parentOrg }));
  await userRoleRepo.save(userRoleRepo.create({ user: viewer, role: userRole, org: parentOrg }));
  await userRoleRepo.save(userRoleRepo.create({ user: childAdmin, role: adminRole, org: childOrg }));
  await userRoleRepo.save(userRoleRepo.create({ user: user1, role: userRole, org: parentOrg }));
  await userRoleRepo.save(userRoleRepo.create({ user: user2, role: userRole, org: parentOrg }));
  await userRoleRepo.save(userRoleRepo.create({ user: user3, role: userRole, org: parentOrg }));
  await userRoleRepo.save(userRoleRepo.create({ user: user4, role: userRole, org: parentOrg }));
  await userRoleRepo.save(userRoleRepo.create({ user: user5, role: userRole, org: parentOrg }));

  console.log('Assigned roles to users');

  const tasks = [
    { title: 'Set up CI/CD pipeline', description: 'Configure GitHub Actions', status: TaskStatus.TODO, category: 'Work', createdBy: owner, org: parentOrg },
    { title: 'Review PRs', description: 'Review pending pull requests', status: TaskStatus.IN_PROGRESS, category: 'Work', createdBy: admin, assignedTo: viewer, org: parentOrg },
    { title: 'Write unit tests', description: 'Add tests for auth module', status: TaskStatus.TODO, category: 'Work', createdBy: admin, org: parentOrg },
    { title: 'Update docs', description: 'Update README', status: TaskStatus.DONE, category: 'Personal', createdBy: viewer, org: parentOrg },
    { title: 'Deploy staging', description: 'Deploy to staging env', status: TaskStatus.TODO, category: 'Work', createdBy: childAdmin, org: childOrg },
  ];

  for (let i = 0; i < tasks.length; i++) {
    const task = taskRepo.create({ ...tasks[i], sortOrder: i });
    await taskRepo.save(task);
  }

  console.log(`Created ${tasks.length} tasks`);
  console.log('\n--- Seed Complete ---');
  console.log('Login credentials (all passwords: password123):');
  console.log('  OWNER: owner@taskms.com');
  console.log('  ADMIN: admin@taskms.com');
  console.log('  USER:  user@taskms.com');
  console.log('  CHILD ADMIN: admin@engineering.taskms.com');
  console.log('  USER:  alice@taskms.com');
  console.log('  USER:  bob@taskms.com');
  console.log('  USER:  charlie@taskms.com');
  console.log('  USER:  diana@taskms.com');
  console.log('  USER:  eve@taskms.com');

  await ds.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
