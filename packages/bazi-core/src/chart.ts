import lunarPkg from 'lunar-javascript';
import { GAN_ELEMENT, ZHI_ELEMENT, ZHI_HIDDEN_STEMS, GAN_YINYANG, tenGodOf } from './constants.ts';
import type { BirthInput, Pillar } from './types.ts';

const { Solar, Lunar } = lunarPkg;

export interface RawChart {
  calendar: 'solar' | 'lunar';
  gender: 'male' | 'female';
  solar: { year: number; month: number; day: number; hour: number; minute: number };
  lunar: { year: number; month: number; day: number; isLeapMonth: boolean; text: string };
  pillars: Pillar[];
  dayMasterGan: string;
  qiYun: { years: number; months: number; days: number; text: string };
  daYun: Array<{
    ganZhi: string;
    gan: string;
    zhi: string;
    startAge: number;
    endAge: number;
    startYear: number;
    endYear: number;
  }>;
  /** 出生公历年 */
  birthYear: number;
}

/**
 * 均时差（分钟），用于真太阳时换算。近似公式，精度约 ±0.5 分钟。
 */
function equationOfTime(dayOfYear: number): number {
  const b = (2 * Math.PI * (dayOfYear - 81)) / 364;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

function daysInYear(year: number): number {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
}

function dayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1);
  const cur = Date.UTC(year, month - 1, day);
  return Math.floor((cur - start) / 86400000) + 1;
}

/** 将输入换算为"用于定时柱"的本地钟表时间 */
function resolveClockTime(input: BirthInput): { hour: number; minute: number } {
  let { hour, minute } = input;
  if (typeof input.longitude === 'number' && Number.isFinite(input.longitude)) {
    // 东八区标准经线 120°E
    const longitudeMinutes = (input.longitude - 120) * 4;
    const eot = equationOfTime(dayOfYear(input.year, input.month, input.day));
    const totalMinutes = hour * 60 + minute + longitudeMinutes + eot;
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    hour = Math.floor(normalized / 60);
    minute = Math.round(normalized % 60);
    if (minute === 60) {
      minute = 0;
      hour = (hour + 1) % 24;
    }
  }
  return { hour, minute };
}

export function buildChart(input: BirthInput): RawChart {
  const clock = resolveClockTime(input);

  let solarObj: any;
  if (input.calendar === 'lunar') {
    const lunarMonth = input.isLeapMonth ? -input.month : input.month;
    const lunarObj = Lunar.fromYmdHms(
      input.year,
      lunarMonth,
      input.day,
      clock.hour,
      clock.minute,
      0
    );
    solarObj = lunarObj.getSolar();
  } else {
    solarObj = Solar.fromYmdHms(
      input.year,
      input.month,
      input.day,
      clock.hour,
      clock.minute,
      0
    );
  }

  const lunarObj = solarObj.getLunar();
  const ec = lunarObj.getEightChar();

  const dayGan = ec.getDayGan();
  const rawPillars = [
    { label: '年' as const, gan: ec.getYearGan(), zhi: ec.getYearZhi(), hidden: ec.getYearHideGan() },
    { label: '月' as const, gan: ec.getMonthGan(), zhi: ec.getMonthZhi(), hidden: ec.getMonthHideGan() },
    { label: '日' as const, gan: dayGan, zhi: ec.getDayZhi(), hidden: ec.getDayHideGan() },
    { label: '时' as const, gan: ec.getTimeGan(), zhi: ec.getTimeZhi(), hidden: ec.getTimeHideGan() },
  ];

  const pillars: Pillar[] = rawPillars.map((p) => {
    const god = p.label === '日' ? { name: '日主', className: 'self' } : tenGodOf(dayGan, p.gan);
    return {
      label: p.label,
      gan: p.gan,
      zhi: p.zhi,
      ganZhi: p.gan + p.zhi,
      ganElement: GAN_ELEMENT[p.gan],
      zhiElement: ZHI_ELEMENT[p.zhi],
      ganTenGod: god.name,
      ganTenGodClass: god.className,
      hiddenStems: p.hidden ?? ZHI_HIDDEN_STEMS[p.zhi] ?? [],
    };
  });

  const yun = ec.getYun(input.gender === 'male' ? 1 : 0);
  const qiYun = {
    years: yun.getStartYear(),
    months: yun.getStartMonth(),
    days: yun.getStartDay(),
    text: `${yun.getStartYear()}年${yun.getStartMonth()}个月${yun.getStartDay()}天`,
  };

  const daYunRaw: any[] = yun.getDaYun();
  const daYun = daYunRaw
    .filter((d) => d.getGanZhi())
    .map((d) => ({
      ganZhi: d.getGanZhi(),
      gan: d.getGanZhi().charAt(0),
      zhi: d.getGanZhi().charAt(1),
      startAge: d.getStartAge(),
      endAge: d.getEndAge(),
      startYear: d.getStartYear(),
      endYear: d.getEndYear(),
    }));

  const lunarMonth = lunarObj.getMonth();
  const lunarDay = lunarObj.getDay();
  const lunarText = `${lunarObj.getYearInChinese()}年${lunarObj.getMonthInChinese()}月${lunarObj.getDayInChinese()}`;

  return {
    calendar: input.calendar,
    gender: input.gender,
    solar: {
      year: solarObj.getYear(),
      month: solarObj.getMonth(),
      day: solarObj.getDay(),
      hour: solarObj.getHour(),
      minute: solarObj.getMinute(),
    },
    lunar: {
      year: lunarObj.getYear(),
      month: Math.abs(lunarMonth),
      day: lunarDay,
      isLeapMonth: lunarMonth < 0,
      text: lunarText,
    },
    pillars,
    dayMasterGan: dayGan,
    qiYun,
    daYun,
    birthYear: solarObj.getYear(),
  };
}

/** 某公历年（以立春为界）的年柱干支 */
export function yearGanZhi(year: number): string {
  const solar = Solar.fromYmd(year, 6, 1);
  return solar.getLunar().getYearInGanZhiExact();
}

/** 某公历年某月（取 15 日，处于节气月中间）的月柱干支 */
export function monthGanZhi(year: number, month: number): string {
  const solar = Solar.fromYmd(year, month, 15);
  return solar.getLunar().getMonthInGanZhiExact();
}

/** 当前公历年 */
export function currentYear(): number {
  return new Date().getFullYear();
}

export { daysInYear };
