/* AEHS Service Worker extension: Background Sync replay & Web Push notifications */
const AEHS_SYNC_TAGS = new Set(['aehs-sync-all', 'aehs-sync-mutations', 'aehs-sync-ai']);

self.addEventListener('sync', (event) => {
  if (!event || !AEHS_SYNC_TAGS.has(event.tag)) return;
  event.waitUntil(
    (async () => {
      const clientsList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      if (clientsList.length > 0) {
        for (const client of clientsList) {
          client.postMessage({ type: 'AEHS_TRIGGER_SYNC', tag: event.tag });
        }
        return;
      }
      // Headless fallback replay when app window is closed: drain AI queue from IndexedDB directly
      await replayOfflineAiQueueFromIdb();
    })()
  );
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { notification: { title: 'Académie AEHS', body: event.data ? event.data.text() : '' } };
  }
  const notif = payload.notification || {};
  const title = notif.title || payload.title || 'Académie AEHS · Rappel d’étude';
  const body =
    notif.body ||
    payload.body ||
    'Reprends ta séance ou ta révision espacée SM-2 pour maintenir ta série.';
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/favicon-64x64.png',
      tag: 'aehs-study-reminder',
      data: { url: (payload.data && payload.data.url) || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    (async () => {
      const clientsList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of clientsList) {
        if ('focus' in client) {
          await client.focus();
          return;
        }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});

function openIdbReadWrite() {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open('aehs_offline_v1', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function replayOfflineAiQueueFromIdb() {
  const db = await openIdbReadWrite();
  if (!db) return;
  try {
    const tasks = await new Promise((resolve) => {
      const tx = db.transaction('snapshots', 'readonly');
      const getReq = tx.objectStore('snapshots').get('ai_queue');
      getReq.onsuccess = () => resolve(Array.isArray(getReq.result) ? getReq.result : []);
      getReq.onerror = () => resolve([]);
    });
    if (!tasks || tasks.length === 0) return;

    const remaining = [];
    for (const task of tasks) {
      try {
        const resp = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            personaId: task.personaId || 'prof_general',
            mode: task.mode || 'ask',
            stageTitle: task.stageTitle || 'AEHS',
            courseName: task.courseName || 'Cours AEHS',
            message: task.message || '',
          }),
        });
        if (!resp.ok) remaining.push(task);
      } catch {
        remaining.push(task);
      }
    }

    await new Promise((resolve) => {
      const tx = db.transaction('snapshots', 'readwrite');
      tx.objectStore('snapshots').put(remaining, 'ai_queue');
      tx.oncomplete = () => resolve(undefined);
      tx.onerror = () => resolve(undefined);
    });
  } finally {
    db.close();
  }
}
