import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getWikiEnrichedArchiveData } from './src/lib/wikiMedia.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB guard
const WIKI_USER_AGENT = 'TFIArchiveWebApp/1.0 (https://tfi-archive.local)';

function validateWikimediaUrl(rawUrl: string): URL | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  // Strictly allow only HTTPS wikimedia.org / wikipedia.org hosts (blocks SSRF, private IPs, ports, creds)
  if (parsed.protocol !== 'https:') return null;
  if (parsed.port !== '') return null;
  if (parsed.username !== '' || parsed.password !== '') return null;

  const host = parsed.hostname.toLowerCase();
  const allowedHost =
    host === 'wikimedia.org' ||
    host.endsWith('.wikimedia.org') ||
    host === 'wikipedia.org' ||
    host.endsWith('.wikipedia.org');

  if (!allowedHost) return null;
  if (parsed.pathname.includes('..') || parsed.pathname.includes('\\')) return null;

  return parsed;
}

async function fetchWikimediaImageSafe(initialUrl: URL, maxRedirects = 2): Promise<Response | null> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const response = await fetch(currentUrl.toString(), {
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
      headers: {
        'User-Agent': WIKI_USER_AGENT,
        Accept: 'image/avif,image/webp,image/jpeg,image/png,*/*',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) return null;
      const nextUrl = validateWikimediaUrl(new URL(location, currentUrl).toString());
      if (!nextUrl) return null;
      currentUrl = nextUrl;
      continue;
    }

    return response;
  }

  return null;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // CORS-safe Wikimedia image proxy for Three.js WebGL textures (zero API keys)
  app.get('/api/image-proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const validatedUrl = validateWikimediaUrl(rawUrl);

    if (!validatedUrl) {
      res.status(400).json({ error: 'Invalid or disallowed Wikimedia URL' });
      return;
    }

    try {
      const upstream = await fetchWikimediaImageSafe(validatedUrl);
      if (!upstream) {
        res.status(502).json({ error: 'Disallowed upstream redirect' });
        return;
      }

      if (!upstream.ok) {
        res
          .status(upstream.status === 404 ? 404 : 502)
          .json({ error: 'Failed to fetch Wikimedia image' });
        return;
      }

      const contentType = upstream.headers.get('content-type') ?? '';
      if (!contentType.toLowerCase().startsWith('image/')) {
        res.status(415).json({ error: 'Upstream response is not an image' });
        return;
      }

      const contentLengthHeader = upstream.headers.get('content-length');
      if (contentLengthHeader && Number(contentLengthHeader) > MAX_IMAGE_BYTES) {
        res.status(413).json({ error: 'Image exceeds maximum allowed size' });
        return;
      }

      const arrayBuffer = await upstream.arrayBuffer();
      if (arrayBuffer.byteLength > MAX_IMAGE_BYTES) {
        res.status(413).json({ error: 'Image exceeds maximum allowed size' });
        return;
      }

      res.setHeader('Content-Type', contentType);
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.status(200).send(Buffer.from(arrayBuffer));
    } catch {
      res.status(502).json({ error: 'Upstream Wikimedia proxy error' });
    }
  });

  // Keyless Wikipedia/Wikimedia enriched archive endpoint (24-hour server cache)
  app.get('/api/archive', async (_req, res) => {
    try {
      const payload = await getWikiEnrichedArchiveData();
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.status(200).json(payload);
    } catch {
      res.status(500).json({ error: 'Unable to load archive data' });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TFI ARCHIVE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TFI ARCHIVE server:', err);
  process.exit(1);
});
