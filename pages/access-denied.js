import { getSupabase } from "../js/supabase.js";

const params = new URLSearchParams(window.location.search);
const message = document.getElementById("access-message");
const retryButton = document.getElementById("retry-access");
const signOutButton = document.getElementById("sign-out");

switch (params.get("reason")) {
  case "unauthenticated":
    message.textContent = "Your sign-in could not be verified. Sign out and sign in again.";
    break;
  case "unavailable":
    message.textContent = "We couldn't verify admin access. The API or authentication service may be unavailable. Try again in a moment.";
    break;
  default:
    message.textContent = "Your account is signed in, but it doesn't have access to the admin dashboard.";
}

retryButton.addEventListener("click", () => {
  window.location.replace("../index.html");
});

signOutButton.addEventListener("click", async () => {
  signOutButton.disabled = true;
  message.textContent = "";
  try {
    const supabase = await getSupabase();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    window.location.replace("./login.html");
  } catch (error) {
    message.textContent = error.message || "Could not sign out.";
    signOutButton.disabled = false;
  }
});
