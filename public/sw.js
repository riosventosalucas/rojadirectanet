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
