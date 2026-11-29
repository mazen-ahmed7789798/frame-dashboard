const schema = {
  tables: [
    { schema: "public", name: "profiles", columns: [{ name: "id", type: "uuid" }, { name: "display_name", type: "text" }, { name: "created_at", type: "timestamptz" }] },
    { schema: "public", name: "searches", columns: [{ name: "id", type: "uuid" }, { name: "user_id", type: "uuid" }, { name: "query", type: "text" }, { name: "results_count", type: "integer" }, { name: "created_at", type: "timestamptz" }] },
    { schema: "public", name: "playlists", columns: [{ name: "id", type: "uuid" }, { name: "user_id", type: "uuid" }, { name: "name", type: "text" }, { name: "created_at", type: "timestamptz" }] },
  ],
};

const terms = [
  ["lofi focus", 184], ["ambient study", 153], ["rain sounds", 127],
  ["deep work mix", 96], ["jazz piano", 81], ["white noise", 62],
];
const users = [
  { display_name: "Nour Hassan", created_at: "2026-11-25", searches: 42, playlists: 5 },
  { display_name: "Omar Khaled", created_at: "2026-11-24", searches: 36, playlists: 3 },
  { display_name: "Mariam Adel", created_at: "2026-11-22", searches: 28, playlists: 7 },
  { display_name: "Youssef Samir", created_at: "2026-11-21", searches: 24, playlists: 2 },
  { display_name: "Layla Farouk", created_at: "2026-11-20", searches: 18, playlists: 4 },
];
const noResults = [
  { query: "quiet library jazz", results_count: 0, created_at: "2026-11-26 19:42", display_name: "Nour Hassan" },
  { query: "ocean waves 8 hours", results_count: 0, created_at: "2026-11-26 18:16", display_name: "Omar Khaled" },
  { query: "brown noise rain", results_count: 0, created_at: "2026-11-25 16:03", display_name: "Mariam Adel" },
];
const isNoResultsQuestion = (question) => /no results|zero results|لم.{0,6}ت.?ظهر|لم.{0,6}تعرض|بدون نتائج|بلا نتائج/.test(question.toLowerCase());
const isNewUsersQuestion = (question) => /new users|signed up|signup|this week|مستخدم.{0,12}(?:الجدد|جدد|جديدة|جديد)|(?:الجدد|جدد).{0,12}مستخدم|سجل/.test(question.toLowerCase());
const playlists = [
  { name: "Morning focus", owner: "Nour Hassan", created_at: "2026-11-26", item_count: 12 },
  { name: "Late night piano", owner: "Mariam Adel", created_at: "2026-11-25", item_count: 8 },
  { name: "Deep work", owner: "Omar Khaled", created_at: "2026-11-23", item_count: 17 },
];

export function getDemoSchema() {
  return structuredClone(schema);
}

export function getDemoTable(name) {
  const tableName = String(name).split(".").pop();
  const records = tableName === "profiles" ? users : tableName === "searches" ? noResults : tableName === "playlists" ? playlists : [];
  return structuredClone(records);
}

function result(rows, chart = null) {
  return { rows, chart };
}

export function answerDemo(question) {
  const q = question.toLowerCase();
  if (isNoResultsQuestion(q)) {
    return result(noResults);
  }
  if (/playlist|قوائم|قائمة/.test(q)) {
    return result(playlists);
  }
  if (isNewUsersQuestion(q)) {
    return result([{ period: "Last 7 days", new_users: 86 }]);
  }
  if (/user|active|مستخدم|نشاط/.test(q)) {
    return result(users);
  }
  return result(terms.map(([query, count]) => ({ query, searches: count })), {
    type: "bar", labels: terms.slice(0, 6).map(([label]) => label), values: terms.slice(0, 6).map(([, value]) => value),
  });
}

function demoText(question) {
  const q = question.toLowerCase();
  if (isNoResultsQuestion(q)) {
    return "The demo includes **3 searches with no results**. These sample records are illustrative and are not from your live project.";
  }
  if (isNewUsersQuestion(q)) {
    return "The demo's illustrative weekly signup count is **86 new users**. This number is sample data, not a live project metric.";
  }
  if (/playlist|قوائم|قائمة/.test(q)) {
    return "The latest sample playlists include **Morning focus** (Nour Hassan), **Late night piano** (Mariam Adel), and **Deep work** (Omar Khaled). Demo records only.";
  }
  if (/user|active|مستخدم|نشاط/.test(q)) {
    return "In the sample records, **Nour Hassan** has the most searches (**42**), followed by Omar Khaled (**36**) and Mariam Adel (**28**). These are illustrative demo users.";
  }
  if (/search|term|searched|كلمات البحث|عبارات البحث|بحث/.test(q)) {
    return "In the demo data, **lofi focus** is the most searched term with **184 searches**, followed by ambient study and rain sounds. This is illustrative data, not your live project.";
  }
  return "The demo contains illustrative user, search, and playlist records only. Live project data is not connected in this preview.";
}

export async function streamDemo(question, onEvent, signal) {
  const arabic = /[\u0600-\u06FF]/.test(question);
  const pause = (ms) => new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(timer); reject(new DOMException("Aborted", "AbortError")); }, { once: true });
  });
  onEvent({ type: "step", label: arabic ? "أفحص مخطط البيانات…" : "Reading schema…" });
  await pause(500);
  onEvent({ type: "step", label: arabic ? "أُعد استعلامًا للقراءة فقط…" : "Preparing a read-only query…" });
  await pause(450);
  const answer = answerDemo(question);
  const text = arabic
    ? "تتضمن البيانات التجريبية سجلات توضيحية للمستخدمين والبحث وقوائم التشغيل فقط. بيانات المشروع الفعلية غير متصلة في هذه النسخة."
    : demoText(question);
  const responseText = arabic && isNoResultsQuestion(question)
    ? "يتضمن العرض التجريبي **3 عمليات بحث بلا نتائج**. هذه سجلات توضيحية وليست من مشروعك الفعلي."
    : arabic && isNewUsersQuestion(question)
      ? "عدد التسجيلات الأسبوعي التوضيحي في العرض التجريبي هو **86 مستخدمًا جديدًا**. هذا رقم تجريبي وليس من مشروعك الفعلي."
        : arabic && /بحث|كلمات|عبارات/.test(question)
          ? "بحسب بيانات العرض التجريبي، **lofi focus** هو مصطلح البحث الأكثر استخدامًا بـ **184 عملية بحث**، يليه ambient study ثم rain sounds. هذه بيانات توضيحية وليست من مشروعك."
      : arabic && /قوائم|قائمة/.test(question)
        ? "أحدث قوائم التشغيل التوضيحية: **Morning focus** و**Late night piano** و**Deep work**. هذه سجلات تجريبية فقط."
        : arabic && /مستخدم|نشاط/.test(question)
          ? "في السجلات التجريبية، لدى **Nour Hassan** أكبر عدد من عمليات البحث (**42**)، ثم Omar Khaled (**36**) وMariam Adel (**28**). هذه أسماء وبيانات توضيحية."
            : text;
  let output = "";
  for (const token of responseText.split(/(?<=\s)/)) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    output += token;
    onEvent({ type: "delta", text: token });
    await pause(18);
  }
  onEvent({ type: "final", text: output, ...answer });
  return answer;
}
