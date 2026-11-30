import { state, currentConversation, persistState } from "../state.js";
import { el } from "../utils/dom.js";
import { t, detectLanguage } from "../utils/i18n.js";
import { renderMarkdown } from "./markdown.js";
import { createComposer } from "./composer.js";
import { createResultCard } from "./table.js";
import { callAiAgent } from "../agent/agentClient.js";
import { streamDemo } from "../agent/demoAgent.js";
import { updateSidebar } from "./sidebar.js";
import { toast } from "./toast.js";
import { config } from "../config.js";

function messageNode(message, index, actions = true) {
  const isUser = message.role === "user";
  const article = el("article", { className: `message ${isUser ? "message-user" : "message-assistant"}`, dir: "auto" });
  const content = el("div", { className: "message-content" });
  if (message.streaming) content.classList.add("stream-cursor");
  content.innerHTML = isUser ? renderMarkdown(message.content) : renderMarkdown(message.content || "");
  article.append(content);
  if (message.result && !isUser) article.append(createResultCard(message.result));
  if (message.steps?.length && !isUser) {
    for (const step of message.steps) article.append(el("div", { className: "tool-step", text: step }));
  }
  if (actions && !isUser && !message.streaming && message.content) {
    const controls = el("div", { className: "message-actions" });
    const copy = el("button", { className: "icon-button", type: "button", title: "Copy response", "aria-label": "Copy response", text: "▢" });
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(message.content); toast("Copied to clipboard."); }
      catch { toast("Clipboard access is unavailable.", "error"); }
    });
    controls.append(copy);
    if (message.result?.rows?.length || message.result?.chart) {
      const messageId = getPinMessageId(message);
      const alreadyPinned = state.pinnedAnswers.some((item) => item.messageId === messageId);
      const pin = el("button", {
        className: "icon-button", type: "button",
        title: t(alreadyPinned ? "alreadyPinned" : "pinAnswer"),
        "aria-label": t(alreadyPinned ? "alreadyPinned" : "pinAnswer"),
        disabled: alreadyPinned,
        text: alreadyPinned ? "✓" : "⌖",
      });
      pin.addEventListener("click", () => {
        if (pinAnswer(message)) {
          pin.disabled = true;
          pin.textContent = "✓";
          pin.title = t("alreadyPinned");
          pin.setAttribute("aria-label", t("alreadyPinned"));
        }
      });
      controls.append(pin);
    }
    const regenerate = el("button", { className: "icon-button", type: "button", title: "Regenerate response", "aria-label": "Regenerate response", text: "↻" });
    regenerate.addEventListener("click", () => regenerateAnswer(index));
    controls.append(regenerate);
    article.append(controls);
  }
  return article;
}

function getPinMessageId(message) {
  if (!message.pinId) message.pinId = crypto.randomUUID();
  return message.pinId;
}

function pinAnswer(message) {
  const messageId = getPinMessageId(message);
  if (state.pinnedAnswers.some((item) => item.messageId === messageId)) return false;
  const item = { id: crypto.randomUUID(), messageId, text: message.content, result: message.result, pinnedAt: Date.now() };
  state.pinnedAnswers.unshift(item);
  persistState();
  toast(t("answerPinned"));
  return true;
}

function renderChat(container) {
  const conversation = currentConversation();
  const page = el("div", { className: "chat-page" });
  const scroll = el("div", { className: "chat-scroll" });
  if (!conversation || conversation.messages.length === 0) {
    const standaloneAi = config.AI_BACKEND === "vercel";
    const welcome = el("section", { className: "chat-welcome" });
    ["tl", "tr", "bl", "br"].forEach((pos) => welcome.append(el("span", { className: `frame-corner frame-corner-${pos}`, "aria-hidden": "true" })));
    const badge = el("div", { className: "eyebrow" });
    badge.append(el("span", { className: "badge-dot", "aria-hidden": "true" }), document.createTextNode("FRAME / INSIGHTS"));
    welcome.append(badge);
    welcome.append(el("h1", { className: "display", text: t("greeting") }));
    welcome.append(el("p", { text: t(standaloneAi ? "standaloneGreetingSub" : "greetingSub") }));
    if (standaloneAi) {
      welcome.append(el("p", { className: "muted", text: t("standaloneAiNote") }));
    }
    const suggestions = el("div", { className: "suggestion-grid" });
    t(standaloneAi ? "standaloneSuggestions" : "suggestions").forEach((question, index) => {
      const button = el("button", { className: "suggestion", type: "button" });
      const categories = standaloneAi
        ? t("standaloneCategories")
        : document.documentElement.lang === "ar"
          ? ["اتجاهات البحث", "النمو", "جودة المحتوى", "التفاعل"]
          : ["SEARCH TRENDS", "GROWTH", "CONTENT QUALITY", "ENGAGEMENT"];
      button.append(el("span", { text: categories[index] || "INSIGHTS" }), document.createTextNode(question));
      button.addEventListener("click", () => sendQuestion(question));
      suggestions.append(button);
    });
    welcome.append(suggestions);
    scroll.append(welcome);
  } else {
    const messages = el("div", { className: "chat-messages" });
    conversation.messages.forEach((message, index) => messages.append(messageNode(message, index)));
    scroll.append(messages);
  }
  const composer = createComposer({ onSend: sendQuestion, onStop: stopGeneration });
  page.append(scroll, composer.element);
  container.replaceChildren(page);
  if (conversation?.messages.length) scroll.scrollTop = scroll.scrollHeight;
  return { page, composer };
}

let currentComposer;
let currentStreamMessage;
let currentStreamNode;

export function showChat(container) {
  const rendered = renderChat(container);
  currentComposer = rendered.composer;
  return rendered;
}

async function sendQuestion(question, reuseQuestion = false) {
  if (state.abortController) return;
  if (!currentConversation()) {
    const conversation = { id: crypto.randomUUID(), title: question.slice(0, 48), messages: [], updatedAt: Date.now() };
    state.conversations = [conversation];
    state.activeConversationId = conversation.id;
  }
  const conversation = currentConversation();
  if (conversation.messages.length === 0 || conversation.title === "New conversation") conversation.title = question.slice(0, 48);
  if (!reuseQuestion) conversation.messages.push({ role: "user", content: question, language: detectLanguage(question) });
  const assistantMessage = { role: "assistant", content: "", streaming: true, steps: [], result: null };
  conversation.messages.push(assistantMessage);
  conversation.updatedAt = Date.now();
  persistState();
  updateSidebar();

  const pageView = document.getElementById("page-view");
  const rendered = showChat(pageView);
  currentComposer = rendered.composer;
  currentComposer.setBusy(true);
  currentStreamMessage = assistantMessage;
  currentStreamNode = pageView.querySelector(".message-assistant");
  state.abortController = new AbortController();
  const onEvent = (event) => {
    if (event.type === "step") assistantMessage.steps.push(event.label);
    if (event.type === "delta") assistantMessage.content += event.text;
    if (event.type === "final") {
      assistantMessage.content = event.text || assistantMessage.content;
      assistantMessage.result = { rows: event.rows || [], chart: event.chart || null };
    }
    refreshCurrentMessage(pageView, conversation);
  };
  try {
    if (config.AI_BACKEND === "vercel") {
      await callAiAgent(question, { signal: state.abortController.signal, onEvent });
    } else {
      await streamDemo(question, onEvent, state.abortController.signal);
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      assistantMessage.content = assistantMessage.content || `I couldn't complete that request: ${error.message}`;
      toast(error.message, "error");
    }
  } finally {
    assistantMessage.streaming = false;
    assistantMessage.steps = [];
    state.abortController = null;
    currentStreamMessage = null;
    currentStreamNode = null;
    persistState();
    showChat(pageView);
    currentComposer?.setBusy(false);
    currentComposer?.focus();
    updateSidebar();
  }
}

function refreshCurrentMessage(pageView, conversation) {
  const messages = pageView.querySelector(".chat-messages");
  if (!messages) return;
  const index = conversation.messages.length - 1;
  const replacement = messageNode(currentStreamMessage, index, false);
  if (currentStreamNode?.isConnected) currentStreamNode.replaceWith(replacement);
  else messages.append(replacement);
  currentStreamNode = replacement;
  const scroll = pageView.querySelector(".chat-scroll");
  if (scroll) scroll.scrollTop = scroll.scrollHeight;
}

function stopGeneration() {
  state.abortController?.abort();
}

async function regenerateAnswer(index) {
  const conversation = currentConversation();
  if (!conversation || state.abortController) return;
  const userMessage = conversation.messages.slice(0, index).reverse().find((message) => message.role === "user");
  if (!userMessage) return;
  conversation.messages.splice(index);
  await sendQuestion(userMessage.content, true);
}

