export type Gender = 'male' | 'female';
export type CalendarType = 'solar' | 'lunar';

export interface BirthInput {
  calendar: CalendarType;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** 农历闰月 */
  isLeapMonth?: boolean;
  gender: Gender;
  /** 可选：出生地经度（东经为正），用于真太阳时换算 */
  longitude?: number;
}

export interface Pillar {
  label: '年' | '月' | '日' | '时';
  gan: string;
  zhi: string;
  ganZhi: string;
  ganElement: string;
  zhiElement: string;
  /** 天干十神（日柱天干为"日主"） */
  ganTenGod: string;
  ganTenGodClass: string;
  /** 地支藏干 */
  hiddenStems: string[];
}

export interface LuckPillar {
  index: number;
  ganZhi: string;
  gan: string;
  zhi: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  /** 该大运整体运势分 */
  score: number;
  /** 阶段定性标签 */
  theme: string;
}

export interface YearPoint {
  year: number;
  age: number;
  ganZhi: string;
  /** 年 K 线（由 12 个流月推得） */
  open: number;
  close: number;
  high: number;
  low: number;
  score: number;
  /** 该年所属大运序号 */
  luckIndex: number;
  /** 带动性的一年中的最强月 / 最弱月 */
  bestMonth: { month: number; ganZhi: string; score: number };
  worstMonth: { month: number; ganZhi: string; score: number };
  /** 三层依据（定性描述，不含权重） */
  signals: string[];
  /** 三维得分 */
  dimensions: {
    pattern: number;
    timing: number;
    earth: number;
  };
  /** 定性等级 */
  level: YearLevel;
  /** 该年主旋律，如"财星到位" */
  headline: string;
  /** 该年 12 个流月 */
  monthly: MonthlyPoint[];
}

export type YearLevel = '大旺' | '旺' | '平顺' | '平淡' | '承压';

export interface PatternProfile {
  /** 是否带财星 */
  hasWealth: boolean;
  hasRoot: boolean;
  hasSeal: boolean;
  hasPeer: boolean;
  /** 是否为完整格局（财星 + 根印比齐备） */
  qualified: boolean;
  /** 缺失项 */
  missing: string[];
  /** 格局分 */
  score: number;
  /** 格局综述 */
  summary: string;
  /** 本命财星 */
  wealthElements: string;
  /** 命局带库 */
  tombs: string[];
}

export interface MonthlyPoint {
  month: number;
  ganZhi: string;
  score: number;
}

export interface BaziAnalysis {
  input: {
    calendar: CalendarType;
    gender: Gender;
    /** 公历 */
    solar: { year: number; month: number; day: number; hour: number; minute: number };
    /** 农历 */
    lunar: { year: number; month: number; day: number; isLeapMonth: boolean; text: string };
    /** 起运 */
    qiYun: { years: number; months: number; days: number; text: string };
  };
  chart: {
    pillars: Pillar[];
    dayMaster: { gan: string; element: string; yinYang: string };
    /** 命局八字字符串，如 甲子 乙丑 丙寅 丁卯 */
    eightCharacters: string;
  };
  pattern: PatternProfile;
  /** 整体财运分 0-100 */
  overallScore: number;
  overallLevel: YearLevel;
  /** 大运（含起运前的童限） */
  luckPillars: LuckPillar[];
  /** 逐年运势 */
  years: YearPoint[];
  /** 当年（当前公历年） */
  current: YearPoint & { monthly: MonthlyPoint[] };
  /** 展示用：五行分布 */
  elements: Array<{ element: string; count: number; ratio: number }>;
  /** 生成时间 */
  generatedAt: string;
}
