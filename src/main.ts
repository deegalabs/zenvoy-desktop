import { MockService, screenFromHash, screens } from "./mock/model.ts";
import { render } from "./screens.ts";

const service = new MockService();
const app = document.getElementById("app")!;
const announcements = document.getElementById("service-status")!;
const menus = [
  [".navigation", window.matchMedia("(max-width: 48rem)")],
  [".topics", window.matchMedia("(max-width: 72rem)")],
] as const;
const headerSize = new ResizeObserver(([entry]) => {
  app.style.setProperty("--header-height", entry.target.getBoundingClientRect().height + "px");
});
let view = new AbortController();

service.addEventListener("change", () => {
  announcements.textContent = service.status;
});

// Reverse tabbing can land behind a sticky header without triggering a scroll.
app.addEventListener("focusin", event => {
  const target = event.target;
  if (!(target instanceof HTMLElement) || !target.closest(".screen, .sheet") || target.closest("header, dialog")) return;
  const margin = parseFloat(getComputedStyle(target).scrollMarginBlockStart);
  if (target.getBoundingClientRect().top < margin) target.scrollIntoView({ block: "start" });
});

function showScreen(navigated = false) {
  view.abort();
  view = new AbortController();
  const screen = screenFromHash(location.hash);
  document.title = screens[screen] + " · Zenvoy402 · Mock data";
  headerSize.disconnect();
  app.replaceChildren(render(screen, { service, signal: view.signal }));
  headerSize.observe(app.querySelector("header")!, { box: "border-box" });
  for (const [selector, narrow] of menus) {
    const menu = app.querySelector<HTMLDetailsElement>(selector);
    if (!menu) continue;
    const adaptMenu = () => {
      const summary = menu.querySelector("summary")!;
      if (narrow.matches && menu.contains(document.activeElement)) summary.focus();
      menu.open = !narrow.matches;
      if (menu.open && document.activeElement === summary) menu.querySelector("a")?.focus();
    };
    adaptMenu();
    narrow.addEventListener("change", adaptMenu, { signal: view.signal });
  }
  const heading = app.querySelector("h1")!;
  heading.tabIndex = -1;
  if (navigated) {
    window.scrollTo(0, 0);
    heading.focus();
  }
}

window.addEventListener("hashchange", () => showScreen(true));
showScreen(Boolean(location.hash));
