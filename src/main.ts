import { MockService, screenFromHash, screens } from "./mock/model.ts";
import { render } from "./screens.ts";

const service = new MockService();
const app = document.getElementById("app")!;
const announcements = document.getElementById("service-status")!;
let view = new AbortController();

service.addEventListener("change", () => {
  announcements.textContent = service.status;
});

function showScreen(navigated = false) {
  view.abort();
  view = new AbortController();
  const screen = screenFromHash(location.hash);
  document.title = screens[screen] + " · Zenvoy402 · Mock data";
  app.replaceChildren(render(screen, { service, signal: view.signal }));
  const heading = app.querySelector("h1")!;
  heading.tabIndex = -1;
  if (navigated) {
    window.scrollTo(0, 0);
    heading.focus({ preventScroll: true });
  }
}

window.addEventListener("hashchange", () => showScreen(true));
showScreen();
