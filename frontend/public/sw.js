// Service Worker minimal pour Portalia (PWA)
// Version: 1.0
const CACHE_NAME = 'portalia-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Ne pas intercepter Supabase : auth et realtime doivent passer au réseau
  // pour éviter "Uncaught (in promise) Failed to fetch" dans le SW.
  if (event.request.url.includes('supabase.co')) {
    return;
  }
  event.respondWith(
    fetch(event.request).catch(() => new Response(null, { status: 503, statusText: 'Network error' }))
  );
});
