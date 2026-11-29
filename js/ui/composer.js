import { el } from "../utils/dom.js";
import { t } from "../utils/i18n.js";

export function createComposer({ onSend, onStop }) {
  const wrap = el("div", { className: "composer-wrap" });
  const form = el("form", { className: "composer" });
  const textarea = el("textarea", { rows: "1", dir: "auto", placeholder: t("placeholder"), "aria-label": t("placeholder") });
  const send = el("button", { className: "composer-send", type: "submit", "aria-label": t("send"), title: t("send"), text: "↑" });
  const hint = el("div", { className: "composer-hint" });
  hint.append(el("span", { text: "Enter to send · Shift + Enter for a new line" }), el("span", { text: "Frame AI" }));
  const resize = () => {
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 190)}px`;
  };
  textarea.addEventListener("input", resize);
  textarea.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = textarea.value.trim();
    if (!value) return;
    textarea.value = "";
    resize();
    onSend(value);
  });
  send.addEventListener("click", (event) => {
    if (send.dataset.mode === "stop") {
      event.preventDefault();
      onStop();
    }
  });
  form.append(textarea, send);
  wrap.append(form, hint);
  return {
    element: wrap,
    focus: () => textarea.focus(),
    setBusy(busy) {
      send.dataset.mode = busy ? "stop" : "send";
      send.classList.toggle("is-stop", busy);
      send.textContent = busy ? "■" : "↑";
      send.setAttribute("aria-label", busy ? t("stop") : t("send"));
      send.title = busy ? t("stop") : t("send");
      send.type = busy ? "button" : "submit";
      textarea.disabled = busy;
    },
  };
}
