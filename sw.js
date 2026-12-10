const CACHE_NAME = 'jlpt-study-v16';
const ASSETS = [
    './',
    './index.html',
    './adaptive-learning.js',
    './listening-module.js',
    './duckling-auth-sync.js',
    './App.css',
    './Vocab.json',
    './grammar.json',
    './exams.json',
    './achievements.json',
    './manifest.json',
    './icon.png'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

// Network-First strategy: Always fetch latest version when online, fall back to cache when offline
self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;

    const reqUrl = new URL(event.request.url);
    // OAuth-Callbacks, API-Routen und externe Auth/Sync-APIs niemals aus dem Cache bedienen
    if (reqUrl.origin !== self.location.origin) return;
    if (reqUrl.pathname.startsWith('/api/')) return;
    if (reqUrl.searchParams.has('code') || reqUrl.searchParams.has('error')) return;

    event.respondWith(
        fetch(event.request)
            .then(networkResponse => {
                if (networkResponse && networkResponse.status === 200) {
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(event.request, responseClone);
                    });
                }
                return networkResponse;
            })
            .catch(() => {
                return caches.match(event.request, { ignoreSearch: true });
            })
    );
});
