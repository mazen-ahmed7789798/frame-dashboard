import { state } from "../state.js";
import { el } from "../utils/dom.js";
import { getDemoSchema, getDemoTable } from "../agent/demoAgent.js";
import { createDataTable } from "./table.js";
import { toast } from "./toast.js";
import { t } from "../utils/i18n.js";

const descriptions = {
  users: ["user", "profile", "account", "member"],
  searches: ["search", "query"],
  playlists: ["playlist", "collection"],
};

function chooseTable(route, tables) {
  const available = tables || [];
  const terms = descriptions[route] || [];
  return available.find((table) => terms.some((term) => table.name.toLowerCase().includes(term))) || available[0];
}

export async function showExplorer(container, route) {
  const headingNames = { users: t("users"), searches: t("searches"), playlists: t("playlists") };
  const page = el("div", { className: "content-page" });
  const header = el("div", { className: "page-heading" });
  const title = el("div");
  title.append(el("div", { className: "eyebrow", text: "FRAME / DATA" }), el("h1", { text: headingNames[route] || "Data" }), el("p", { text: t("exploreDescription") }));
  header.append(title);
  page.append(header);
  const toolbar = el("div", { className: "explorer-toolbar" });
  const search = el("input", { className: "field", type: "search", placeholder: t("searchRows"), "aria-label": t("searchRows") });
  const select = el("select", { className: "field", "aria-label": "Select table" });
  const result = el("div", { className: "explorer-result" });
  const paging = el("div", { className: "pagination" });
  toolbar.append(select, search);
  page.append(toolbar, result, paging);
  container.replaceChildren(page);
  try {
    if (!state.schema) state.schema = getDemoSchema();
    const tables = state.schema?.tables || [];
    if (!tables.length) {
      result.append(el("div", { className: "empty-state", text: t("noTables") }));
      return;
    }
    for (const table of tables) select.append(el("option", { value: `${table.schema}.${table.name}`, text: `${table.schema}.${table.name}` }));
    const preferred = chooseTable(route, tables);
    select.value = `${preferred.schema}.${preferred.name}`;
    let pageNumber = 0;
    let sort = "";
    let direction = "asc";
    let timer;
    const load = async () => {
      result.replaceChildren(el("div", { className: "skeleton" }));
      try {
        let rows = getDemoTable(select.value);
        const term = search.value.toLowerCase();
        if (term) rows = rows.filter((row) => Object.values(row).some((value) => String(value).toLowerCase().includes(term)));
        if (sort) rows.sort((a, b) => String(a[sort] ?? "").localeCompare(String(b[sort] ?? ""), undefined, { numeric: true }) * (direction === "asc" ? 1 : -1));
        const offset = pageNumber * 20;
        rows = rows.slice(offset, offset + 20);
        result.replaceChildren(createDataTable(rows));
        if (sort && rows.length) {
          const headers = result.querySelectorAll("th button");
          headers.forEach((button) => {
            if (button.textContent === sort) button.setAttribute("aria-sort", direction === "asc" ? "ascending" : "descending");
          });
        }
        paging.replaceChildren();
        const previous = el("button", { className: "button button-secondary", type: "button", text: t("previous"), disabled: pageNumber === 0 });
        const next = el("button", { className: "button button-secondary", type: "button", text: t("next"), disabled: rows.length < 20 });
        previous.addEventListener("click", () => { pageNumber = Math.max(0, pageNumber - 1); load(); });
        next.addEventListener("click", () => { pageNumber += 1; load(); });
        paging.append(previous, el("span", { className: "page-count", text: `${t("page")} ${pageNumber + 1}` }), next);
        result.querySelectorAll("th button").forEach((button) => button.addEventListener("click", () => {
          if (sort === button.textContent) direction = direction === "asc" ? "desc" : "asc";
          else { sort = button.textContent; direction = "asc"; }
          load();
        }));
      } catch (error) {
        result.replaceChildren(el("div", { className: "empty-state", text: `Could not load table: ${error.message}` }));
        toast(error.message, "error");
      }
    };
    select.addEventListener("change", () => { pageNumber = 0; load(); });
    search.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => { pageNumber = 0; load(); }, 250);
    });
    load();
  } catch (error) {
    result.append(el("div", { className: "empty-state", text: `Schema discovery failed: ${error.message}` }));
  }
}
