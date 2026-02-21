import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * Require the given permission(s). The RolesGuard checks the user's
 * JWT `permissions` array for at least one match.
 */
export const Roles = (...permissions: string[]) => SetMetadata(ROLES_KEY, permissions);

/** Alias for Roles – reads more naturally when specifying permission strings. */
export const RequirePermissions = Roles;
