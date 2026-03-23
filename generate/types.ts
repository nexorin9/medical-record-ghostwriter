// 类型定义模块

/**
 * 患者输入数据接口
 */
export interface MedicalRecordInput {
  patientId: string;
  patientName?: string;
  age?: number;
  gender?: '男' | '女';
  checkResults: Record<string, any>;
  chiefComplaint?: string;
  historyOfPresentIllness?: string;
}

/**
 * 病历输出结果接口
 */
export interface MedicalRecordOutput {
  recordId: string;
  patientId: string;
  recordType: string;
  content: string;
  timestamp: string;
  metadata: {
    version: string;
    model?: string;
    confidence?: number;
  };
}

/**
 * 检查结果解析后的数据结构
 */
export interface ParsedCheckResults {
  vitalSigns: Record<string, any>;
  labResults: Record<string, any>;
  imagingResults: Record<string, any>;
  otherResults: Record<string, any>;
  abnormalIndices: AbnormalIndex[];
}

/**
 * 异常指标接口
 */
export interface AbnormalIndex {
  name: string;
  value: any;
  severity: '轻度' | '中度' | '重度';
  possibleCause: string;
}

/**
 * 病历模板接口
 */
export interface MedicalRecordTemplate {
  name: string;
  description: string;
  content: string;
  departments: string[];
  default?: boolean;
}
