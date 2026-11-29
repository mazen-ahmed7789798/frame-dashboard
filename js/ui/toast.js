import { el } from "../utils/dom.js";

export function toast(message, kind = "info") {
  const region = document.getElementById("toast-region");
  const item = el("div", { className: "toast", "data-kind": kind, role: "status", text: message });
  region.append(item);
  setTimeout(() => item.remove(), 3600);
}
