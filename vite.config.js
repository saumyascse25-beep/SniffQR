import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import domainAge from './api/domainAge.js';
import safeBrowsing from './api/safeBrowsing.js';
import expandUrl from './api/expandUrl.js';

const routeHandlers = { '/domainAge': domainAge, '/safeBrowsing': safeBrowsing, '/expandUrl': expandUrl };

function localApi() {
  return {
    name: 'sniffqr-local-api',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res, next) => {
        const handler = routeHandlers[(req.url || '').split('?')[0]];
        if (!handler) return next();
        if (req.method !== 'POST') return handler(req, res);
        try {
          let body = '';
          for await (const chunk of req) {
            body += chunk;
            if (body.length > 8192) return res.writeHead(413).end();
          }
          req.body = JSON.parse(body || '{}');
          return await handler(req, res);
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Invalid request body.' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (!process.env.GOOGLE_SAFE_BROWSING_API_KEY && env.GOOGLE_SAFE_BROWSING_API_KEY) process.env.GOOGLE_SAFE_BROWSING_API_KEY = env.GOOGLE_SAFE_BROWSING_API_KEY;
  return { plugins:[react(), localApi()], test:{environment:'node'} };
});
