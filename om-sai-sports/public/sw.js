self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "New order", body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "New order";
  const orderId = data.orderId || null;
  const tag = data.tag || (orderId ? `order-${orderId}` : "regular-order");
  const options = {
    body: data.body || "You have a new regular customer order.",
    icon: data.icon || "/apple-touch-icon.png",
    badge: data.badge || "/favicon.png",
    data: { url: data.url || "/admin/regular-orders", orderId },
    tag,
    renotify: true,
    vibrate: [200, 100, 200],
    timestamp: Date.now(),
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/admin/regular-orders";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (new URL(client.url).origin !== self.location.origin) continue;
        if ("navigate" in client && client.url.split("#")[0] !== new URL(target, self.location.origin).href) {
          client.navigate(target).catch(() => {});
        }
        if ("focus" in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
      return undefined;
    }),
  );
});
