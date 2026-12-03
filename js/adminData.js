import { getSupabase } from "./supabase.js";
import { getAdminData } from "./adminApi.js";

export async function fetchAdminData(resource, options) {
  const supabase = await getSupabase();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;

  const accessToken = data.session?.access_token;
  if (!accessToken) throw new Error("Your admin session has expired. Sign in again.");
  return getAdminData(accessToken, resource, options);
}
