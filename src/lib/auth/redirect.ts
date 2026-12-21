// Pure helpers for sign-in redirects. Safe to use in client and server code.

export type Role = "owner" | "team_admin";

/** Where a user lands after sign-in when no page was requested. */
export function homeForRole(role: Role): string {
  return role === "team_admin" ? "/admin" : "/dashboard";
}

/**
 * Only same-site paths are allowed after sign-in ("/dashboard/inbox"). Reject
 * protocol-relative ("//evil.com"), backslashes, control characters and the
 * auth pages themselves, so the ?next= value can never bounce a user off site.
 */
export function safeNextPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return null;
  if (value === "/login" || value.startsWith("/login?") || value.startsWith("/auth/")) return null;
  if (value.length > 300) return null;
  return value;
}

/**
 * The page to open after sign-in: the requested page when it belongs to this
 * role's area, otherwise the role's home. Owners never land in /admin and team
 * admins never land in /dashboard.
 */
export function destinationForRole(role: Role, next?: unknown): string {
  const safe = safeNextPath(next);
  if (role === "team_admin") {
    if (safe && (safe === "/admin" || safe.startsWith("/admin/") || safe.startsWith("/admin?"))) {
      return safe;
    }
    return "/admin";
  }
  if (safe && (safe === "/dashboard" || safe.startsWith("/dashboard/") || safe.startsWith("/dashboard?"))) {
    return safe;
  }
  return "/dashboard";
}
