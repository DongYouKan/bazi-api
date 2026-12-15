import {
  GAN_ELEMENT,
  GAN_YINYANG,
  ZHI_ELEMENT,
  ZHI_HIDDEN_STEMS,
  GENERATES,
  OVERCOMES,
  OVERCOME_BY,
  isTomb,
  clashes,
  harmonizes,
  xings,
  tenGodOf,
  TOMB_HIDDEN_ORDER,
  type TenGodClass,
  type Element,
} from './constants.ts';
import { monthGanZhi, yearGanZhi, type RawChart } from './chart.ts';
import type { BaziAnalysis, MonthlyPoint, PatternProfile, Pillar, YearLevel, YearPoint } from './types.ts';

/* ------------------------------------------------------------------ */
/* 第一部分：自身格局（人格 / 准考证）                                  */
/* ------------------------------------------------------------------ */

interface PatternDetail {
  profile: PatternProfile;
  bodyStrength: number;
  wealthStrength: number;
  rootStrength: number;
  sealStrength: number;
  peerStrength: number;
  dayElement: Element;
}

/** 地支本气五行对应的十神类别 */
function zhiClass(dayElement: Element, zhi: string): TenGodClass {
  const el = ZHI_ELEMENT[zhi];
  if (el === dayElement) return 'peer';
  if (GENERATES[dayElement] === el) return 'output';
  if (OVERCOMES[dayElement] === el) return 'wealth';
  if (OVERCOME_BY[dayElement] === el) return 'officer';
  return 'seal';
}

function analyzePattern(pillars: Pillar[], dayGan: string): PatternDetail {
  const dayElement = GAN_ELEMENT[dayGan];
  const others = pillars.filter((p) => p.label !== '日');

  let wealthStrength = 0;
  let rootStrength = 0;
  let sealStrength = 0;
  let peerStrength = 0;
  let hasWealth = false;
  let hasRoot = false;
  let hasSeal = false;
  let hasPeer = false;

  const weigh = (cls: TenGodClass, weight: number) => {
    if (cls === 'wealth') {
      wealthStrength += weight;
      hasWealth = true;
    } else if (cls === 'seal') {
      sealStrength += weight;
      hasSeal = true;
    } else if (cls === 'peer') {
      peerStrength += weight;
      hasPeer = true;
    }
  };

  for (const p of others) {
    // 天干：字面就是主属性
    weigh(tenGodOf(dayGan, p.gan).className, 1);

    // 地支字面五行
    const zClass = zhiClass(dayElement, p.zhi);
    if (zClass === 'peer') {
      // 地支与日主同五行：即为"根"
      rootStrength += 1.25;
      hasRoot = true;
      peerStrength += 0.6;
      hasPeer = true;
    } else {
      weigh(zClass, 1.1);
    }

    // 地支藏干（中气、余气额外计，本气已由字面覆盖）
    const hidden = p.hiddenStems ?? ZHI_HIDDEN_STEMS[p.zhi] ?? [];
    hidden.slice(1).forEach((stem, idx) => {
      const cls = tenGodOf(dayGan, stem).className;
      const w = idx === 0 ? 0.5 : 0.3;
      if (cls === 'peer') {
        rootStrength += w * 0.6;
        peerStrength += w * 0.4;
        hasRoot = true;
        hasPeer = true;
      } else {
        weigh(cls, w);
      }
    });
  }

  // 日支本身也是命局的一部分
  const dayPillar = pillars.find((p) => p.label === '日')!;
  if (zhiClass(dayElement, dayPillar.zhi) === 'peer') {
    rootStrength += 1.25;
    hasRoot = true;
    peerStrength += 0.6;
    hasPeer = true;
  }

  const tombs = pillars.filter((p) => isTomb(p.zhi)).map((p) => p.zhi);
  const hasYou = pillars.some((p) => p.zhi === '酉');

  const qualified = hasWealth && hasRoot && hasSeal && hasPeer;
  const missing: string[] = [];
  if (!hasWealth) missing.push('财星');
  if (!hasRoot) missing.push('根');
  if (!hasSeal) missing.push('印');
  if (!hasPeer) missing.push('比');

  // 身强身弱（用于判断喜忌）
  const bodyStrength = Math.max(
    0,
    Math.min(1, (rootStrength * 1.15 + peerStrength * 0.95 + sealStrength * 0.85) / 5.4)
  );

  let score = 45;
  score += hasWealth ? 10 : -6;
  const parts = [hasRoot, hasSeal, hasPeer].filter(Boolean).length;
  score += [0, 4, 9, 15][parts];
  score += Math.min(wealthStrength, 3) * 4;
  score += Math.min(rootStrength, 2.5) * 3;
  score += Math.min(sealStrength, 2.5) * 2.5;
  score += Math.min(peerStrength, 2.5) * 1.8;

  if (hasWealth && !hasRoot) score -= 4;
  if (peerStrength >= 4 && wealthStrength <= 1) score -= 7;
  if (wealthStrength >= 4 && rootStrength <= 0.6 && sealStrength <= 0.6) score -= 6;
  if (hasYou) score -= 3;
  if (qualified) score += 4;

  score = Math.max(25, Math.min(95, Math.round(score)));

  const wealthElements = describeWealthElements(dayElement);

  let summary: string;
  if (qualified) {
    summary = `日主${dayGan}${dayElement}，八字中有财星，且根、印、比齐备，属于自带"准考证"的格局：财有来源，也有承接的本钱。`;
  } else if (hasWealth) {
    summary = `日主${dayGan}${dayElement}，命局见财星，但${missing.join('、')}未齐，属于有财可求、需借运补齐的类型。`;
  } else {
    summary = `日主${dayGan}${dayElement}，八字的七个字中未见财星，财不属于本命自带，需要靠食伤生财与大运流年引动。`;
  }

  const profile: PatternProfile = {
    hasWealth,
    hasRoot,
    hasSeal,
    hasPeer,
    qualified,
    missing,
    score,
    summary,
    wealthElements,
    tombs,
  };

  return {
    profile,
    bodyStrength,
    wealthStrength,
    rootStrength,
    sealStrength,
    peerStrength,
    dayElement,
  };
}

function describeWealthElements(dayElement: Element): string {
  const target = OVERCOMES[dayElement];
  const ganMap: Record<Element, string> = { 木: '甲乙', 火: '丙丁', 土: '戊己', 金: '庚辛', 水: '壬癸' };
  const zhiMap: Record<Element, string> = { 木: '寅卯', 火: '巳午', 土: '辰戌丑未', 金: '申酉', 水: '亥子' };
  return `${target}（${ganMap[target]}、${zhiMap[target]}）`;
}

/* ------------------------------------------------------------------ */
/* 第二部分：天时（大运 + 流年）                                        */
/* ------------------------------------------------------------------ */

type Bucket = Record<TenGodClass | 'root', number>;

function lerpBucket(strong: Bucket, weak: Bucket, strength: number): Bucket {
  const out = {} as Bucket;
  (Object.keys(strong) as Array<keyof Bucket>).forEach((k) => {
    out[k] = weak[k] + (strong[k] - weak[k]) * strength;
  });
  return out;
}

const GAN_STRONG: Bucket = { wealth: 17, output: 11, officer: 5, seal: 2, peer: -4, root: 0 };
const GAN_WEAK: Bucket = { wealth: 6, output: 3, officer: -8, seal: 12, peer: 8, root: 0 };
const ZHI_STRONG: Bucket = { wealth: 11, output: 7, officer: 4, seal: 2, peer: -3, root: 9 };
const ZHI_WEAK: Bucket = { wealth: 4, output: 3, officer: -7, seal: 8, peer: 7, root: 7 };

interface TimingResult {
  delta: number;
  signals: string[];
  headlineCandidates: Array<{ text: string; weight: number }>;
}

/** 计算某组干支（流年 / 大运 / 流月）带来的天时增量 */
function timingDelta(
  dayGan: string,
  dayElement: Element,
  gz: string,
  strength: number,
  scale: number,
  scope: string = '流年'
): TimingResult {
  const gan = gz.charAt(0);
  const zhi = gz.charAt(1);
  const signals: string[] = [];
  const headlineCandidates: Array<{ text: string; weight: number }> = [];

  const ganBucket = lerpBucket(GAN_STRONG, GAN_WEAK, strength);
  const zhiBucket = lerpBucket(ZHI_STRONG, ZHI_WEAK, strength);

  const gGod = tenGodOf(dayGan, gan);
  let delta = ganBucket[gGod.className] * scale;

  if (gGod.className === 'wealth') {
    signals.push(`${scope}天干${gan}为${gGod.name}透出，财星见于天时`);
    headlineCandidates.push({ text: `${gGod.name}透干`, weight: 3 + Math.max(0, delta) / 6 });
  } else if (gGod.className === 'output') {
    signals.push(`${scope}天干${gan}为${gGod.name}，食伤生财，靠输出与行动换结果`);
    headlineCandidates.push({ text: '食伤生财', weight: 2 + Math.max(0, delta) / 8 });
  } else if (gGod.className === 'seal') {
    signals.push(`${scope}天干${gan}为${gGod.name}，印星护身，宜蓄势与积累`);
  } else if (gGod.className === 'peer') {
    signals.push(`${scope}天干${gan}为${gGod.name}，比劫临门，合作可成亦要防分利`);
  } else {
    signals.push(`${scope}天干${gan}为${gGod.name}，官杀临身，财随责任与压力而来`);
  }

  // 地支本气
  const zClass = zhiClass(dayElement, zhi);
  if (zClass === 'peer') {
    delta += zhiBucket.root * scale;
    signals.push(`${scope}地支${zhi}为日主之根，力量落地`);
    headlineCandidates.push({ text: '得根落地', weight: 2.4 });
  } else {
    delta += zhiBucket[zClass] * scale;
    if (zClass === 'wealth') {
      signals.push(`${scope}地支${zhi}本气属财，财有实体依托`);
      headlineCandidates.push({ text: '财星得地', weight: 2.8 });
    }
  }

  // 藏干
  const hidden = ZHI_HIDDEN_STEMS[zhi] ?? [];
  hidden.slice(1).forEach((stem, idx) => {
    const cls = tenGodOf(dayGan, stem).className;
    const w = (idx === 0 ? 0.55 : 0.35) * scale;
    if (cls === 'peer') {
      delta += zhiBucket.root * w * 0.7;
    } else {
      delta += zhiBucket[cls] * w;
    }
    if (cls === 'wealth') {
      signals.push(`${zhi}中藏${stem}，为暗财`);
    }
  });

  return { delta, signals, headlineCandidates };
}

/* ------------------------------------------------------------------ */
/* 第三部分：地利（墓库做功）                                          */
/* ------------------------------------------------------------------ */

interface EarthResult {
  delta: number;
  signals: string[];
  headlineCandidates: Array<{ text: string; weight: number }>;
}

function earthDelta(pillars: Pillar[], gz: string, scale: number, scope: string = '流年'): EarthResult {
  const zhi = gz.charAt(1);
  const gan = gz.charAt(0);
  const signals: string[] = [];
  const headlineCandidates: Array<{ text: string; weight: number }> = [];

  const chartTombs = pillars.map((p) => p.zhi).filter(isTomb);
  const chartZhis = pillars.map((p) => p.zhi);

  let delta = 0;

  // 本身为墓库年
  if (isTomb(zhi)) {
    delta += 4 * scale;
    signals.push(`${zhi}为墓库，外部环境本身占一分地利`);
  }

  // 命局带库：以冲为喜、以合为忌
  for (const tomb of chartTombs) {
    if (clashes(tomb, zhi)) {
      delta += 10 * scale;
      signals.push(`${scope}${zhi}冲命局${tomb}，刑冲开库，力量最强`);
      headlineCandidates.push({ text: '冲开财库', weight: 4.2 });
    } else if (xings(tomb, zhi)) {
      delta += 4 * scale;
      signals.push(`${scope}${zhi}刑命局${tomb}，引动库门，机会伴随波折`);
      headlineCandidates.push({ text: '刑动库门', weight: 2.2 });
    } else if (harmonizes(tomb, zhi)) {
      delta -= 10 * scale;
      signals.push(`${scope}${zhi}与命局${tomb}六合，库门被合闭，好事暂缓`);
      headlineCandidates.push({ text: '合闭库门', weight: 3.4 });
    }
  }

  // 命局无库：命局整体与墓库互动
  if (chartTombs.length === 0 && isTomb(zhi)) {
    const clashSource = chartZhis.find((z) => clashes(z, zhi));
    const harmonySource = chartZhis.find((z) => harmonizes(z, zhi));
    if (clashSource) {
      delta += 6 * scale;
      signals.push(`命局${clashSource}与${scope}${zhi}相冲，隔空开库`);
      headlineCandidates.push({ text: '隔空开库', weight: 3.0 });
    }
    if (harmonySource) {
      delta -= 5 * scale;
      signals.push(`命局${harmonySource}与${scope}${zhi}相合，开而复闭`);
    }
  }

  // 透干引库
  if (isTomb(zhi) && TOMB_HIDDEN_ORDER.includes(gan)) {
    delta += 3 * scale;
    signals.push(`${scope}天干${gan}透出墓库藏干，透干引库，可捡漏得利`);
    headlineCandidates.push({ text: '透干引库', weight: 2.6 });
  }

  return { delta, signals, headlineCandidates };
}

/* ------------------------------------------------------------------ */
/* 综合打分                                                            */
/* ------------------------------------------------------------------ */

function levelOf(score: number): YearLevel {
  if (score >= 80) return '大旺';
  if (score >= 66) return '旺';
  if (score >= 52) return '平顺';
  if (score >= 38) return '平淡';
  return '承压';
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickHeadline(candidates: Array<{ text: string; weight: number }>, fallback: string): string {
  if (candidates.length === 0) return fallback;
  return [...candidates].sort((a, b) => b.weight - a.weight)[0].text;
}

interface YearContext {
  dayGan: string;
  dayElement: Element;
  pillars: Pillar[];
  patternScore: number;
  bodyStrength: number;
  daYun: RawChart['daYun'];
  birthYear: number;
}

interface YearRaw {
  year: number;
  age: number;
  ganZhi: string;
  luckIndex: number;
  delta: number;
  timingTotal: number;
  earthTotal: number;
  signals: string[];
  headlineCandidates: Array<{ text: string; weight: number }>;
  monthlyRaw: Array<{ month: number; ganZhi: string; raw: number }>;
}

/** 第一阶段：只计算原始增量，不做归一化 */
function computeYearRaw(ctx: YearContext, year: number, gz: string): YearRaw {
  const daYun = ctx.daYun.find((d) => year >= d.startYear && year <= d.endYear);
  const age = year - ctx.birthYear + 1;

  const yearTiming = timingDelta(ctx.dayGan, ctx.dayElement, gz, ctx.bodyStrength, 1, '流年');
  const yearEarth = earthDelta(ctx.pillars, gz, 1, '流年');

  let luckTiming: TimingResult = { delta: 0, signals: [], headlineCandidates: [] };
  let luckEarth: EarthResult = { delta: 0, signals: [], headlineCandidates: [] };
  if (daYun) {
    luckTiming = timingDelta(ctx.dayGan, ctx.dayElement, daYun.ganZhi, ctx.bodyStrength, 0.5, '大运');
    luckEarth = earthDelta(ctx.pillars, daYun.ganZhi, 0.45, '大运');
    if (clashes(daYun.zhi, gz.charAt(1))) {
      yearTiming.delta -= 3;
      yearTiming.signals.push('大运与流年相冲，节奏易被外力打断');
    } else if (harmonizes(daYun.zhi, gz.charAt(1))) {
      yearTiming.delta += 2.5;
      yearTiming.signals.push('大运与流年相合，环境配合度高');
    }
  }

  const timingTotal = yearTiming.delta + luckTiming.delta;
  const earthTotal = yearEarth.delta + luckEarth.delta;

  // 12 个流月的原始增量
  const monthlyRaw: Array<{ month: number; ganZhi: string; raw: number }> = [];
  for (let m = 1; m <= 12; m += 1) {
    const monthGz = monthGanZhi(year, m);
    const mt = timingDelta(ctx.dayGan, ctx.dayElement, monthGz, ctx.bodyStrength, 0.62, '流月');
    const me = earthDelta(ctx.pillars, monthGz, 0.5, '流月');
    let mDelta = mt.delta + me.delta * 0.7;
    const mZhi = monthGz.charAt(1);
    if (clashes(mZhi, gz.charAt(1))) mDelta -= 2.5;
    if (harmonizes(mZhi, gz.charAt(1))) mDelta += 2;
    monthlyRaw.push({ month: m, ganZhi: monthGz, raw: mDelta });
  }

  return {
    year,
    age,
    ganZhi: gz,
    luckIndex: daYun ? ctx.daYun.indexOf(daYun) : -1,
    delta: timingTotal * 1.1 + earthTotal * 0.85,
    timingTotal,
    earthTotal,
    signals: [...yearTiming.signals, ...luckTiming.signals, ...yearEarth.signals, ...luckEarth.signals],
    headlineCandidates: [
      ...yearTiming.headlineCandidates,
      ...luckTiming.headlineCandidates,
      ...yearEarth.headlineCandidates,
    ],
    monthlyRaw,
  };
}

interface Stats {
  mean: number;
  stdev: number;
}

/** 第二阶段：以本人一生均值为基准做标准化，得出 0-100 分与 K 线 */
function finalizeYear(
  ctx: YearContext,
  raw: YearRaw,
  stats: { delta: Stats; timing: Stats; earth: Stats }
): { point: YearPoint; monthly: MonthlyPoint[] } {
  const patternOffset = (ctx.patternScore - 70) * 0.5;
  const z = (raw.delta - stats.delta.mean) / stats.delta.stdev;
  const score = Math.round(clamp(50 + patternOffset + z * 14, 12, 96));

  const meanMonth = raw.monthlyRaw.reduce((sum, m) => sum + m.raw, 0) / raw.monthlyRaw.length;
  const monthly: MonthlyPoint[] = raw.monthlyRaw.map((m) => ({
    month: m.month,
    ganZhi: m.ganZhi,
    score: Math.round(clamp(score + (m.raw - meanMonth) * 1.35, 4, 99)),
  }));

  const sorted = [...monthly].sort((a, b) => b.score - a.score);
  const bestMonth = sorted[0];
  const worstMonth = sorted[sorted.length - 1];

  const point: YearPoint = {
    year: raw.year,
    age: raw.age,
    ganZhi: raw.ganZhi,
    open: monthly[0].score,
    close: monthly[monthly.length - 1].score,
    high: Math.max(...monthly.map((m) => m.score)),
    low: Math.min(...monthly.map((m) => m.score)),
    score,
    luckIndex: raw.luckIndex,
    bestMonth: { month: bestMonth.month, ganZhi: bestMonth.ganZhi, score: bestMonth.score },
    worstMonth: { month: worstMonth.month, ganZhi: worstMonth.ganZhi, score: worstMonth.score },
    signals: raw.signals,
    dimensions: {
      pattern: ctx.patternScore,
      timing: Math.round(
        clamp(50 + ((raw.timingTotal - stats.timing.mean) / stats.timing.stdev) * 13, 5, 98)
      ),
      earth: Math.round(
        clamp(50 + ((raw.earthTotal - stats.earth.mean) / stats.earth.stdev) * 13, 5, 98)
      ),
    },
    level: levelOf(score),
    headline: pickHeadline(
      raw.headlineCandidates,
      score >= 52 ? '平稳推进' : '蓄力待发'
    ),
    monthly,
  };

  return { point, monthly };
}

function meanOf(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function stdevOf(values: number[], mean: number): number {
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/* ------------------------------------------------------------------ */
/* 对外主流程                                                          */
/* ------------------------------------------------------------------ */

export interface AnalyzeOptions {
  /** 展示年份数量，默认 90 年（虚岁 1-90） */
  span?: number;
  /** 当前年份，用于取"当年" */
  now?: number;
}

export function analyze(chart: RawChart, options: AnalyzeOptions = {}): BaziAnalysis {
  const span = options.span ?? 90;
  const now = options.now ?? new Date().getFullYear();

  const patternDetail = analyzePattern(chart.pillars, chart.dayMasterGan);
  const ctx: YearContext = {
    dayGan: chart.dayMasterGan,
    dayElement: patternDetail.dayElement,
    pillars: chart.pillars,
    patternScore: patternDetail.profile.score,
    bodyStrength: patternDetail.bodyStrength,
    daYun: chart.daYun,
    birthYear: chart.birthYear,
  };

  // 第一阶段：计算逐年原始增量
  const rawYears: YearRaw[] = [];
  for (let i = 0; i < span; i += 1) {
    const year = chart.birthYear + i;
    rawYears.push(computeYearRaw(ctx, year, yearGanZhi(year)));
  }

  // 以本人一生为基准标准化：格局决定水平，运程决定起伏
  const deltas = rawYears.map((r) => r.delta);
  const deltaMean = meanOf(deltas);
  const timings = rawYears.map((r) => r.timingTotal);
  const timingMean = meanOf(timings);
  const earths = rawYears.map((r) => r.earthTotal);
  const earthMean = meanOf(earths);
  const stats = {
    delta: { mean: deltaMean, stdev: Math.max(stdevOf(deltas, deltaMean), 4) },
    timing: { mean: timingMean, stdev: Math.max(stdevOf(timings, timingMean), 2) },
    earth: { mean: earthMean, stdev: Math.max(stdevOf(earths, earthMean), 1.5) },
  };

  const years: YearPoint[] = [];
  const monthlyByYear = new Map<number, MonthlyPoint[]>();
  for (const raw of rawYears) {
    const { point, monthly } = finalizeYear(ctx, raw, stats);
    years.push(point);
    monthlyByYear.set(raw.year, monthly);
  }

  // 大运阶段分
  const luckPillars = chart.daYun.map((d, idx) => {
    const inRange = years.filter((y) => y.year >= d.startYear && y.year <= d.endYear);
    const score =
      inRange.length > 0
        ? Math.round(inRange.reduce((sum, y) => sum + y.score, 0) / inRange.length)
        : 50;
    const t = timingDelta(ctx.dayGan, ctx.dayElement, d.ganZhi, patternDetail.bodyStrength, 1, '大运');
    const e = earthDelta(chart.pillars, d.ganZhi, 0.8, '大运');
    const headline = pickHeadline(
      [...t.headlineCandidates, ...e.headlineCandidates],
      score >= 60 ? '稳步积累' : '守成蓄力'
    );
    return {
      index: idx,
      ganZhi: d.ganZhi,
      gan: d.gan,
      zhi: d.zhi,
      startAge: d.startAge,
      endAge: d.endAge,
      startYear: d.startYear,
      endYear: d.endYear,
      score,
      theme: headline,
    };
  });

  const avgYearScore = years.reduce((sum, y) => sum + y.score, 0) / years.length;
  const overallScore = Math.round(
    clamp(patternDetail.profile.score * 0.4 + avgYearScore * 0.6, 10, 97)
  );

  let currentYearPoint = years.find((y) => y.year === now);
  let currentMonthly = monthlyByYear.get(now);
  if (!currentYearPoint || !currentMonthly) {
    const raw = computeYearRaw(ctx, now, yearGanZhi(now));
    const finalized = finalizeYear(ctx, raw, stats);
    currentYearPoint = finalized.point;
    currentMonthly = finalized.monthly;
  }
  const monthly: MonthlyPoint[] = currentMonthly;

  // 五行分布（含藏干）
  const elementCount: Record<string, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const p of chart.pillars) {
    elementCount[GAN_ELEMENT[p.gan]] += 1;
    elementCount[ZHI_ELEMENT[p.zhi]] += 1;
    for (const h of p.hiddenStems ?? []) {
      elementCount[GAN_ELEMENT[h]] += 0.35;
    }
  }
  const totalElement = Object.values(elementCount).reduce((a, b) => a + b, 0);
  const elements = Object.entries(elementCount).map(([element, count]) => ({
    element,
    count: Math.round(count * 100) / 100,
    ratio: Math.round((count / totalElement) * 1000) / 10,
  }));

  return {
    input: {
      calendar: chart.calendar,
      gender: chart.gender,
      solar: chart.solar,
      lunar: chart.lunar,
      qiYun: chart.qiYun,
    },
    chart: {
      pillars: chart.pillars,
      dayMaster: {
        gan: chart.dayMasterGan,
        element: patternDetail.dayElement,
        yinYang: GAN_YINYANG[chart.dayMasterGan],
      },
      eightCharacters: chart.pillars.map((p) => p.ganZhi).join(' '),
    },
    pattern: patternDetail.profile,
    overallScore,
    overallLevel: levelOf(overallScore),
    luckPillars,
    years,
    current: { ...currentYearPoint, monthly },
    elements,
    generatedAt: new Date().toISOString(),
  };
}
