import { el } from "../utils/dom.js";
import { downloadCSV, safeCell } from "../utils/format.js";

export function createDataTable(rows, options = {}) {
  const data = Array.isArray(rows) ? rows : [];
  const columns = options.columns?.length ? options.columns : [...new Set(data.flatMap((row) => Object.keys(row || {})))];
  if (!data.length || !columns.length) return el("div", { className: "empty-state", text: options.emptyText || "No rows to display." });
  let sorted = { column: null, direction: 1 };
  const wrapper = el("section", { className: "result-card" });
  const toolbar = el("div", { className: "result-toolbar" });
  toolbar.append(el("span", { text: `${data.length} row${data.length === 1 ? "" : "s"}` }));
  const exportButton = el("button", { className: "icon-button", type: "button", title: "Export CSV", "aria-label": "Export table as CSV", text: "⇩" });
  exportButton.addEventListener("click", () => downloadCSV(data, columns));
  toolbar.append(exportButton);
  const scroll = el("div", { className: "result-scroll" });
  const table = el("table", { className: "data-table" });
  const head = el("thead");
  const headRow = el("tr");
  columns.forEach((column) => {
    const th = el("th");
    const button = el("button", { type: "button", text: column });
    button.addEventListener("click", () => {
      sorted = { column, direction: sorted.column === column ? -sorted.direction : 1 };
      drawBody();
    });
    th.append(button);
    headRow.append(th);
  });
  if (options.rowAction) headRow.append(el("th", { text: options.rowAction.label }));
  head.append(headRow);
  const body = el("tbody");
  const drawBody = () => {
    const display = [...data];
    if (sorted.column) display.sort((a, b) => String(a[sorted.column] ?? "").localeCompare(String(b[sorted.column] ?? ""), undefined, { numeric: true }) * sorted.direction);
    body.replaceChildren(...display.map((row) => {
      const tr = el("tr");
      for (const column of columns) {
        const value = safeCell(row[column]);
        tr.append(el("td", { text: value.length > 500 ? `${value.slice(0, 497)}…` : value }));
      }
      if (options.rowAction) {
        const action = options.rowAction;
        const button = el("button", {
          className: "button button-secondary table-row-action",
          type: "button",
          text: action.label,
          disabled: action.isDisabled?.(row),
        });
        button.addEventListener("click", () => action.onClick(row));
        tr.append(el("td", {}, button));
      }
      return tr;
    }));
  };
  drawBody();
  table.append(head, body);
  scroll.append(table);
  wrapper.append(toolbar, scroll);
  return wrapper;
}

export function createResultCard(result) {
  const fragment = document.createDocumentFragment();
  if (result?.rows?.length) fragment.append(createDataTable(result.rows));
  if (result?.chart && window.Chart) {
    const canvas = el("canvas", { className: "chat-chart", role: "img", "aria-label": "Data chart" });
    const container = el("div", { className: "result-card" }, canvas);
    fragment.append(container);
    const chart = result.chart;
    requestAnimationFrame(() => new window.Chart(canvas, {
      type: chart.type || "bar",
      data: { labels: chart.labels || [], datasets: [{ label: chart.label || "Count", data: chart.values || [], backgroundColor: "rgba(110, 231, 183, 0.55)", borderColor: "#6EE7B7", borderWidth: 1.5, borderRadius: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: "var(--muted)" }, grid: { display: false } }, y: { ticks: { color: "var(--muted)" }, grid: { color: "rgba(130,130,130,.12)" } } } },
    }));
  }
  return fragment;
}
