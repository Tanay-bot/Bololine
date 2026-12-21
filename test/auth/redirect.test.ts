import { describe, expect, it } from "vitest";
import { destinationForRole, homeForRole, safeNextPath } from "../../src/lib/auth/redirect";
import { normalizeEmail } from "../../src/lib/auth/validation";

describe("safeNextPath", () => {
  it("accepts same-site paths", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/dashboard/inbox?tab=1")).toBe("/dashboard/inbox?tab=1");
    expect(safeNextPath("/admin/businesses/new")).toBe("/admin/businesses/new");
  });

  it("rejects other sites, protocol tricks and auth pages", () => {
    expect(safeNextPath("https://evil.example")).toBeNull();
    expect(safeNextPath("//evil.example")).toBeNull();
    expect(safeNextPath("/\\evil.example")).toBeNull();
    expect(safeNextPath("dashboard")).toBeNull();
    expect(safeNextPath("/login")).toBeNull();
    expect(safeNextPath("/login?next=/dashboard")).toBeNull();
    expect(safeNextPath("/auth/callback")).toBeNull();
    expect(safeNextPath(null)).toBeNull();
    expect(safeNextPath(42)).toBeNull();
    expect(safeNextPath("/dashboard\nLocation: x")).toBeNull();
  });
});

describe("destinationForRole", () => {
  it("sends owners to /dashboard and admins to /admin by default", () => {
    expect(homeForRole("owner")).toBe("/dashboard");
    expect(homeForRole("team_admin")).toBe("/admin");
    expect(destinationForRole("owner")).toBe("/dashboard");
    expect(destinationForRole("team_admin")).toBe("/admin");
  });

  it("keeps a requested page inside the user's own area", () => {
    expect(destinationForRole("owner", "/dashboard/inbox")).toBe("/dashboard/inbox");
    expect(destinationForRole("team_admin", "/admin/leads")).toBe("/admin/leads");
  });

  it("never lets an owner into /admin or an admin into /dashboard", () => {
    expect(destinationForRole("owner", "/admin")).toBe("/dashboard");
    expect(destinationForRole("owner", "/admin/businesses/new")).toBe("/dashboard");
    expect(destinationForRole("team_admin", "/dashboard")).toBe("/admin");
    expect(destinationForRole("team_admin", "/dashboard/inbox")).toBe("/admin");
  });

  it("ignores unsafe next values", () => {
    expect(destinationForRole("owner", "//evil.example")).toBe("/dashboard");
    expect(destinationForRole("team_admin", "https://evil.example")).toBe("/admin");
  });
});

describe("normalizeEmail", () => {
  it("trims and lowercases valid emails", () => {
    expect(normalizeEmail("  Tanay@Example.COM ")).toBe("tanay@example.com");
  });

  it("rejects invalid input", () => {
    expect(normalizeEmail("")).toBeNull();
    expect(normalizeEmail("not-an-email")).toBeNull();
    expect(normalizeEmail("a@b")).toBeNull();
    expect(normalizeEmail(123)).toBeNull();
    expect(normalizeEmail(`${"a".repeat(250)}@example.com`)).toBeNull();
  });
});
