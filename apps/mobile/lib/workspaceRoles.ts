/** Mobile workspace presentation follows active database grants, never identity
 * metadata, email, cached role names, or client-side role selection. Server
 * authorization remains independent (API guards and Supabase RLS).
 */
export type UserRole = "participant" | "creator" | "host" | "brand" | "merchant" | "agency" | "admin";
export const ALL_WORKSPACE_ROLES: UserRole[] = ["participant", "creator", "host", "brand", "merchant", "agency", "admin"];

export type WorkspaceRoleRow = { role: string; revoked_at: string | null };

function mapRole(role: string): UserRole {
  switch (role) {
    // Match the deployed database's canonical operator policy. The native
    // admin workspace has no moderator-only subpanel, so do not promote
    // moderation or legacy unrecognized names into this broad presentation.
    case "master_admin":
    case "admin": return "admin";
    case "creator": return "creator";
    case "host":
    case "organizer": return "host";
    case "brand":
    case "advertiser":
    case "sponsor": return "brand";
    case "merchant": return "merchant";
    case "agency": return "agency";
    default: return "participant";
  }
}

export function resolveMobileWorkspaceRoles(rows: readonly WorkspaceRoleRow[] | null | undefined): UserRole[] {
  // Reject incomplete/revoked records as well as filtered-query failures.
  const active = (rows ?? []).filter(row => row.revoked_at === null).map(row => row.role);
  if (active.includes("master_admin")) return [...ALL_WORKSPACE_ROLES];
  const granted = Array.from(new Set(active.map(mapRole)));
  if (!granted.includes("participant")) granted.unshift("participant");
  return granted;
}

export function resolveMobileActiveRole(roles: readonly UserRole[], savedRole: string | null | undefined): UserRole {
  return roles.find(role => role === savedRole) ?? roles[0] ?? "participant";
}
