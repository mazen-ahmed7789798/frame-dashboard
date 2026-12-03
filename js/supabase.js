import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

let clientPromise;

export function getSupabase() {
  if (!clientPromise) {
    clientPromise = fetch("/api/supabase-config")
      .then(async (response) => {
        let config;
        try {
          config = await response.json();
        } catch {
          throw new Error("Supabase configuration is unavailable. Run the app with `vercel dev`, not as a file.");
        }
        if (!response.ok) throw new Error(config.error || "Could not load Supabase configuration.");
        return createClient(config.url, config.publishableKey);
      });
  }
  return clientPromise;
}
