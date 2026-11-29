import { state, persistState } from "../state.js";
import { el } from "../utils/dom.js";
import { formatNumber } from "../utils/format.js";
import { getDemoSchema } from "../agent/demoAgent.js";
import { createDataTable } from "./table.js";
import { t } from "../utils/i18n.js";
import { renderMarkdown } from "./markdown.js";

const demoMetrics = [
  ["totalUsers", 1284, "profiles"], ["newUsers", 86, "profiles"],
  ["searches24h", 642, "searches"], ["topSearch", "lofi focus", "searches"],
  ["activeUsers", 318, "profiles"],
];

function redactMetric(value) {
  if (typeof value !== "string") return value;
  const clean = value.replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted email]");
  return /^\d{4}-\d{2}-\d{2}/.test(clean) || /\b\d{1,2}:\d{2}\b/.test(clean)
    ? clean
    : clean.replace(/\+?\d[\d\s().-]{7,}\d/g, "[redacted phone]");
}

export async function showOverview(container) {
  container.replaceChildren();
  const page = el("div", { className: "content-page" });
  const header = el("div", { className: "page-heading" });
  const title = el("div");
  title.append(el("div", { className: "eyebrow", text: "FRAME / OVERVIEW" }), el("h1", { text: t("overview") }), el("p", { text: t("overviewSubtitle") }));
  header.append(title);
  page.append(header);
  const grid = el("div", { className: "kpi-grid" });
  grid.replaceChildren(...Array.from({ length: 5 }, () => el("div", { className: "skeleton" })));
  page.append(grid);
  const activity = el("section", { className: "overview-section" });
  activity.append(el("div", { className: "section-title", text: t("pinnedInsights") }));
  page.append(activity);
  container.append(page);
  try {
    const metrics = demoMetrics.map(([label, value, table]) => ({ label: t(label), value, available: true, table }));
    const rows = state.pinnedAnswers;
    if (!state.schema) state.schema = getDemoSchema();
    const tableNames = new Set((state.schema?.tables || []).map((table) => table.name));
    metrics.forEach((metric) => {
      if (metric.table && !tableNames.has(metric.table)) metric.available = false;
    });
    grid.replaceChildren(...metrics.map((metric) => {
      const card = el("article", { className: "kpi-card" });
      card.append(el("div", { className: "kpi-label", text: metric.label }));
      card.append(el("div", { className: `kpi-value${metric.available === false ? " unavailable" : ""}`, text: metric.available === false ? "—" : typeof metric.value === "number" ? formatNumber(metric.value) : redactMetric(metric.value) || "—" }));
      if (metric.available === false) card.append(el("div", { className: "kpi-note", text: "Not available in this schema" }));
      return card;
    }));
    if (!rows.length) activity.append(el("div", { className: "empty-state", text: t("pinHint") }));
    else rows.slice(0, 5).forEach((item) => {
      const card = el("article", { className: "pinned-card" });
      const header = el("div", { className: "pinned-card-header" });
      const answer = el("div", { className: "message-content" });
      answer.innerHTML = renderMarkdown(item.text);
      const remove = el("button", {
        className: "icon-button pinned-remove", type: "button",
        title: t("removePin"), "aria-label": t("removePin"), text: "×",
      });
      remove.addEventListener("click", () => {
        state.pinnedAnswers = state.pinnedAnswers.filter((pinned) => pinned.id !== item.id);
        persistState();
        card.remove();
        if (!state.pinnedAnswers.length) {
          activity.append(el("div", { className: "empty-state", text: t("pinHint") }));
        }
      });
      header.append(answer, remove);
      card.append(header);
      if (item.result?.rows?.length) card.append(createDataTable(item.result.rows));
      activity.append(card);
    });
  } catch (error) {
    grid.replaceChildren(el("div", { className: "empty-state", text: `Could not load overview: ${error.message}` }));
  }
}
