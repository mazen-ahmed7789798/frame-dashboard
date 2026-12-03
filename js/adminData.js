import { getSupabase } from "./supabase.js";
import { getAdminData, getAdminUser } from "./adminApi.js";

async function getAccessToken() {
  const supabase = await getSupabase();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;

  const accessToken = data.session?.access_token;
  if (!accessToken) throw new Error("Your admin session has expired. Sign in again.");
  return accessToken;
}

export async function fetchAdminData(resource, options) {
  return getAdminData(await getAccessToken(), resource, options);
}

export async function fetchAdminUser(userId) {
  return getAdminUser(await getAccessToken(), userId);
}
