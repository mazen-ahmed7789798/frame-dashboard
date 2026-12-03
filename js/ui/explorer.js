import { el } from "../utils/dom.js";
import { fetchAdminData } from "../adminData.js";
import { createDataTable } from "./table.js";
import { toast } from "./toast.js";
import { t } from "../utils/i18n.js";

export async function showExplorer(container, route) {
  const headingNames = { users: t("users"), searches: t("searches"), playlists: t("playlists") };
  const page = el("div", { className: "content-page" });
  const header = el("div", { className: "page-heading" });
  const title = el("div");
  title.append(el("div", { className: "eyebrow", text: "FRAME / DATA" }), el("h1", { text: headingNames[route] || "Data" }), el("p", { text: t("exploreDescription") }));
  header.append(title);
  page.append(header);
  const toolbar = el("div", { className: "explorer-toolbar" });
  const search = route === "searches"
    ? el("input", { className: "field", type: "search", placeholder: t("searchRows"), "aria-label": t("searchRows") })
    : null;
  const result = el("div", { className: "explorer-result" });
  const paging = el("div", { className: "pagination" });
  if (search) toolbar.append(search);
  page.append(toolbar, result, paging);
  container.replaceChildren(page);
  const perPage = 20;
  let pageNumber = 1;
  let sort = "";
  let direction = "asc";
  let timer;
  let requestId = 0;
  const load = async () => {
    const currentRequestId = ++requestId;
    result.replaceChildren(el("div", { className: "skeleton" }));
    try {
      const data = await fetchAdminData(route, {
        page: pageNumber,
        perPage,
        query: search?.value,
      });
      if (currentRequestId !== requestId) return;

      const rows = [...data.rows];
      if (sort) rows.sort((a, b) => String(a[sort] ?? "").localeCompare(String(b[sort] ?? ""), undefined, { numeric: true }) * (direction === "asc" ? 1 : -1));
      const rowAction = route === "users" ? {
        label: t("viewDetails"),
        isDisabled: (row) => !row.id && !row.user_id,
        onClick: (row) => {
          const userId = row.id || row.user_id;
          if (userId) window.location.hash = `users/${encodeURIComponent(userId)}`;
        },
      } : undefined;
      result.replaceChildren(createDataTable(rows, { rowAction }));
      if (sort && rows.length) {
        const headers = result.querySelectorAll("th button");
        headers.forEach((button) => {
          if (button.textContent === sort) button.setAttribute("aria-sort", direction === "asc" ? "ascending" : "descending");
        });
      }
      paging.replaceChildren();
      const previous = el("button", { className: "button button-secondary", type: "button", text: t("previous"), disabled: pageNumber === 1 });
      const next = el("button", { className: "button button-secondary", type: "button", text: t("next"), disabled: !data.hasNext });
      previous.addEventListener("click", () => { pageNumber = Math.max(1, pageNumber - 1); load(); });
      next.addEventListener("click", () => { pageNumber += 1; load(); });
      paging.append(previous, el("span", { className: "page-count", text: `${t("page")} ${pageNumber}` }), next);
      result.querySelectorAll("th button").forEach((button) => button.addEventListener("click", () => {
        if (sort === button.textContent) direction = direction === "asc" ? "desc" : "asc";
        else { sort = button.textContent; direction = "asc"; }
        load();
      }));
    } catch (error) {
      if (currentRequestId !== requestId) return;
      result.replaceChildren(el("div", { className: "empty-state", text: `Could not load data: ${error.message}` }));
      toast(error.message, "error");
    }
  };
  if (search) {
    search.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => { pageNumber = 1; load(); }, 250);
    });
  }
  load();
}
