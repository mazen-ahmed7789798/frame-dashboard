import { state } from "./state.js";
import { showChat } from "./ui/chat.js";
import { showOverview } from "./ui/overview.js";
import { showExplorer } from "./ui/explorer.js";
import { showSettings } from "./ui/settings.js";
import { updateSidebar } from "./ui/sidebar.js";

const routes = new Set(["chat", "overview", "users", "searches", "playlists", "settings"]);

export async function renderRoute(callbacks = {}) {
  const requested = window.location.hash.replace(/^#\/?/, "").split("/")[0] || "chat";
  state.route = routes.has(requested) ? requested : "chat";
  if (state.route !== requested) window.location.hash = "chat";
  updateSidebar();
  const view = document.getElementById("page-view");
  if (state.route === "chat") showChat(view);
  else if (state.route === "overview") await showOverview(view);
  else if (["users", "searches", "playlists"].includes(state.route)) await showExplorer(view, state.route);
  else showSettings(view, callbacks);
}
