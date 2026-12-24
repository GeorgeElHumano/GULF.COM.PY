// Hostile Zone · solo recibe los avisos y abre el juego al tocarlos. No guarda nada en caché ni intercepta la carga.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(String(d.title || 'Hostile Zone').slice(0, 80), {
    body: String(d.body || '').slice(0, 240), tag: String(d.tag || 'hz'), icon: 'icono-192.png', badge: 'icono-192.png', data: { url: String(d.url || '/fps/') },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  // el juego vive en /fps/ (gulf.com.py) o en /hz/ (thebnkrmedia.com): se abre siempre donde se aceptaron los avisos
  const base = new URL(self.registration.scope), url = new URL(base); let d; try { d = new URL((e.notification.data && e.notification.data.url) || '', base); } catch (x) { d = base; }
  if (d.origin === base.origin && (d.pathname.startsWith('/fps/') || d.pathname.startsWith('/hz/'))) url.search = d.search; // nunca abre otra cosa que el juego
  e.waitUntil((async () => {
    const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of l) if (c.url.startsWith(base.href)) { try { await c.focus(); if (url.search && c.navigate) await c.navigate(url.href); return; } catch (x) {} }
    await self.clients.openWindow(url.href);
  })());
});
