// Service worker unique pour toute l'appli Sport (accueil + chaque sport).
// Réseau d'abord pour recevoir les mises à jour, cache en secours sans réseau (sur le court, en mer...).
var CACHE = 'sport-v11';
var BASE = ['./', './index.html', './manifest.webmanifest', './manifest.json', './myhub-icon.svg', './sante-historique.js', './icon-192.png', './icon-512.png',
  './tennis/', './tennis/index.html', './tennis/icon-192.png',
  './plongee/', './plongee/index.html', './plongee/app.js', './plongee/code.js', './plongee/icone.svg', './plongee/icone-192.png',
  './hyrox/', './hyrox/index.html', './hyrox/icon-192.png',
  './squash/', './squash/index.html', './squash/icon-192.png',
  './sport/', './sport/index.html',
  './sante/', './sante/index.html'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(BASE); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) { return; }
  e.respondWith(
    fetch(e.request).then(function (rep) {
      if (rep.ok) { var copie = rep.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copie); }); }
      return rep;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('./index.html'); });
    })
  );
});
