import type { RiskLevel, SummaryFragment } from './types';

const RISK_PRIORITY: Record<RiskLevel, number> = {
  neutral: 0,
  low: 1,
  moderate: 2,
  high: 3,
  critical: 4,
};

/**
 * 从多个评分结果中获取最高风险等级，用于驱动联评吸底栏配色
 */
export function getHighestRiskLevel(levels: RiskLevel[]): RiskLevel {
  if (levels.length === 0) return 'neutral';
  return levels.reduce<RiskLevel>(
    (highest, current) =>
      RISK_PRIORITY[current] > RISK_PRIORITY[highest] ? current : highest,
    'neutral'
  );
}

/**
 * 生成联评合并病程记录文本
 * @param bundleTitle 组合包名称
 * @param fragments 各项评分的摘要片段
 * @param mode 'full' 完整病程版 | 'short' 交班极简版
 * @param bedLabel 可选床号便签
 */
export function buildBundleSummary(
  bundleTitle: string,
  fragments: SummaryFragment[],
  mode: 'full' | 'short',
  bedLabel?: string
): string {
  const completed = fragments.filter((f) => f.complete);
  if (completed.length === 0) {
    return `${bundleTitle}：暂无已完成评分项。`;
  }
  const prefix = bedLabel?.trim() ? `[${bedLabel.trim()}] ` : '';
  if (mode === 'short') {
    return `${prefix}${bundleTitle}：${completed.map((f) => f.shortLine).join('；')}。`;
  }
  return `${prefix}【${bundleTitle}】\n${completed.map((f) => f.fullLine).join('\n')}`;
}
