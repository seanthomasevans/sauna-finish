const cachePrefix = 'evanswood-sauna-helper:' + self.registration.scope + ':';
const cacheName = cachePrefix + 'v7';
const files = [
  './',
  './index.html',
  './guide.html',
  './field.pdf',
  './print.pdf',
  './roof.html',
  './roof-print.pdf',
  './step.html',
  './step-field.pdf',
  './step-print.pdf',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './img/benches-main.jpg',
  './img/benches-screws.jpg',
  './img/felt-manual.jpg',
  './img/front-grid.jpg',
  './img/grids.jpg',
  './img/parts1-row1-left.jpg',
  './img/parts1-row1-right.jpg',
  './img/parts1-row2-left.jpg',
  './img/parts1-row2-right.jpg',
  './img/parts1.jpg',
  './img/parts2-row1-left.jpg',
  './img/parts2-row1-right.jpg',
  './img/parts2-row2-left.jpg',
  './img/parts2-row2-right.jpg',
  './img/parts2-row3-left.jpg',
  './img/parts2-row3-right.jpg',
  './img/parts2.jpg',
  './img/plates.jpg',
  './img/steel-3d.jpg',
  './img/steel-order.jpg',
  './img/supports-16-17.jpg',
  './img/supports-1870.jpg',
  './img/supports-blocks.jpg',
  './img/supports-fix.jpg',
  './img/trim-back.jpg',
  './img/trim-detail.jpg',
  './img/trim-front.jpg',
  './img/vents-detail.jpg',
  './img/vents-main.jpg',
];

self.addEventListener('install', event => {
  const requests = files.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' }));
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName).map(key => caches.delete(key)))
  ).then(() => self.clients.claim()));
});

async function cachedResponse(request, response) {
  const range = request.headers.get('Range');
  if (!range || !new URL(request.url).pathname.endsWith('.pdf')) return response;

  const bytes = await response.arrayBuffer();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const start = match && (match[1] ? Number(match[1]) : Math.max(0, bytes.byteLength - Number(match[2])));
  const end = match && (match[1] && match[2] ? Math.min(bytes.byteLength - 1, Number(match[2])) : bytes.byteLength - 1);
  const headers = new Headers(response.headers);
  headers.delete('Content-Encoding');
  headers.set('Accept-Ranges', 'bytes');

  if (!match || (!match[1] && !match[2]) || start >= bytes.byteLength || end < start) {
    headers.set('Content-Range', 'bytes */' + bytes.byteLength);
    headers.set('Content-Length', '0');
    return new Response(null, { status: 416, headers });
  }

  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + bytes.byteLength);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}

async function serve(request) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok && response.status !== 206) {
      try { await cache.put(request, response.clone()); } catch (error) { /* A full cache can still serve this request. */ }
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cachedResponse(request, cached);
    return Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) {
    event.respondWith(serve(request));
  }
});
