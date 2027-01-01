/* Notificações da Alexandria (importado pelo service worker gerado pelo Vite PWA). */
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'Alexandria';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || 'Hora de estudar!',
      icon: 'renaissance/marca/icon-192.png',
      badge: 'renaissance/marca/monochrome-512.png',
      tag: data.tag || 'miller-minute',
      renotify: true,
      data: { url: data.url || './' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});

// Web Share Target no Android: recebe o POST localmente. O fragmento nunca vai para o servidor.
self.addEventListener('fetch', (event) => {
  const target = new URL('compartilhar', self.registration.scope);
  if (event.request.method !== 'POST' || event.request.url !== target.href) return;
  event.respondWith((async () => {
    const home = new URL(self.registration.scope);
    try {
      const form = await event.request.formData();
      const text = ['title', 'text', 'url']
        .map((field) => String(form.get(field) || '').trim())
        .filter((part, index, parts) => part && parts.indexOf(part) === index)
        .join('\n');
      home.hash = new URLSearchParams({ anotar: text }).toString();
    } catch {
      home.hash = 'anotar=';
    }
    return Response.redirect(home.href, 303);
  })());
});
