import type { BirthInput } from './types.ts';

export type ValidateResult = { ok: true; value: BirthInput } | { ok: false; error: string };

/**
 * 校验并规整排盘入参。
 * 服务端与 Serverless 函数共用，保证两端行为一致。
 */
export function parseBirthInput(body: unknown): ValidateResult {
  if (!body || typeof body !== 'object') return { ok: false, error: '请求体格式不正确' };
  const b = body as Record<string, unknown>;

  const calendar = b.calendar === 'lunar' ? 'lunar' : 'solar';
  const gender = b.gender === 'female' ? 'female' : 'male';

  const num = (v: unknown, min: number, max: number): number | null => {
    const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
    if (!Number.isFinite(n) || n < min || n > max) return null;
    return Math.trunc(n);
  };

  const year = num(b.year, 1900, 2100);
  const month = num(b.month, 1, 12);
  const day = num(b.day, 1, 31);
  const hour = num(b.hour ?? 0, 0, 23);
  const minute = num(b.minute ?? 0, 0, 59);

  if (year === null) return { ok: false, error: '出生年份需在 1900-2100 之间' };
  if (month === null) return { ok: false, error: '出生月份需在 1-12 之间' };
  if (day === null) return { ok: false, error: '出生日期需在 1-31 之间' };
  if (hour === null) return { ok: false, error: '出生小时需在 0-23 之间' };
  if (minute === null) return { ok: false, error: '出生分钟需在 0-59 之间' };

  const value: BirthInput = {
    calendar,
    gender,
    year,
    month,
    day,
    hour,
    minute,
    isLeapMonth: b.isLeapMonth === true,
  };

  if (typeof b.longitude === 'number' && Number.isFinite(b.longitude)) {
    value.longitude = b.longitude;
  }

  return { ok: true, value };
}
