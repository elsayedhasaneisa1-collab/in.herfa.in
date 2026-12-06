/* حِرفتي service worker — offline shell + static asset cache.
   Personalized routes (dashboard/account/api) are never cached. */
const VERSION = "hirfati-b665d4c96b-s3";
const STATIC_CACHE = `${VERSION}-static`;
const OFFLINE_URL = "/offline.html";

const PRECACHE = [
  OFFLINE_URL,
  "/images/states/offline.png",
  "/brand/house-tools.svg",
  "/brand/craft-community.svg",
  "/brand/logo.png",
  "/brand/logo-light.png",
  "/brand/icon-192.png",
  "/brand/icon-512.png",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => /^hirfa(?:ti)?-/.test(k) && !k.startsWith(VERSION)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

function isPrivate(url) {
  return (
    url.pathname.startsWith("/notifications") ||
    url.pathname.startsWith("/join-team") ||
    url.pathname.startsWith("/dashboard") ||
    url.pathname.startsWith("/account") ||
    url.pathname.startsWith("/api") ||
    url.pathname.startsWith("/track") ||
    url.pathname.startsWith("/login") ||
    url.pathname.startsWith("/register")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isPrivate(url)) return;

  // Static assets: cache-first
  if (
    url.pathname.startsWith("/_next/static") ||
    url.pathname.startsWith("/brand/") ||
    url.pathname.startsWith("/images/") ||
    /\.(png|jpg|jpeg|webp|svg|woff2?|css|js)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) { const copy = res.clone(); event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.put(request, copy))); }
            return res;
          }),
      ),
    );
    return;
  }

  // Do not persist personalized HTML or React Server Component responses.
  if (request.mode === "navigate") event.respondWith(fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) || Response.error()));
});

/* ── Web Push ─────────────────────────────────────────────────────────────
   Payload: { title, body, link, tag }. Links are same-origin paths only. */
function safePath(link) {
  return typeof link === "string" && link.startsWith("/") && !link.startsWith("//") ? link : "/notifications";
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "حِرفتي", body: event.data ? event.data.text() : "" };
  }
  const title = String(data.title || "حِرفتي").slice(0, 120);
  const options = {
    body: String(data.body || "").slice(0, 240),
    icon: "/brand/icon-192.png",
    badge: "/brand/icon-192.png",
    dir: "rtl",
    lang: "ar",
    tag: data.tag ? `hirfati-${String(data.tag).slice(0, 40)}` : undefined,
    renotify: Boolean(data.tag),
    data: { link: safePath(data.link) },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(safePath(event.notification.data && event.notification.data.link), self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          return client.focus().then((c) => (c && "navigate" in c ? c.navigate(target) : undefined));
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});

// Browser rotated the subscription: re-register it with the server (session cookie is sent).
self.addEventListener("pushsubscriptionchange", (event) => {
  const old = event.oldSubscription;
  const key = old && old.options ? old.options.applicationServerKey : null;
  if (!key) return;
  event.waitUntil(
    self.registration.pushManager
      .subscribe({ userVisibleOnly: true, applicationServerKey: key })
      .then((sub) =>
        fetch("/api/push/subscribe", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(sub.toJSON()),
        }),
      )
      .catch(() => undefined),
  );
});
