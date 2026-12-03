import { getSupabase } from "../js/supabase.js";

const form = document.getElementById("login-form");
const emailInput = document.getElementById("login-email");
const submitButton = form.querySelector('button[type="submit"]');
const status = document.getElementById("login-status");

getSupabase()
  .then((supabase) => supabase.auth.getSession())
  .then(({ data, error }) => {
    if (error) throw error;
    if (data.session) window.location.replace("../index.html");
  })
  .catch((error) => {
    status.textContent = error.message || "Could not connect to Supabase.";
  });

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  status.textContent = "";

  try {
    const supabase = await getSupabase();
    const { error } = await supabase.auth.signInWithOtp({
      email: emailInput.value.trim(),
      options: {
        emailRedirectTo: new URL("../index.html", window.location.href).href,
        shouldCreateUser: false,
      },
    });
    if (error) throw error;
    status.textContent = "Check your email for a sign-in link.";
  } catch (error) {
    status.textContent = error.message || "Could not send the sign-in link.";
  } finally {
    submitButton.disabled = false;
  }
});
