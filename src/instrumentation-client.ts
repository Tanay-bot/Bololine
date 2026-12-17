// Cookie-free page-view and demo-tap counting. Runs once in the browser before
// the app is interactive, so marketing pages don't need client components.

function send(event: "page_view" | "demo_tap", path: string) {
  try {
    const external = document.referrer && !document.referrer.startsWith(location.origin);
    const payload = JSON.stringify({ event, path, referrer: external ? document.referrer : null });
    if (!navigator.sendBeacon?.("/api/track", new Blob([payload], { type: "text/plain" }))) {
      void fetch("/api/track", { method: "POST", body: payload, keepalive: true });
    }
  } catch {
    // Tracking must never break the page.
  }
}

let lastPath = "";
function pageView(path: string) {
  if (path === lastPath) return;
  lastPath = path;
  send("page_view", path);
}

pageView(location.pathname);

// Any element with data-track="demo_tap" (the call button) counts as a tap.
document.addEventListener(
  "click",
  (e) => {
    const el = (e.target as Element | null)?.closest?.("[data-track='demo_tap']");
    if (el) send("demo_tap", location.pathname);
  },
  { capture: true },
);

export function onRouterTransitionStart(url: string) {
  try {
    pageView(new URL(url, location.origin).pathname);
  } catch {
    // ignore
  }
}
