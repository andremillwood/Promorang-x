import { vi, afterEach, describe, expect, it } from "vitest";
import {
  authPathForReturn,
  consumePostAuthNext,
  defaultPostAuthPath,
  isCommercialNext,
  peekPostAuthNext,
  persistPostAuthNext,
  POST_AUTH_NEXT_KEY,
  resolvePostAuthPath,
  roleFromNext,
  sanitizePostAuthNext,
} from "./post-auth-next";

describe("post-auth-next", () => {
  it("keeps same-origin next paths and drops open redirects", () => {
    expect(sanitizePostAuthNext("/propose/new?from=moment")).toBe("/propose/new?from=moment");
    expect(sanitizePostAuthNext("//evil.example")).toBeNull();
    expect(sanitizePostAuthNext("https://evil.example")).toBeNull();
    expect(sanitizePostAuthNext("/auth")).toBeNull();
  });

  it("recognizes host and commercial return paths", () => {
    expect(isCommercialNext("/propose/new?from=moment")).toBe(true);
    expect(isCommercialNext("/discover/moments")).toBe(false);
    expect(roleFromNext("/propose/new?from=moment")).toBe("host");
    expect(roleFromNext("/propose?audience=brand")).toBe("brand");
    expect(roleFromNext("/propose/new?from=sponsor")).toBe("brand");
    expect(roleFromNext("/for-creators")).toBe("creator");
    expect(roleFromNext("/for-merchants")).toBe("merchant");
    expect(roleFromNext("/for-brands")).toBe("brand");
    expect(roleFromNext("/for-agencies")).toBe("agency");
    expect(roleFromNext("/business/start?role=agency")).toBe("agency");
    expect(roleFromNext("/stock")).toBe("merchant");
    expect(roleFromNext("/create/moment")).toBe("host");
    expect(roleFromNext("/create/campaign")).toBe("brand");
    expect(roleFromNext("/free/sponsor")).toBe("brand");
    expect(roleFromNext("/create/campaign?from=sponsor")).toBe("brand");
  });

  it("returns hosts to the proposal they started, not the member home", () => {
    expect(resolvePostAuthPath({
      requestedNext: "/propose/new?from=moment",
      role: "admin",
    })).toBe("/propose/new?from=moment");
  });

  it("lands each role in its correct default workspace", () => {
    expect(defaultPostAuthPath("host")).toBe("/dashboard?view=studio");
    expect(defaultPostAuthPath("creator")).toBe("/dashboard?view=studio");
    expect(defaultPostAuthPath("merchant")).toBe("/dashboard?view=studio");
    expect(defaultPostAuthPath("brand")).toBe("/dashboard?view=studio");
    expect(defaultPostAuthPath("agency")).toBe("/dashboard?view=studio");
    expect(defaultPostAuthPath("promoter")).toBe("/promopush/promoter");
    expect(defaultPostAuthPath("marketing")).toBe("/promopush");
    expect(defaultPostAuthPath("admin")).toBe("/admin?tab=command");
    expect(defaultPostAuthPath("participant")).toBe("/home");
  });

  it("builds an auth URL that keeps the host return path", () => {
    expect(authPathForReturn("/propose/new?from=moment")).toBe(
      "/auth?next=%2Fpropose%2Fnew%3Ffrom%3Dmoment&role=host",
    );
  });

  it("builds an auth URL that keeps a brand on the sponsor brief path", () => {
    expect(authPathForReturn("/propose/new?from=sponsor&audience=brand")).toBe(
      "/auth?next=%2Fpropose%2Fnew%3Ffrom%3Dsponsor%26audience%3Dbrand&role=brand",
    );
  });

  it("keeps AftrHrs claim returns across a new tab via localStorage", () => {
    persistPostAuthNext("/aftrhrs?claim=1");
    expect(sessionStorage.getItem(POST_AUTH_NEXT_KEY)).toBe("/aftrhrs?claim=1");
    expect(localStorage.getItem(POST_AUTH_NEXT_KEY)).toBe("/aftrhrs?claim=1");
    sessionStorage.removeItem(POST_AUTH_NEXT_KEY);
    expect(peekPostAuthNext()).toBe("/aftrhrs?claim=1");
    expect(consumePostAuthNext()).toBe("/aftrhrs?claim=1");
    expect(peekPostAuthNext()).toBeNull();
  });
});

afterEach(() => {
  sessionStorage.removeItem(POST_AUTH_NEXT_KEY);
  localStorage.removeItem(POST_AUTH_NEXT_KEY);
});

describe("invitation continuity", () => {
  it.each(["sessionStorage", "localStorage"] as const)("resumes with %s unavailable", (key) => {
    const blocked = vi.spyOn(window, key, "get").mockImplementation(() => { throw new DOMException("Denied"); });
    try {
      persistPostAuthNext("/moments/kingston?invite=crew#tickets");
      expect(consumePostAuthNext()).toBe("/moments/kingston?invite=crew#tickets");
      expect(peekPostAuthNext()).toBeNull();
    } finally {
      blocked.mockRestore();
    }
  });

  it("preserves a different tab's pending invitation", () => {
    persistPostAuthNext("/moments/first");
    localStorage.setItem(POST_AUTH_NEXT_KEY, "/moments/second");
    expect(consumePostAuthNext()).toBe("/moments/first");
    expect(localStorage.getItem(POST_AUTH_NEXT_KEY)).toBe("/moments/second");
  });
});
