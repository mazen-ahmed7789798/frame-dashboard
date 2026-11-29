import { escapeHTML } from "../utils/dom.js";

function inlineMarkdown(text) {
  let html = escapeHTML(text);
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  return html;
}

export function renderMarkdown(markdown) {
  const blocks = String(markdown || "").split(/```/);
  const html = blocks.map((block, index) => {
    if (index % 2 === 1) {
      const code = block.replace(/^[a-zA-Z0-9_-]*\n/, "");
      return `<pre><code>${escapeHTML(code)}</code></pre>`;
    }
    const lines = block.split(/\r?\n/);
    const output = [];
    let listType = null;
    let lineIndex = 0;
    for (; lineIndex < lines.length; lineIndex += 1) {
      const line = lines[lineIndex];
      if (line.includes("|") && lineIndex + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[lineIndex + 1])) {
        if (listType) { output.push(`</${listType}>`); listType = null; }
        const parseCells = (row) => row.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
        const headers = parseCells(line);
        const rows = [];
        lineIndex += 2;
        while (lineIndex < lines.length && lines[lineIndex].includes("|")) {
          rows.push(parseCells(lines[lineIndex]));
          lineIndex += 1;
        }
        lineIndex -= 1;
        output.push(`<div class="result-scroll"><table class="data-table"><thead><tr>${headers.map((cell) => `<th>${inlineMarkdown(cell)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${headers.map((_, column) => `<td>${inlineMarkdown(row[column] || "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
        continue;
      }
      const heading = line.match(/^(#{1,3})\s+(.+)/);
      const list = line.match(/^\s*([-*]|\d+\.)\s+(.+)/);
      const closeList = () => {
        if (listType) { output.push(`</${listType}>`); listType = null; }
      };
      if (heading) {
        closeList();
        const level = Math.min(heading[1].length + 1, 4);
        output.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
      } else if (list) {
        const wanted = /^\d/.test(list[1]) ? "ol" : "ul";
        if (listType !== wanted) { closeList(); output.push(`<${wanted}>`); listType = wanted; }
        output.push(`<li>${inlineMarkdown(list[2])}</li>`);
      } else if (line.trim()) {
        closeList();
        output.push(`<p>${inlineMarkdown(line)}</p>`);
      } else closeList();
    }
    if (listType) output.push(`</${listType}>`);
    return output.join("");
  });
  return html.join("");
}
