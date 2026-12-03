import { getSupabase } from "../js/supabase.js";

const emailForm = document.getElementById("email-form");
const codeForm = document.getElementById("code-form");
const emailInput = document.getElementById("login-email");
const codeInput = document.getElementById("login-code");
const sendCodeButton = document.getElementById("send-code");
const verifyCodeButton = document.getElementById("verify-code");
const resendCodeButton = document.getElementById("resend-code");
const changeEmailButton = document.getElementById("change-email");
const codeInstruction = document.getElementById("code-instruction");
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

async function sendCode(button) {
  button.disabled = true;
  status.textContent = "";
  try {
    const supabase = await getSupabase();
    const { error } = await supabase.auth.signInWithOtp({
      email: emailInput.value.trim(),
      options: { shouldCreateUser: false },
    });
    if (error) throw error;
    codeInstruction.textContent = `Enter the verification code sent to ${emailInput.value.trim()}.`;
    emailForm.hidden = true;
    codeForm.hidden = false;
    codeInput.value = "";
    codeInput.focus();
    status.textContent = "We sent you a verification code.";
  } catch (error) {
    status.textContent = error.message || "Could not send the verification code.";
  } finally {
    button.disabled = false;
  }
}

emailForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  await sendCode(sendCodeButton);
});

codeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  verifyCodeButton.disabled = true;
  status.textContent = "";
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase.auth.verifyOtp({
      email: emailInput.value.trim(),
      token: codeInput.value.trim(),
      type: "email",
    });
    if (error) throw error;
    if (!data.session) throw new Error("The code was accepted but no sign-in session was created.");
    window.location.replace("../index.html");
  } catch (error) {
    status.textContent = error.message || "Could not verify the code.";
  } finally {
    verifyCodeButton.disabled = false;
  }
});

resendCodeButton.addEventListener("click", () => sendCode(resendCodeButton));
changeEmailButton.addEventListener("click", () => {
  codeForm.hidden = true;
  emailForm.hidden = false;
  codeInput.value = "";
  status.textContent = "";
  emailInput.focus();
});
