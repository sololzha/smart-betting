// Réseau d'abord, copie locale en secours : l'application s'ouvre même sans connexion.
const COPIE = 'foot-ia-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', evenement => evenement.waitUntil(
  caches.keys().then(noms => Promise.all(noms.filter(nom => nom.startsWith('foot-ia-') && nom !== COPIE).map(nom => caches.delete(nom)))).then(() => self.clients.claim())));
self.addEventListener('fetch', evenement => {
  const {request} = evenement;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  evenement.respondWith(fetch(request).then(reponse => {
    if (reponse.ok) { const double = reponse.clone(); evenement.waitUntil(caches.open(COPIE).then(copie => copie.put(request, double))); }
    return reponse;
  }).catch(async () => (await caches.match(request)) ?? Response.error()));
});
