// Retirement worker for older installations. app.js already unregisters CHIEF
// workers. Never cache private API responses or reinstall missing assets.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("chief-cache"))
      .map((key) => caches.delete(key)));
    await self.registration.unregister();
  })());
});
