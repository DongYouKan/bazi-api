/**
 * 基础命理常量：天干、地支、五行、藏干、刑冲合
 * 说明：本文件仅包含公开的基础对应关系，不含任何评分权重。
 */

export type Element = '木' | '火' | '土' | '金' | '水';
export type YinYang = '阳' | '阴';

export const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

export const GAN_ELEMENT: Record<string, Element> = {
  甲: '木', 乙: '木',
  丙: '火', 丁: '火',
  戊: '土', 己: '土',
  庚: '金', 辛: '金',
  壬: '水', 癸: '水',
};

export const ZHI_ELEMENT: Record<string, Element> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
};

export const GAN_YINYANG: Record<string, YinYang> = {
  甲: '阳', 乙: '阴', 丙: '阳', 丁: '阴', 戊: '阳',
  己: '阴', 庚: '阳', 辛: '阴', 壬: '阳', 癸: '阴',
};

/** 地支藏干：顺序为本气、中气、余气 */
export const ZHI_HIDDEN_STEMS: Record<string, string[]> = {
  子: ['癸'],
  丑: ['己', '癸', '辛'],
  寅: ['甲', '丙', '戊'],
  卯: ['乙'],
  辰: ['戊', '乙', '癸'],
  巳: ['丙', '庚', '戊'],
  午: ['丁', '己'],
  未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'],
  酉: ['辛'],
  戌: ['戊', '辛', '丁'],
  亥: ['壬', '甲'],
};

/** 五行相生：我生者 */
export const GENERATES: Record<Element, Element> = {
  木: '火', 火: '土', 土: '金', 金: '水', 水: '木',
};

/** 五行相克：我克者 */
export const OVERCOMES: Record<Element, Element> = {
  木: '土', 土: '水', 水: '火', 火: '金', 金: '木',
};

/** 生我者 */
export const GENERATED_BY: Record<Element, Element> = {
  火: '木', 土: '火', 金: '土', 水: '金', 木: '水',
};

/** 克我者 */
export const OVERCOME_BY: Record<Element, Element> = {
  土: '木', 水: '土', 火: '水', 金: '火', 木: '金',
};

/** 四墓库 */
export const TOMBS = ['辰', '戌', '丑', '未'] as const;

/** 六合：合则闭库 */
export const SIX_HARMONY: Record<string, string> = {
  子: '丑', 丑: '子',
  寅: '亥', 亥: '寅',
  卯: '戌', 戌: '卯',
  辰: '酉', 酉: '辰',
  巳: '申', 申: '巳',
  午: '未', 未: '午',
};

/** 六冲 */
export const SIX_CLASH: Record<string, string> = {
  子: '午', 午: '子',
  丑: '未', 未: '丑',
  寅: '申', 申: '寅',
  卯: '酉', 酉: '卯',
  辰: '戌', 戌: '辰',
  巳: '亥', 亥: '巳',
};

/** 相刑（含文档中提到的丑戌、辰未引动） */
export const XING_PAIRS: Array<[string, string]> = [
  ['丑', '戌'],
  ['辰', '未'],
  ['寅', '巳'],
  ['巳', '申'],
  ['子', '卯'],
];

export const TOMB_HIDDEN_ORDER = ['癸', '乙', '戊', '丁', '辛', '己'];

export function isTomb(zhi: string): boolean {
  return (TOMBS as readonly string[]).includes(zhi);
}

export function clashes(a: string, b: string): boolean {
  return SIX_CLASH[a] === b;
}

export function harmonizes(a: string, b: string): boolean {
  return SIX_HARMONY[a] === b;
}

export function xings(a: string, b: string): boolean {
  return XING_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

/** 十神（简化五类） */
export type TenGodClass = 'wealth' | 'peer' | 'seal' | 'output' | 'officer';

export interface TenGod {
  name: string;
  className: TenGodClass;
}

/** 计算 other 天干相对日主的十神 */
export function tenGodOf(dayGan: string, otherGan: string): TenGod {
  const me = GAN_ELEMENT[dayGan];
  const other = GAN_ELEMENT[otherGan];
  const sameYinYang = GAN_YINYANG[dayGan] === GAN_YINYANG[otherGan];

  if (other === me) {
    return { name: sameYinYang ? '比肩' : '劫财', className: 'peer' };
  }
  if (GENERATES[me] === other) {
    return { name: sameYinYang ? '食神' : '伤官', className: 'output' };
  }
  if (OVERCOMES[me] === other) {
    return { name: sameYinYang ? '偏财' : '正财', className: 'wealth' };
  }
  if (OVERCOME_BY[me] === other) {
    return { name: sameYinYang ? '七杀' : '正官', className: 'officer' };
  }
  return { name: sameYinYang ? '偏印' : '正印', className: 'seal' };
}

/** 十神中文名（用于展示，不含权重） */
export const CLASS_LABEL: Record<TenGodClass, string> = {
  wealth: '财星',
  peer: '比劫',
  seal: '印星',
  output: '食伤',
  officer: '官杀',
};
