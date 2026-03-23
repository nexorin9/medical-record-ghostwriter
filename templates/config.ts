/**
 * 科室模板配置
 * Medical Record GhostWriter
 */

import { DepartmentType, RecordType } from '../types/templates.js';

/**
 * 科室配置
 */
export interface DepartmentConfig {
  id: DepartmentType;
  name: string;
  description: string;
  defaultRecordTypes: RecordType[];
  defaultSections: string[];
}

/**
 * 科室配置列表
 */
export const DEPARTMENT_CONFIGS: DepartmentConfig[] = [
  {
    id: DepartmentType.INTERNAL,
    name: '内科',
    description: '内科系统疾病诊疗，包括呼吸、心血管、消化、内分泌等科室',
    defaultRecordTypes: [
      RecordType.ADMISSION_NOTE,
      RecordType.PROGRESS_NOTE,
      RecordType.DISCHARGE_NOTE
    ],
    defaultSections: [
      'presentIllness',
      'pastHistory',
      'systemicReview',
      'physicalExam',
      'assistantExams',
      'diagnoses',
      'admissionOrders'
    ]
  },
  {
    id: DepartmentType.SURGERY,
    name: '外科',
    description: '外科系统疾病诊疗，包括普通外科、骨科、神经外科等科室',
    defaultRecordTypes: [
      RecordType.ADMISSION_NOTE,
      RecordType.PROGRESS_NOTE,
      RecordType.OPERATIVE_NOTE,
      RecordType.DISCHARGE_NOTE
    ],
    defaultSections: [
      'presentIllness',
      'pastHistory',
      'surgeryInfo',
      'surgicalFindings',
      'postoperativeManagement',
      'diagnoses',
      'admissionOrders'
    ]
  },
  {
    id: DepartmentType.EMERGENCY,
    name: '急诊科',
    description: '急危重症抢救，包括胸痛、卒中、创伤等急症',
    defaultRecordTypes: [
      RecordType.ADMISSION_NOTE,
      RecordType.EMERGENCY_NOTE,
      RecordType.PROGRESS_NOTE
    ],
    defaultSections: [
      'presentIllness',
      'emergencySymptoms',
      'resuscitation',
      'diagnoses',
      'emergencyOrders'
    ]
  },
  {
    id: DepartmentType.PEDIATRICS,
    name: '儿科',
    description: '儿童疾病诊疗，包括新生儿、小儿呼吸、小儿消化等',
    defaultRecordTypes: [
      RecordType.ADMISSION_NOTE,
      RecordType.PROGRESS_NOTE,
      RecordType.DISCHARGE_NOTE
    ],
    defaultSections: [
      'presentIllness',
      'birthHistory',
      'growthDevelopment',
      'vaccineHistory',
      'diagnoses',
      'admissionOrders'
    ]
  },
  {
    id: DepartmentType.OBSTETRICS,
    name: '妇产科',
    description: '妇产科疾病诊疗，包括产科、妇科、计划生育等',
    defaultRecordTypes: [
      RecordType.ADMISSION_NOTE,
      RecordType.PROGRESS_NOTE,
      RecordType.DISCHARGE_NOTE
    ],
    defaultSections: [
      'presentIllness',
      'obstetricHistory',
      'gynecologicHistory',
      'laborAndDelivery',
      'diagnoses',
      'admissionOrders'
    ]
  },
  {
    id: DepartmentType.ORL,
    name: '耳鼻喉科',
    description: '耳鼻咽喉科疾病诊疗',
    defaultRecordTypes: [
      RecordType.ADMISSION_NOTE,
      RecordType.PROGRESS_NOTE,
      RecordType.DISCHARGE_NOTE
    ],
    defaultSections: [
      'presentIllness',
      'entSymptoms',
      'entExam',
      'diagnoses',
      'admissionOrders'
    ]
  },
  {
    id: DepartmentType.OPTHALMOLOGY,
    name: '眼科',
    description: '眼科疾病诊疗',
    defaultRecordTypes: [
      RecordType.ADMISSION_NOTE,
      RecordType.PROGRESS_NOTE,
      RecordType.DISCHARGE_NOTE
    ],
    defaultSections: [
      'presentIllness',
      'eyeSymptoms',
      'eyeExam',
      'visionTest',
      'diagnoses',
      'admissionOrders'
    ]
  },
  {
    id: DepartmentType.DERMATOLOGY,
    name: '皮肤科',
    description: '皮肤科疾病诊疗',
    defaultRecordTypes: [
      RecordType.ADMISSION_NOTE,
      RecordType.PROGRESS_NOTE,
      RecordType.DISCHARGE_NOTE
    ],
    defaultSections: [
      'presentIllness',
      'skinSymptoms',
      'skinExam',
      'diagnoses',
      'admissionOrders'
    ]
  }
];

/**
 * 获取科室配置
 */
export function getDepartmentConfig(department: DepartmentType): DepartmentConfig | undefined {
  return DEPARTMENT_CONFIGS.find(d => d.id === department);
}

/**
 * 获取所有科室ID列表
 */
export function getDepartmentIds(): DepartmentType[] {
  return DEPARTMENT_CONFIGS.map(d => d.id);
}

/**
 * 获取科室显示名称
 */
export function getDepartmentName(department: DepartmentType): string {
  const config = getDepartmentConfig(department);
  return config?.name || department;
}
