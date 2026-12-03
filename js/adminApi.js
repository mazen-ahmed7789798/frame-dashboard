import { config } from "./config.js";

export function hasSuperAdminRole(user) {
  return user?.app_metadata?.role === "super_admin";
}

export async function verifyAdminAccess(accessToken) {
  const response = await fetch(`${config.API_BASE_URL}/admin/me`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401) {
    return { authorized: false, reason: "unauthenticated" };
  }
  if (response.status === 403) {
    return { authorized: false, reason: "denied" };
  }
  if (!response.ok) {
    return { authorized: false, reason: "unavailable" };
  }

  let profile;
  try {
    profile = await response.json();
  } catch {
    return { authorized: false, reason: "unavailable" };
  }

  if (!profile || typeof profile !== "object" || Array.isArray(profile) || Object.keys(profile).length === 0) {
    return { authorized: false, reason: "denied" };
  }
  return { authorized: true, profile };
}
