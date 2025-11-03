// --- Service Worker per Disegno PWA ---

// IMPORTANTE: Aggiorna questo valore per forzare l'aggiornamento
const CACHE_VERSION = 'disegno-sinistri-v1';

const FILES_TO_CACHE = [
    './', // Alias per index.html
    './index.html',
    './manifest.json'
    // Nota: Le icone placeholder sono su un altro dominio e non verranno messe in cache.
    // Quando aggiungi icone locali (es. /icons/icon-192.png), aggiungile a questo array.
];

// 1. Installazione: Mette in cache i file principali dell'app
self.addEventListener('install', (event) => {
    console.log('[SW] Installazione...');
    event.waitUntil(
        caches.open(CACHE_VERSION).then((cache) => {
            console.log('[SW] Caching dei file dell\'app...');
            return cache.addAll(FILES_TO_CACHE);
        })
    );
});

// 2. Attivazione: Pulisce le vecchie cache e prende il controllo
self.addEventListener('activate', (event) => {
    console.log('[SW] Attivazione...');
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    // Se il nome della cache non è quello attuale, eliminala
                    if (cacheName !== CACHE_VERSION) {
                        console.log('[SW] Eliminazione vecchia cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            console.log('[SW] Attivato. Controllo dei client...');
            return self.clients.claim(); // Forza il SW a prendere il controllo
        })
    );
});

// 3. Fetch (Strategia Stale-While-Revalidate)
// Risponde velocemente con la cache, ma poi controlla la rete
// per aggiornamenti e aggiorna la cache per la prossima volta.
self.addEventListener('fetch', (event) => {
    // Ignora richieste non-GET
    if (event.request.method !== 'GET') {
        return;
    }
    
    // Ignora richieste per estensioni Chrome o altri protocolli
    if (!event.request.url.startsWith('http')) {
        return;
    }

    event.respondWith(
        caches.open(CACHE_VERSION).then((cache) => {
            return cache.match(event.request).then((cachedResponse) => {
                
                const fetchPromise = fetch(event.request).then((networkResponse) => {
                    // Se la richiesta ha successo, aggiorna la cache
                    // Clona la risposta perché può essere letta una sola volta
                    cache.put(event.request, networkResponse.clone());
                    return networkResponse;
                }).catch(err => {
                    console.warn('[SW] Fetch fallito:', err);
                    // Non fare nulla se il fetch fallisce, la cache (se c'è) è già stata restituita
                });

                // Restituisci la cache (se trovata) o attendi la rete (se non in cache)
                return cachedResponse || fetchPromise;
            });
        })
    );
});

// 4. Messaggio: Ascolta i messaggi dalla pagina (es. per skipWaiting)
self.addEventListener('message', (event) => {
    if (event.data && event.data.action === 'skipWaiting') {
        console.log('[SW] Ricevuto skipWaiting, attivo subito...');
        self.skipWaiting();
    }
});
