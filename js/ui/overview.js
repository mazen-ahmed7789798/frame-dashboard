import { state, persistState } from "../state.js";
import { el } from "../utils/dom.js";
import { formatNumber } from "../utils/format.js";
import { fetchAdminData } from "../adminData.js";
import { createDataTable } from "./table.js";
import { createChartCard } from "./charts.js";
import { aggregateByMonth, aggregateTopProgressVideos, aggregateTopSearches, aggregateTopUsers } from "../utils/analytics.js";
import { t } from "../utils/i18n.js";
import { renderMarkdown } from "./markdown.js";

const apiResources = [
  ["users", "totalUsers"],
  ["searches", "totalSearches"],
  ["playlists", "totalPlaylists"],
  ["savedPlaylists", "totalSavedPlaylists"],
  ["progress", "totalProgress"],
];
const apiChartResources = [...apiResources.map(([resource]) => resource), "linkedSearches"];

export async function showOverview(container) {
  container.replaceChildren();
  const page = el("div", { className: "content-page" });
  const header = el("div", { className: "page-heading" });
  const title = el("div");
  title.append(el("div", { className: "eyebrow", text: "FRAME / OVERVIEW" }), el("h1", { text: t("overview") }), el("p", { text: t("overviewSubtitle") }));
  header.append(title);
  page.append(header);
  const grid = el("div", { className: "kpi-grid" });
  grid.replaceChildren(...Array.from({ length: apiResources.length }, () => el("div", { className: "skeleton" })));
  page.append(grid);
  const analytics = el("div", { className: "analytics-grid overview-section" });
  page.append(analytics);
  const activity = el("section", { className: "overview-section" });
  activity.append(el("div", { className: "section-title", text: t("pinnedInsights") }));
  page.append(activity);
  container.append(page);
  try {
    const results = await Promise.all(apiChartResources.map(async (resource) => {
      try {
        return await fetchAdminData(resource, { page: 1, perPage: 100 });
      } catch (error) {
        return { error: error.message };
      }
    }));
    const data = Object.fromEntries(apiChartResources.map((resource, index) => [resource, results[index]]));
    const rows = state.pinnedAnswers;
    grid.replaceChildren(...apiResources.map(([resource, label]) => {
      const metric = data[resource];
      const card = el("article", { className: "kpi-card" });
      card.append(el("div", { className: "kpi-label", text: t(label) }));
      const total = metric.error ? null : metric.total;
      const unavailable = Boolean(metric.error) || total === null;
      card.append(el("div", { className: `kpi-value${unavailable ? " unavailable" : ""}`, text: unavailable ? "—" : formatNumber(total) }));
      if (metric.error) card.append(el("div", { className: "kpi-note", text: metric.error }));
      else if (total === null) card.append(el("div", { className: "kpi-note", text: t("totalNotProvided") }));
      return card;
    }));
    const searches = data.searches.error ? [] : data.searches.rows;
    const users = data.users.error ? [] : data.users.rows;
    const linkedSearches = data.linkedSearches.error ? searches : data.linkedSearches.rows;
    const playlists = data.playlists.error ? [] : data.playlists.rows;
    const progress = data.progress.error ? [] : data.progress.rows;
    analytics.replaceChildren(
      createChartCard({
        title: t("popularSearchTerms"),
        note: t("apiPageChartNote"),
        items: aggregateTopSearches(searches),
        valueLabel: t("searches"),
        error: data.searches.error,
      }),
      createChartCard({
        title: t("searchActivity"),
        note: t("apiPageChartNote"),
        items: aggregateByMonth(searches, ["created_at", "searched_at", "createdAt", "timestamp"]),
        type: "line",
        valueLabel: t("searches"),
        error: data.searches.error,
      }),
      createChartCard({
        title: t("userSearchActivity"),
        note: t("apiPageChartNote"),
        items: aggregateTopUsers(linkedSearches, users),
        valueLabel: t("searches"),
        error: (data.linkedSearches.error && data.searches.error) || data.users.error,
      }),
      createChartCard({
        title: t("userSignups"),
        note: t("apiPageChartNote"),
        items: aggregateByMonth(users, ["created_at", "createdAt", "joined_at"]),
        type: "line",
        valueLabel: t("users"),
        error: data.users.error,
      }),
      createChartCard({
        title: t("playlistActivity"),
        note: t("apiPageChartNote"),
        items: aggregateByMonth(playlists, ["created_at", "createdAt"]),
        type: "bar",
        valueLabel: t("playlists"),
        error: data.playlists.error,
      }),
      createChartCard({
        title: t("videoProgressActivity"),
        note: t("apiPageChartNote"),
        items: aggregateTopProgressVideos(progress),
        valueLabel: t("progressRecords"),
        error: data.progress.error,
      }),
    );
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
