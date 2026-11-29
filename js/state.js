const STORAGE_KEY = "frame-admin-state-v1";

function readStoredState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return stored && typeof stored === "object" ? stored : {};
  } catch {
    return {};
  }
}

const saved = readStoredState();

export const state = {
  route: "chat",
  conversations: [],
  activeConversationId: null,
  schema: null,
  pinnedAnswers: Array.isArray(saved.pinnedAnswers) ? saved.pinnedAnswers : [],
  theme: ["light", "system"].includes(saved.theme) ? saved.theme : "dark",
  locale: saved.locale === "ar" ? "ar" : "en",
  abortController: null,
};

export function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      pinnedAnswers: state.pinnedAnswers.slice(0, 12),
      theme: state.theme,
      locale: state.locale,
    }));
  } catch (error) {
    console.warn("Could not save dashboard preferences.", error);
  }
}

export function currentConversation() {
  return state.conversations.find((conversation) => conversation.id === state.activeConversationId) || null;
}
