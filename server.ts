import express from 'express';
import fs from 'fs';
import http from 'http';
import net from 'net';
import path from 'path';
import {fileURLToPath} from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');
const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));
const isProd =
  process.env.NODE_ENV === 'production' ||
  (hasDistBuild && process.env.DISABLE_HMR !== 'true');

const app = express();
app.use(express.json({limit: '2mb'}));

// Security check to prevent SSRF attacks when proxying user-supplied M3U/stream URLs
function isPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === 'metadata.google.internal'
  ) {
    return true;
  }

  const ipType = net.isIP(lower);
  if (ipType === 4) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
  }
  if (ipType === 6) {
    if (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) {
      return true;
    }
  }
  return false;
}

function validateExternalUrl(raw: unknown): URL | null {
  if (typeof raw !== 'string' || raw.trim().length === 0) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (isPrivateHost(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function rewriteHlsManifest(manifest: string, baseUrl: URL): string {
  const lines = manifest.split(/\r?\n/);
  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        // Rewrite URI="..." inside tags like #EXT-X-KEY or #EXT-X-MAP or #EXT-X-MEDIA
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
          try {
            const abs = new URL(uri, baseUrl);
            if (abs.protocol === 'http:' || abs.protocol === 'https:') {
              return `URI="/api/stream-proxy?url=${encodeURIComponent(abs.toString())}"`;
            }
          } catch {
            // keep original if unparseable
          }
          return `URI="${uri}"`;
        });
      }
      try {
        const abs = new URL(trimmed, baseUrl);
        if (abs.protocol === 'http:' || abs.protocol === 'https:') {
          return `/api/stream-proxy?url=${encodeURIComponent(abs.toString())}`;
        }
      } catch {
        // leave untouched
      }
      return line;
    })
    .join('\n');
}

app.get('/api/health', (_req, res) => {
  res.json({ok: true, app: 'Tete Mod'});
});

// Proxy for fetching remote M3U/M3U8 playlist files (bypasses browser CORS)
app.get('/api/m3u-proxy', async (req, res) => {
  const target = validateExternalUrl(req.query.url);
  if (!target) {
    res.status(400).json({error: 'Geçersiz veya desteklenmeyen M3U bağlantısı.'});
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);
  try {
    const upstream = await fetch(target.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; TeteMod/1.0; +https://tetemod.app)',
        Accept: '*/*',
      },
      redirect: 'follow',
    });

    if (!upstream.ok) {
      res.status(upstream.status).json({error: `Sunucu yanıtı: HTTP ${upstream.status}`});
      return;
    }

    const contentLength = Number(upstream.headers.get('content-length') || 0);
    if (contentLength > 12 * 1024 * 1024) {
      res.status(413).json({error: 'M3U dosyası çok büyük (maks. 12 MB).'});
      return;
    }

    const text = await upstream.text();
    if (text.length > 12 * 1024 * 1024) {
      res.status(413).json({error: 'M3U içeriği çok büyük (maks. 12 MB).'});
      return;
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(text);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Liste alınamadı';
    res.status(502).json({error: `Bağlantı kurulamadı: ${message}`});
  } finally {
    clearTimeout(timeout);
  }
});

// Proxy for live HLS playlists (.m3u8) and video/audio stream segments
app.get('/api/stream-proxy', async (req, res) => {
  const target = validateExternalUrl(req.query.url);
  if (!target) {
    res.status(400).json({error: 'Geçersiz yayın adresi.'});
    return;
  }

  const controller = new AbortController();
  req.on('close', () => controller.abort());
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    const headers: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36',
      Accept: '*/*',
    };
    if (typeof req.headers.range === 'string') {
      headers.Range = req.headers.range;
    }

    const upstream = await fetch(target.toString(), {
      signal: controller.signal,
      headers,
      redirect: 'follow',
    });

    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status).send(`Stream error ${upstream.status}`);
      return;
    }

    const finalUrl = validateExternalUrl(upstream.url) || target;
    const contentType = upstream.headers.get('content-type') || '';
    const isManifest =
      contentType.toLowerCase().includes('mpegurl') ||
      contentType.toLowerCase().includes('x-mpegurl') ||
      finalUrl.pathname.toLowerCase().endsWith('.m3u8') ||
      finalUrl.pathname.toLowerCase().endsWith('.m3u');

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Length, Content-Range');

    if (isManifest) {
      const text = await upstream.text();
      if (text.trimStart().startsWith('#EXTM3U')) {
        const rewritten = rewriteHlsManifest(text, finalUrl);
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(rewritten);
        return;
      }
      res.setHeader('Content-Type', contentType || 'text/plain; charset=utf-8');
      res.send(text);
      return;
    }

    if (contentType) res.setHeader('Content-Type', contentType);
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);
    const acceptRanges = upstream.headers.get('accept-ranges');
    if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);

    res.status(upstream.status);

    if (!upstream.body) {
      res.end();
      return;
    }

    const reader = upstream.body.getReader();
    const pump = async () => {
      try {
        while (true) {
          const {done, value} = await reader.read();
          if (done) break;
          if (!res.writableEnded) {
            res.write(Buffer.from(value));
          } else {
            await reader.cancel();
            break;
          }
        }
      } catch {
        // client aborted or upstream closed
      } finally {
        if (!res.writableEnded) res.end();
      }
    };
    await pump();
  } catch (err) {
    if (!res.headersSent) {
      const message = err instanceof Error ? err.message : 'Akış açılamadı';
      res.status(502).json({error: message});
    }
  } finally {
    clearTimeout(timeout);
  }
});

// Real Turkish music search via iTunes Search API (gives real 30s audio previews & artwork)
app.get('/api/music/search', async (req, res) => {
  const q = typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim() : 'türkçe pop';
  const limit = Math.min(30, Math.max(4, Number(req.query.limit) || 16));
  try {
    const apiUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=TR&media=music&entity=song&limit=${limit}`;
    const response = await fetch(apiUrl, {headers: {'User-Agent': 'TeteMod/1.0'}});
    if (!response.ok) {
      res.status(response.status).json({error: 'Müzik araması başarısız.'});
      return;
    }
    const data = await response.json();
    res.json(data);
  } catch {
    res.status(502).json({error: 'Müzik servisine ulaşılamadı.'});
  }
});

// Real live internet radio search via Radio Browser API
app.get('/api/radio/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const country = typeof req.query.country === 'string' ? req.query.country.trim() : '';
  const tag = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
  try {
    const params = new URLSearchParams({
      limit: '30',
      hidebroken: 'true',
      order: 'clickcount',
      reverse: 'true',
    });
    if (q) {
      params.set('name', q);
    } else if (tag) {
      params.set('tag', tag);
    } else if (country) {
      params.set('countrycode', country);
    } else {
      params.set('countrycode', 'TR');
    }
    const apiUrl = `https://de1.api.radio-browser.info/json/stations/search?${params.toString()}`;
    const response = await fetch(apiUrl, {headers: {'User-Agent': 'TeteMod/1.0'}});
    if (!response.ok) {
      res.status(response.status).json({error: 'Radyo araması başarısız.'});
      return;
    }
    const data = await response.json();
    res.json(data);
  } catch {
    res.status(502).json({error: 'Radyo servisine ulaşılamadı.'});
  }
});

// Real Diyanet-method prayer times via AlAdhan API for Trip view
app.get('/api/prayer-times', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  const city = typeof req.query.city === 'string' && req.query.city.trim() ? req.query.city.trim() : 'Istanbul';

  try {
    const apiUrl =
      Number.isFinite(lat) && Number.isFinite(lon) && lat !== 0 && lon !== 0
        ? `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=13`
        : `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=Turkey&method=13`;
    const response = await fetch(apiUrl, {headers: {'User-Agent': 'TeteMod/1.0'}});
    if (!response.ok) {
      res.status(response.status).json({error: 'Namaz vakitleri alınamadı.'});
      return;
    }
    const data = await response.json();
    res.json(data);
  } catch {
    res.status(502).json({error: 'Vakit servisine ulaşılamadı.'});
  }
});

async function startServer() {
  const server = http.createServer(app);

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true, hmr: false},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Tete Mod server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Tete Mod server:', err);
  process.exit(1);
});
