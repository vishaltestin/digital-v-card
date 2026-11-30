/**
 * Role-based access control for company workspaces.
 * ADMIN       — everything, including branding, team and audit log.
 * HR_MANAGER  — manage departments, employees, imports and QR cards.
 * VIEWER      — read-only access, may download QR assets.
 */
export const ROLES = ["ADMIN", "HR_MANAGER", "VIEWER"] as const
export type Role = (typeof ROLES)[number]

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Company Admin",
  HR_MANAGER: "HR Manager",
  VIEWER: "Viewer",
}

export const PERMISSIONS = {
  "workspace:view": ["ADMIN", "HR_MANAGER", "VIEWER"],
  "qr:download": ["ADMIN", "HR_MANAGER", "VIEWER"],
  "department:write": ["ADMIN", "HR_MANAGER"],
  "employee:write": ["ADMIN", "HR_MANAGER"],
  "employee:import": ["ADMIN", "HR_MANAGER"],
  "employee:export": ["ADMIN", "HR_MANAGER"],
  "company:update": ["ADMIN"],
  "team:manage": ["ADMIN"],
  "audit:read": ["ADMIN"],
} as const satisfies Record<string, readonly Role[]>

export type Permission = keyof typeof PERMISSIONS

export function can(
  role: Role | null | undefined,
  permission: Permission
): boolean {
  if (!role) return false
  return (PERMISSIONS[permission] as readonly Role[]).includes(role)
}

export class ForbiddenError extends Error {
  constructor(permission: Permission) {
    super(`You do not have permission to perform this action (${permission}).`)
    this.name = "ForbiddenError"
  }
}

export function assertCan(
  role: Role | null | undefined,
  permission: Permission
): void {
  if (!can(role, permission)) throw new ForbiddenError(permission)
}
