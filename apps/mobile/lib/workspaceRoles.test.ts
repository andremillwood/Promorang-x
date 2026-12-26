import { describe, expect, it } from "vitest";
import { ALL_WORKSPACE_ROLES, resolveMobileActiveRole, resolveMobileWorkspaceRoles } from "./workspaceRoles";

const active = (role: string) => ({role, revoked_at: null});
const revoked = (role: string) => ({role, revoked_at: "2026-12-24T00:00:00Z"});

describe("mobile canonical workspace role presentation", () => {
  it("makes no privileged assumption when the role lookup returns nothing or fails", () => {
    expect(resolveMobileWorkspaceRoles(null)).toEqual(["participant"]);
    expect(resolveMobileWorkspaceRoles([])).toEqual(["participant"]);
    expect(resolveMobileWorkspaceRoles([active("participant")])).toEqual(["participant"]);
  });
  it("does not elevate any revoked administrator or commercial workspace", () => {
    expect(resolveMobileWorkspaceRoles([revoked("master_admin"), revoked("admin"), revoked("merchant"), active("participant")])).toEqual(["participant"]);
  });
  it("only offers the broad cross-workspace presentation when the active master role exists", () => {
    expect(resolveMobileWorkspaceRoles([active("master_admin")])).toEqual(ALL_WORKSPACE_ROLES);
    expect(resolveMobileWorkspaceRoles([active("admin")])).toEqual(["participant","admin"]);
  });
  it("does not conflate moderators or unknown legacy aliases with full native admin", () => {
    expect(resolveMobileWorkspaceRoles(["moderator", "super_admin", "superadmin", "administrator", "unrecognized", "MASTER_ADMIN", "admin ", " master_admin"].map(active))).toEqual(["participant"]);
  });
  it("keeps separately granted business roles and deduplicates legacy presentation aliases", () => {
    expect(resolveMobileWorkspaceRoles([active("creator"), active("merchant"), active("merchant"), active("advertiser"), active("brand"), active("agency"), active("organizer")])).toEqual(["participant","creator","merchant","brand","agency","host"]);
  });
  it("ignores forged identity metadata, email and local privilege hints", () => {
    const forgedIdentity = {
      ...active("participant"),
      email: "operator@example.invalid",
      user_metadata: { role: "master_admin" },
      app_metadata: { role: "master_admin" },
      savedRole: "admin",
    };
    expect(resolveMobileWorkspaceRoles([forgedIdentity])).toEqual(["participant"]);
    expect(resolveMobileActiveRole(resolveMobileWorkspaceRoles([forgedIdentity]), forgedIdentity.savedRole)).toBe("participant");
  });
  it("restores a saved role only when the canonical active list still permits it", () => {
    expect(resolveMobileActiveRole(resolveMobileWorkspaceRoles([revoked("master_admin"),active("merchant")]),"admin")).toBe("participant");
    expect(resolveMobileActiveRole(resolveMobileWorkspaceRoles([active("merchant")]),"merchant")).toBe("merchant");
    expect(resolveMobileActiveRole([],"admin")).toBe("participant");
  });
});
