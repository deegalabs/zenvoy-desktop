import { MockService, screenFromHash, screens } from "./mock/model.ts";
import { render } from "./screens.ts";

const service = new MockService();

function showScreen(navigated = false) {
  const screen = screenFromHash(location.hash);
  document.title = screens[screen] + " · Zenvoy402 · Mock data";
  document.body.replaceChildren(render(screen, { service, requestPause }));
  if (navigated) {
    window.scrollTo(0, 0);
    const main = document.querySelector("main");
    if (main) {
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
  }
}

async function requestPause() {
  if (service.status !== "Active") return;
  const original = location.hash;
  const confirmation = service.pause();
  showScreen();
  await confirmation;
  // Leave a newly opened guide, example or directory in place.
  if (!document.querySelector(".actions button:disabled")) return;
  const directory = document.querySelector("dialog[open]");
  if (directory) {
    directory.addEventListener("close", () => showScreen(), { once: true });
  } else if (location.hash === original) {
    location.hash = "paused";
  } else {
    showScreen();
  }
}

window.addEventListener("hashchange", () => showScreen(true));
showScreen();
