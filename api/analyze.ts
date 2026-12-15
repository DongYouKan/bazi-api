import type { VercelRequest, VercelResponse } from '@vercel/node';
import { analyzeBirth, parseBirthInput } from '@bazi/core';

/**
 * Vercel Serverless Function：排盘与财运评分。
 * 算法只在此运行，前端仅拿到计算结果。
 */
export default function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    return;
  }

  const parsed = parseBirthInput(req.body);
  if (!parsed.ok) {
    res.status(400).json({ ok: false, error: parsed.error });
    return;
  }

  try {
    const data = analyzeBirth(parsed.value);
    res.setHeader('Cache-Control', 'public, max-age=1800, s-maxage=86400');
    res.status(200).json({ ok: true, data });
  } catch (err) {
    console.error('[analyze] failed', err);
    res.status(500).json({ ok: false, error: '排盘计算失败，请检查出生信息是否正确' });
  }
}
