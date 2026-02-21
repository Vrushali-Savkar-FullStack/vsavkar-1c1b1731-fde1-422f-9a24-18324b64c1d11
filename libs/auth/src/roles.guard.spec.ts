import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  const createMockContext = (user: any): ExecutionContext => {
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
    return ctx;
  };

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('should allow access when no permissions are required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const ctx = createMockContext({ permissions: ['read'] });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should allow OWNER with manage_roles permission', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['manage_roles']);
    const ctx = createMockContext({
      permissions: ['create', 'read', 'update', 'delete', 'manage_users', 'manage_roles', 'view_audit_log', 'reorder'],
    });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should allow user with matching permission', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['read']);
    const ctx = createMockContext({ permissions: ['create', 'read', 'update'] });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should deny user missing required permission', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['manage_roles']);
    const ctx = createMockContext({ permissions: ['create', 'read', 'update'] });

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('should deny user with no permissions at all', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['read']);
    const ctx = createMockContext({ permissions: [] });

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('should throw ForbiddenException when no user in request', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['read']);
    const ctx = createMockContext(null);

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('should allow if user has at least one of multiple required permissions', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['manage_users', 'manage_roles']);
    const ctx = createMockContext({ permissions: ['manage_users'] });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('should deny if user has none of multiple required permissions', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['manage_users', 'manage_roles']);
    const ctx = createMockContext({ permissions: ['read', 'create'] });

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
