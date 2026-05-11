export type AppRole = "ADMIN" | "MANAGER" | "VIEWER";

const hierarchy: Record<AppRole, number> = {
  ADMIN: 3,
  MANAGER: 2,
  VIEWER: 1,
};

export function canAccess(required: AppRole, current: AppRole): boolean {
  return hierarchy[current] >= hierarchy[required];
}

export function canMutate(current: AppRole): boolean {
  return current === "ADMIN" || current === "MANAGER";
}

export function isAdmin(current: AppRole): boolean {
  return current === "ADMIN";
}

export function formatRoleLabel(role: AppRole): string {
  if (role === "MANAGER") return "HOD";
  return role;
}
