import { el } from "../utils/dom.js";
import { t } from "../utils/i18n.js";

const chartColors = ["#6EE7B7", "#7AA2FF", "#F5C76A", "#C084FC", "#FB7185", "#38BDF8", "#A3E635", "#F97316"];

export function createChartCard({ title, note, items, type = "bar", valueLabel, error }) {
  const card = el("section", { className: "analytics-card" });
  const heading = el("div", { className: "analytics-card-heading" });
  heading.append(el("h2", { text: title }));
  if (note) heading.append(el("p", { className: "muted", text: note }));
  card.append(heading);

  if (error || !items.length) {
    card.append(el("div", { className: "analytics-empty", text: error || t("noChartData") }));
    return card;
  }
  if (!window.Chart) {
    card.append(el("div", { className: "analytics-empty", text: t("chartUnavailable") }));
    return card;
  }

  const canvas = el("canvas", { role: "img", "aria-label": title });
  const chartFrame = el("div", { className: "analytics-chart" }, canvas);
  card.append(chartFrame);
  const isCircular = type === "doughnut";
  const styles = getComputedStyle(document.documentElement);
  const surfaceColor = styles.getPropertyValue("--surface").trim() || "#101418";
  const mutedColor = styles.getPropertyValue("--muted").trim() || "#9ca3af";
  requestAnimationFrame(() => {
    if (!canvas.isConnected) return;
    new window.Chart(canvas, {
      type,
      data: {
        labels: items.map((item) => item.label),
        datasets: [{
          label: valueLabel,
          data: items.map((item) => item.count),
          backgroundColor: isCircular ? chartColors : "rgba(110, 231, 183, 0.55)",
          borderColor: isCircular ? surfaceColor : "#6EE7B7",
          borderWidth: isCircular ? 2 : 1,
          borderRadius: isCircular ? 0 : 6,
          fill: type === "line",
          tension: type === "line" ? 0.35 : 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: isCircular, labels: { color: mutedColor } },
          tooltip: { intersect: false },
        },
        scales: isCircular ? {} : {
          x: { ticks: { color: mutedColor }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: mutedColor, precision: 0 }, grid: { color: "rgba(130,130,130,.12)" } },
        },
      },
    });
  });
  return card;
}
