import { el } from "../utils/dom.js";
import { formatNumber, safeCell } from "../utils/format.js";
import { aggregateByMonth, aggregateTopProgressVideos, aggregateTopSearches } from "../utils/analytics.js";
import { fetchAdminData, fetchAdminUser } from "../adminData.js";
import { createDataTable } from "./table.js";
import { createChartCard } from "./charts.js";
import { t } from "../utils/i18n.js";

const userResources = [
  ["searches", "userSearches"],
  ["createdPlaylists", "userCreatedPlaylists"],
  ["savedPlaylists", "userSavedPlaylists"],
  ["progress", "userProgress"],
];

function summarize(result) {
  if (result.status === "rejected") return { error: result.reason?.message || t("dataLoadFailed") };
  return result.value;
}

function profileRows(profile) {
  return Object.entries(profile)
    .filter(([key]) => !/(password|token|secret|credential)/i.test(key))
    .map(([field, value]) => ({ [t("field")]: field, [t("value")]: safeCell(value) }));
}

export async function showUserDetails(container, userId) {
  container.replaceChildren();
  const page = el("div", { className: "content-page" });
  const toolbar = el("div", { className: "user-detail-toolbar" });
  toolbar.append(
    el("a", { className: "button button-secondary", href: "#users", text: `← ${t("backToUsers")}` }),
    el("span", { className: "user-detail-id", text: `${t("userId")}: ${userId}` }),
  );
  page.append(toolbar);

  const heading = el("header", { className: "page-heading" });
  const title = el("div");
  title.append(
    el("div", { className: "eyebrow", text: "FRAME / USER" }),
    el("h1", { text: t("userDetails") }),
    el("p", { text: t("userDetailsSubtitle") }),
  );
  heading.append(title);
  page.append(heading);

  const profileCard = el("section", { className: "user-profile-card" });
  profileCard.append(el("h2", { text: t("profile") }), el("div", { className: "skeleton" }));
  page.append(profileCard);
  const metricsGrid = el("div", { className: "kpi-grid" });
  metricsGrid.replaceChildren(...userResources.map(() => el("div", { className: "skeleton" })));
  page.append(metricsGrid);
  const chartGrid = el("div", { className: "analytics-grid overview-section" });
  const tables = el("div", { className: "user-profile-grid overview-section" });
  page.append(chartGrid, tables);
  container.replaceChildren(page);

  const results = await Promise.allSettled([
    fetchAdminUser(userId),
    ...userResources.map(([, resource]) => fetchAdminData(resource, { userId, page: 1, perPage: 100 })),
  ]);
  const profileResult = results[0];
  const profile = profileResult.status === "fulfilled" ? profileResult.value : null;
  const data = Object.fromEntries(userResources.map(([key], index) => [key, summarize(results[index + 1])]));
  const displayName = profile && (profile.display_name || profile.full_name || profile.name || profile.username || profile.email);
  title.querySelector("h1").textContent = displayName ? String(displayName) : t("userDetails");

  const fields = profile ? profileRows(profile) : [];
  profileCard.replaceChildren(el("h2", { text: t("profile") }));
  if (profileResult.status === "rejected") {
    profileCard.append(el("div", { className: "empty-state", text: profileResult.reason?.message || t("dataLoadFailed") }));
  } else {
    profileCard.append(createDataTable(fields, { emptyText: t("noProfileFields") }));
  }

  metricsGrid.replaceChildren(...userResources.map(([key, resource]) => {
    const metric = el("article", { className: "kpi-card" });
    metric.append(el("div", { className: "kpi-label", text: t(resource) }));
    const entry = data[key];
    if (entry.error) {
      metric.append(el("div", { className: "kpi-value unavailable", text: "—" }));
      metric.append(el("div", { className: "kpi-note", text: entry.error }));
    } else {
      const count = entry.total ?? entry.rows.length;
      metric.append(el("div", { className: "kpi-value", text: formatNumber(count) }));
      if (entry.total === null) metric.append(el("div", { className: "kpi-note", text: t("loadedRecordsOnly") }));
    }
    return metric;
  }));

  const searches = data.searches.error ? [] : data.searches.rows;
  const progress = data.progress.error ? [] : data.progress.rows;
  chartGrid.append(
    createChartCard({
      title: t("userSearchTerms"),
      note: t("userRecordChartNote"),
      items: aggregateTopSearches(searches),
      valueLabel: t("searches"),
    }),
    createChartCard({
      title: t("userSearchActivity"),
      note: t("userRecordChartNote"),
      items: aggregateByMonth(searches, ["created_at", "searched_at", "createdAt", "timestamp"]),
      type: "line",
      valueLabel: t("searches"),
    }),
    createChartCard({
      title: t("userProgressVideos"),
      note: t("userRecordChartNote"),
      items: aggregateTopProgressVideos(progress),
      valueLabel: t("progressRecords"),
    }),
  );

  for (const [key, titleKey] of [
    ["searches", "searches"], ["createdPlaylists", "createdPlaylists"],
    ["savedPlaylists", "savedPlaylists"], ["progress", "videoProgress"],
  ]) {
    const section = el("section", { className: "user-profile-card" });
    section.append(el("h2", { text: t(titleKey) }));
    const result = data[key];
    section.append(result.error
      ? el("div", { className: "empty-state", text: result.error })
      : createDataTable(result.rows, { emptyText: t("noRecords") }));
    tables.append(section);
  }
}
