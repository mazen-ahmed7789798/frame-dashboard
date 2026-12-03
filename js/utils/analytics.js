function firstValue(row, fields) {
  for (const field of fields) {
    const value = row?.[field];
    if (value !== null && value !== undefined && String(value).trim()) return value;
  }
  return null;
}

export function aggregateTopSearches(rows, limit = 8) {
  const counts = new Map();
  for (const row of rows) {
    const value = firstValue(row, ["query", "search_query", "term", "search_term"]);
    if (value === null) continue;
    const label = String(value).trim();
    const key = label.toLocaleLowerCase();
    const item = counts.get(key) || { label, count: 0 };
    item.count += 1;
    counts.set(key, item);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

export function aggregateByMonth(rows, dateFields = ["created_at", "createdAt", "timestamp"]) {
  const counts = new Map();
  for (const row of rows) {
    const value = firstValue(row, dateFields);
    if (value === null) continue;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([label, count]) => ({ label, count }));
}

export function aggregateTopUsers(searches, users = [], limit = 8) {
  const displayNames = new Map();
  for (const user of users) {
    const id = firstValue(user, ["id", "user_id", "userId"]);
    const label = firstValue(user, ["display_name", "full_name", "name", "username"]);
    if (id !== null && label !== null) displayNames.set(String(id), String(label));
  }

  const counts = new Map();
  for (const search of searches) {
    const id = firstValue(search, ["user_id", "userId", "profile_id"]);
    if (id === null) continue;
    const key = String(id);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts]
    .map(([id, count]) => ({ label: displayNames.get(id) || id.slice(0, 8), count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function aggregateTopProgressVideos(rows, limit = 8) {
  const counts = new Map();
  for (const row of rows) {
    const value = firstValue(row, ["video_id", "videoId"]);
    if (value === null) continue;
    const id = String(value);
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  return [...counts]
    .map(([label, count]) => ({ label: label.length > 12 ? `${label.slice(0, 8)}…` : label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
