import { state, persistState } from "../state.js";
import { el } from "../utils/dom.js";
import { formatNumber } from "../utils/format.js";
import { fetchAdminData } from "../adminData.js";
import { createDataTable } from "./table.js";
import { t } from "../utils/i18n.js";
import { renderMarkdown } from "./markdown.js";

const apiMetrics = [
  ["totalUsers", "users"], ["totalSearches", "searches"], ["totalPlaylists", "playlists"],
];

export async function showOverview(container) {
  container.replaceChildren();
  const page = el("div", { className: "content-page" });
  const header = el("div", { className: "page-heading" });
  const title = el("div");
  title.append(el("div", { className: "eyebrow", text: "FRAME / OVERVIEW" }), el("h1", { text: t("overview") }), el("p", { text: t("overviewSubtitle") }));
  header.append(title);
  page.append(header);
  const grid = el("div", { className: "kpi-grid" });
  grid.replaceChildren(...Array.from({ length: apiMetrics.length }, () => el("div", { className: "skeleton" })));
  page.append(grid);
  const activity = el("section", { className: "overview-section" });
  activity.append(el("div", { className: "section-title", text: t("pinnedInsights") }));
  page.append(activity);
  container.append(page);
  try {
    const metrics = await Promise.all(apiMetrics.map(async ([label, resource]) => {
      try {
        const data = await fetchAdminData(resource, { page: 1, perPage: 1 });
        return { label: t(label), total: data.total };
      } catch (error) {
        return { label: t(label), error: error.message };
      }
    }));
    const rows = state.pinnedAnswers;
    grid.replaceChildren(...metrics.map((metric) => {
      const card = el("article", { className: "kpi-card" });
      card.append(el("div", { className: "kpi-label", text: metric.label }));
      const unavailable = metric.error || metric.total === null;
      card.append(el("div", { className: `kpi-value${unavailable ? " unavailable" : ""}`, text: unavailable ? "—" : formatNumber(metric.total) }));
      if (metric.error) card.append(el("div", { className: "kpi-note", text: metric.error }));
      else if (metric.total === null) card.append(el("div", { className: "kpi-note", text: t("totalNotProvided") }));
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
