const translations = {
  en: {
    chat: "Chat", overview: "Overview", users: "Users", searches: "Searches",
    playlists: "Playlists", settings: "Settings", newChat: "New chat",
    apiDataBadge: "Live API data",
    greeting: "A clearer view of Frame.", greetingSub: "Ask anything about your users, searches, and playlists.",
    standaloneGreetingSub: "Ask general questions. Live Frame data is not connected yet.",
    standaloneAiNote: "Chat answers are general and don't read live Frame data.",
    standaloneSuggestions: [
      "How can I improve user onboarding?",
      "Which product metrics should an MVP track?",
      "Suggest ways to improve user engagement",
      "Explain retention rate in simple terms",
    ],
    standaloneCategories: ["PRODUCT ADVICE", "ANALYTICS BASICS", "IDEAS", "LEARN"],
    suggestions: [
      "What are the most searched terms?",
      "How many new users signed up this week?",
      "Show searches that returned no results",
      "Which users are most active?",
    ],
    placeholder: "Ask a question about your data…", send: "Send message", stop: "Stop generating",
    overviewSubtitle: "Totals provided by the Frame admin API.",
    totalUsers: "Total users", totalSearches: "Total searches", totalPlaylists: "Created playlists",
    totalNotProvided: "Total not provided by API",
    pinnedInsights: "Pinned insights", pinHint: "Pin a useful answer from Chat to keep it close.",
    pinAnswer: "Pin this answer to Overview", alreadyPinned: "This answer is already pinned",
    answerPinned: "Answer pinned to Overview.", removePin: "Remove pin",
    exploreDescription: "Browse live records from the Frame admin API.",
    searchRows: "Search rows…", previous: "Previous", next: "Next", page: "Page",
    noTables: "No sample tables are available.", couldNotLoad: "Could not load table",
    settingsSubtitle: "Manage your workspace preferences.", appearance: "Appearance",
    themeDescription: "Choose the interface theme.", themeDark: "Dark", themeLight: "Light", themeSystem: "System", language: "Language",
    languageDescription: "Choose the interface language.",
  },
  ar: {
    chat: "محادثة", overview: "نظرة عامة", users: "المستخدمون", searches: "عمليات البحث",
    playlists: "قوائم التشغيل", settings: "الإعدادات", newChat: "محادثة جديدة",
    apiDataBadge: "بيانات مباشرة من API",
    greeting: "رؤية أوضح لـ Frame.", greetingSub: "اسأل أي شيء عن المستخدمين وعمليات البحث وقوائم التشغيل.",
    standaloneGreetingSub: "اسأل أسئلة عامة؛ بيانات Frame الفعلية غير متصلة حاليًا.",
    standaloneAiNote: "إجابات المحادثة عامة ولا تقرأ بيانات Frame الفعلية.",
    standaloneSuggestions: [
      "كيف أحسّن تجربة المستخدم الجديد؟",
      "ما المقاييس التي ينبغي أن يتابعها منتج ناشئ؟",
      "اقترح طرقًا لتحسين تفاعل المستخدمين",
      "اشرح معدل الاحتفاظ بالمستخدمين ببساطة",
    ],
    standaloneCategories: ["تطوير المنتج", "أساسيات التحليلات", "أفكار", "تعلّم"],
    suggestions: [
      "ما أكثر كلمات البحث استخدامًا؟",
      "كم عدد المستخدمين الجدد هذا الأسبوع؟",
      "اعرض عمليات البحث التي لم تُظهر نتائج",
      "من هم المستخدمون الأكثر نشاطًا؟",
    ],
    placeholder: "اسأل عن بياناتك…", send: "إرسال الرسالة", stop: "إيقاف التوليد",
    overviewSubtitle: "الإجماليات التي يوفرها إطار عمل Frame API الإداري.",
    totalUsers: "إجمالي المستخدمين", totalSearches: "إجمالي عمليات البحث", totalPlaylists: "قوائم التشغيل المنشأة",
    totalNotProvided: "الـAPI لا يوفّر الإجمالي",
    pinnedInsights: "رؤى مثبتة", pinHint: "ثبّت إجابة مفيدة من المحادثة لتجدها هنا.",
    pinAnswer: "ثبّت هذه الإجابة في النظرة العامة", alreadyPinned: "هذه الإجابة مثبتة بالفعل",
    answerPinned: "تم تثبيت الإجابة في النظرة العامة.", removePin: "إزالة التثبيت",
    exploreDescription: "تصفّح البيانات المباشرة من Frame admin API.",
    searchRows: "ابحث في الصفوف…", previous: "السابق", next: "التالي", page: "صفحة",
    noTables: "لا توجد جداول تجريبية متاحة.", couldNotLoad: "تعذر تحميل الجدول",
    settingsSubtitle: "إدارة تفضيلات مساحة العمل.", appearance: "المظهر",
    themeDescription: "اختر مظهر الواجهة.", themeDark: "داكن", themeLight: "فاتح", themeSystem: "حسب النظام", language: "اللغة",
    languageDescription: "اختر لغة الواجهة.",
  },
};

export function t(key) {
  return translations[document.documentElement.lang === "ar" ? "ar" : "en"][key] ?? key;
}

export function detectLanguage(text) {
  return /[\u0600-\u06FF]/.test(text) ? "ar" : "en";
}

export function setLanguage(locale) {
  document.documentElement.lang = locale === "ar" ? "ar" : "en";
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
}
