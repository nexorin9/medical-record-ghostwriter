/**
 * 科室模板管理 - 类型定义
 * Medical Record GhostWriter
 */

import { MedicalRecord, AdmissionRecord, DischargeRecord } from './medical-records.js';

// 导入模板数据
export {
  INTERNAL_MEDICINE_TEMPLATES,
  SURGERY_TEMPLATES,
  EMERGENCY_TEMPLATES,
  ALL_DEPARTMENT_TEMPLATES,
  getTemplateList,
  getTemplatesByDepartment
} from './templates-data.js';

/**
 * 科室枚举
 */
export enum DepartmentType {
  INTERNAL = 'internal',      // 内科
  SURGERY = 'surgery',        // 外科
  EMERGENCY = 'emergency',    // 急诊科
  PEDIATRICS = 'pediatrics',  // 儿科
  OBSTETRICS = 'obstetrics',  // 妇科
  ORL = 'orl',                // 耳鼻喉科
  OPTHALMOLOGY = 'ophthalmology', // 眼科
  DERMATOLOGY = 'dermatology' // 皮肤科
}

/**
 * 病历文书类型
 */
export enum RecordType {
  ADMISSION_NOTE = 'admission_note',      // 入院记录
  PROGRESS_NOTE = 'progress_note',        // 病程记录
  DISCHARGE_NOTE = 'discharge_note',      // 出院记录
  OPERATIVE_NOTE = 'operative_note',      // 手术记录
  EMERGENCY_NOTE = 'emergency_note',      // 急诊记录
  TRANSFER_NOTE = 'transfer_note',        // 转科记录
  DEATH_NOTE = 'death_note'               // 死亡记录
}

/**
 * 模板元信息
 */
export interface TemplateMeta {
  id: string;
  name: string;
  department: DepartmentType;
  recordType: RecordType;
  description: string;
  version: string;
  author?: string;
  updatedAt: string;
}

/**
 * 病历段落结构
 */
export interface Section {
  id: string;
  name: string;
  label: string;
  required: boolean;
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
}

/**
 * 科室模板定义
 */
export interface DepartmentTemplate {
  meta: TemplateMeta;
  sections: Section[];
  defaultContent?: Record<string, string>;
  validators?: TemplateValidator[];
}

/**
 * 模板验证器
 */
export interface TemplateValidator {
  id: string;
  name: string;
  check: (content: Record<string, string>) => ValidationResult[];
}

/**
 * 验证结果
 */
export interface ValidationResult {
  sectionId: string;
  isValid: boolean;
  message: string;
  severity: 'info' | 'warning' | 'error';
}

/**
 * 模板引擎配置
 */
export interface TemplateEngineConfig {
  delimiter?: {
    interpolate?: string[];
    evaluate?: string[];
    escape?: string[];
  };
  cache?: boolean;
  encoder?: (text: string) => string;
}

/**
 * 模板渲染选项
 */
export interface RenderOptions {
  data: Record<string, any>;
  template: DepartmentTemplate;
  strict?: boolean;
}

/**
 * 模板管理器返回结果
 */
export interface TemplateManagerResult {
  success: boolean;
  template?: DepartmentTemplate;
  error?: string;
  availableDepartments?: DepartmentType[];
  availableRecordTypes?: RecordType[];
}

/**
 * 科室模板仓库接口
 * 只包含具有 recordId 和 visitInfo 的记录类型
 */
export type TemplateRecord = AdmissionRecord;
