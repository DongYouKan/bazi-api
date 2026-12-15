import express from 'express';
import cors from 'cors';
import compression from 'compression';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { analyzeBirth, parseBirthInput } from '@bazi/core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT ?? 8787);

app.use(cors());
app.use(compression());
app.use(express.json({ limit: '32kb' }));

/* ---------------- 简单内存缓存，避免重复计算 ---------------- */
const cache = new Map<string, unknown>();
const CACHE_LIMIT = 500;

function cacheGet(key: string) {
  return cache.get(key);
}
function cacheSet(key: string, value: unknown) {
  if (cache.size >= CACHE_LIMIT) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, value);
}

/* ---------------- 路由 ---------------- */
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'bazi-wealth', version: 1 });
});

app.post('/api/analyze', (req, res) => {
  const parsed = parseBirthInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ ok: false, error: parsed.error });
    return;
  }

  const key = JSON.stringify(parsed.value) + ':' + new Date().getFullYear();
  const cached = cacheGet(key);
  if (cached) {
    res.json({ ok: true, data: cached });
    return;
  }

  try {
    const result = analyzeBirth(parsed.value);
    cacheSet(key, result);
    res.json({ ok: true, data: result });
  } catch (err) {
    console.error('[analyze] failed', err);
    res.status(500).json({ ok: false, error: '排盘计算失败，请检查出生信息是否正确' });
  }
});

/* ---------------- 生产环境静态资源 ---------------- */
const distDir = path.resolve(__dirname, '../../web/dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[bazi-server] listening on http://localhost:${PORT}`);
});
