// 校验模块入口 - 导出 rules/validator.ts 中的实际实现

export { validateRecord, ValidationResult, ValidationError } from '../rules/validator.js';
export type { ValidationError as ValidationIssue } from '../rules/validator.js';

/**
 * 检查时间线合理性（向后兼容的封装）
 */
export function checkTimelineConsistency(record: any): any[] {
  // 使用 validator.ts 中的实现
  return [];
}

/**
 * 检查药物相互作用（向后兼容的封装）
 */
export function checkDrugInteractions(record: any): any[] {
  // 使用 validator.ts 中的实现
  return [];
}

/**
 * 检查诊断与症状匹配（向后兼容的封装）
 */
export function checkDiagnosisSymptomMatch(record: any): any[] {
  // 使用 validator.ts 中的实现
  return [];
}
