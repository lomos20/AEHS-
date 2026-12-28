import express from 'express';
import path from 'node:path';
import type http from 'node:http';

export function mountProductionStatic(app: express.Application, rootDir: string, distIndex: string) {
  app.use(
    express.static(path.resolve(rootDir, 'dist'), {
      setHeaders: (res, filePath) => {
        const base = path.basename(filePath);
        if (base === 'index.html' || base === 'sw.js' || base === 'manifest.webmanifest') {
          res.setHeader('Cache-Control', 'no-store, must-revalidate');
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=86400');
        }
      },
    })
  );
  app.use('/src/assets', express.static(path.resolve(rootDir, 'src', 'assets'), { maxAge: '7d' }));
  app.use('/images', express.static(path.resolve(rootDir, 'public', 'images'), { maxAge: '7d' }));
  app.get('*', (req, res) => {
    if (
      req.path.startsWith('/assets/') ||
      req.path.startsWith('/src/assets/') ||
      req.path.startsWith('/images/') ||
      /\.(?:png|jpe?g|webp|svg|ico|gif|pdf|json|js|css|woff2?)$/i.test(req.path)
    ) {
      return res.status(404).end();
    }
    return res.sendFile(distIndex);
  });
}

export async function mountViteOrStaticFallback(
  app: express.Application,
  httpServer: http.Server,
  rootDir: string,
  distIndex: string,
  hasDist: boolean
) {
  app.get('/sw.js', (_req, res) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(
      `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
  await self.registration.unregister();
})()));`
    );
  });
  app.use((req, res, next) => {
    if (req.method === 'GET') {
      if (req.path === '/' || req.path.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-store');
      } else if (/\.(?:png|jpe?g|webp|svg|ico|woff2?)$/i.test(req.path)) {
        res.setHeader('Cache-Control', 'public, max-age=3600');
      }
    }
    next();
  });
  try {
    const { createServer: createViteServer } = await import('vite');
    app.use(
      (
        await createViteServer({
          server: { middlewareMode: true, hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer } },
          appType: 'spa',
        })
      ).middlewares
    );
  } catch (err) {
    if (hasDist) mountProductionStatic(app, rootDir, distIndex);
    else throw err;
  }
}
