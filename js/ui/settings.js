import { state, persistState } from "../state.js";
import { el } from "../utils/dom.js";
import { t } from "../utils/i18n.js";

export function showSettings(container, callbacks) {
  const page = el("div", { className: "content-page settings-page" });
  const header = el("div", { className: "page-heading" });
  header.append(el("div", {}, [
    el("div", { className: "eyebrow", text: "FRAME / PREFERENCES" }),
    el("h1", { text: t("settings") }),
    el("p", { text: t("settingsSubtitle") }),
  ]));
  page.append(header);
  const section = el("section", { className: "settings-card" });
  section.append(el("h2", { text: t("appearance") }), el("p", { className: "muted", text: t("themeDescription") }));
  const theme = el("select", { className: "field", "aria-label": "Theme" });
  [["dark", t("themeDark")], ["light", t("themeLight")], ["system", t("themeSystem")]].forEach(([value, label]) => theme.append(el("option", { value, text: label })));
  theme.value = state.theme;
  theme.addEventListener("change", () => {
    state.theme = theme.value;
    document.documentElement.dataset.theme = state.theme;
    persistState();
  });
  section.append(theme);
  const languageRow = el("div", { className: "settings-row" });
  languageRow.append(el("div", {}, [el("strong", { text: t("language") }), el("p", { className: "muted", text: t("languageDescription") })]));
  const language = el("select", { className: "field", "aria-label": "Language" });
  [["en", "English"], ["ar", "العربية"]].forEach(([value, label]) => language.append(el("option", { value, text: label })));
  language.value = state.locale;
  language.addEventListener("change", () => { state.locale = language.value; persistState(); callbacks.onLanguageChange(); });
  languageRow.append(language);
  section.append(languageRow);
  const service = el("section", { className: "settings-card" });
  service.append(el("h2", { text: t("aiService") }), el("p", { className: "muted", text: t("aiServiceDescription") }));
  page.append(section, service);
  container.replaceChildren(page);
}
