// Ancien service worker propre au tennis : remplacé par celui de l'appli Sport (../sw.js).
// Il se désinstalle de lui-même chez ceux qui l'avaient déjà.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (cles) { return Promise.all(cles.filter(function (k) { return k.indexOf('tennis-stats') === 0; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.registration.unregister(); })
  );
});
