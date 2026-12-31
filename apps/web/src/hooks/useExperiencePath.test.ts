import { describe, expect, it } from "vitest";
import { experiencePathFor } from "./useExperiencePath";

describe("experiencePathFor", () => {
  it("keeps the preview role on live-loop hops", () => {
    expect(experiencePathFor("/app-preview", "?role=creator", "/earn")).toBe("/app-preview/earn?role=creator");
    expect(experiencePathFor("/app-preview", "?role=brand", "/stock")).toBe("/app-preview/stock?role=brand");
    expect(experiencePathFor("/app-preview", "?role=merchant", "/give?offer=9")).toBe(
      "/app-preview/give?offer=9&role=merchant",
    );
  });

  it("forwards the role onto setup screens that are not preview-wrapped", () => {
    expect(experiencePathFor("/app-preview", "?role=merchant", "/dashboard/venues/add")).toBe(
      "/dashboard/venues/add?role=merchant",
    );
    expect(experiencePathFor("/app-preview", "?role=brand", "/create/campaign")).toBe(
      "/create/campaign?role=brand",
    );
    expect(experiencePathFor("/app-preview", "?role=creator", "/content-drops")).toBe(
      "/content-drops?role=creator",
    );
  });

  it("keeps world invitation hops inside preview", () => {
    expect(experiencePathFor("/app-preview/progress", "", "/crews")).toBe("/app-preview/crews");
    expect(experiencePathFor("/app-preview/progress", "", "/guilds")).toBe("/app-preview/guilds");
    expect(experiencePathFor("/app-preview", "?role=participant", "/progress")).toBe(
      "/app-preview/progress?role=participant",
    );
  });

  it("does not loop explicit Studio links back into the preview home", () => {
    expect(experiencePathFor("/app-preview", "?role=agency", "/dashboard?view=studio&tab=clients")).toBe("/dashboard?view=studio&tab=clients&role=agency");
    expect(experiencePathFor("/app-preview", "?role=host", "/dashboard")).toBe("/app-preview?role=host");
  });

  it("does not rewrite paths outside preview", () => {
    expect(experiencePathFor("/dashboard", "?role=merchant", "/earn")).toBe("/earn");
  });
});
