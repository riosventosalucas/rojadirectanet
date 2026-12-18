self.addEventListener("install", (e) =>
  e.waitUntil(
    caches.open("r1").then((c) => c.addAll(["/", "/logo.svg", "/192.png"])),
  ),
);
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).pathname.startsWith("/api/")) return;
  e.respondWith(
    fetch(r)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open("r1").then((c) => c.put(r, copy));
        }
        return res;
      })
      .catch(() => caches.match(r)),
  );
});

self.addEventListener("push", (event) => {
  const { id, body } = event.data.json();
  event.waitUntil(
    self.registration.showNotification("Roja Directa NET", {
      body,
      icon: "/192.png",
      tag: "partido-" + id,
      data: { id },
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL("/", self.location.origin);
  url.searchParams.set("partido", event.notification.data.id);
  event.waitUntil(self.clients.openWindow(url.href));
});
