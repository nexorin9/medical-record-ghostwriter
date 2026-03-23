/**
 * 病历文书类型定义
 * 定义入院记录、病程记录、出院记录等标准病历文书的数据结构
 */

// 基础患者信息
export interface PatientInfo {
  patientId: string;
  name: string;
  gender: '男' | '女';
  age: number; // 年龄（岁）
  ageDetail?: string; // 详细年龄（如"3岁2个月"）
  birthDate?: string;
  marriageStatus: string;
  occupation: string;
  address: string;
  phoneNumber: string;
}

// 门诊/急诊信息
export interface OutpatientInfo {
  visitId: string;
  visitDate: string;
  visitType: '初诊' | '复诊' | '急诊';
  chiefComplaint: string; // 主诉
  historyOfPresentIllness: string; // 现病史
  pastHistory: string; // 既往史
  familyHistory: string; // 家族史
  physicalExam: string; // 体格检查
  assistantExams: AssistantExam[]; // 辅助检查
  TentativeDiagnosis: string[]; // 初步诊断
  processingInstructions: string; // 处理意见
}

// 辅助检查项
export interface AssistantExam {
  examType: string; // 检查类型（如"血常规"、"胸部CT"）
  examDate: string;
  examResult: string; // 检查结果
  examDepartment: string; // 检查科室
}

// 入院记录 - 主要结构
export interface AdmissionRecord {
  recordType: '入院记录';
  recordId: string;
  recordDateTime: string;
  recordProvider: string; // 记录医生

  patientInfo: PatientInfo;
  visitInfo: {
    admissionDate: string; // 入院日期
    admissionPath: string; // 入院途径
    admissionDepartment: string; // 入院科室
    admissionDiagnosis: string; // 入院诊断
  };

  // 主诉：患者就诊最主要的原因，包括症状和持续时间
  chiefComplaint: string;

  // 现病史：疾病的发生、发展及诊疗过程
  historyOfPresentIllness: {
    onsetTrigger: string; // 起病诱因
    onsetTime: string; // 起病时间
    symptomDescription: string; // 主要症状描述
    symptomProgression: string; // 症状演变过程
    diagnosisAndTreatment: string; // 就诊曾行检查和治疗
    otherRelevantHistory: string; // 与本次疾病有关的其他情况
  };

  // 既往史
  pastHistory: {
    pastIllness: string; // 既往疾病史
    surgeryHistory: string; // 手术史
    injuryHistory: string; // 外伤史
    bloodTransfusionHistory: string; // 输血史
    vaccineHistory: string; // 预防接种史
    allergyHistory: string; // 过敏史
    habits: string; // 习惯嗜好
  };

  // 系统回顾
  systemicReview: {
    respiratory: string;
    cardiovascular: string;
    digestive: string;
    urinary: string;
    hematologic: string;
    endocrine: string;
    musculoskeletal: string;
    nervous: string;
    sexuallyTransmitted: string;
  };

  // 体格检查
  physicalExam: {
    vitalSigns: {
      temperature: string;
      pulse: string;
      respiratoryRate: string;
      bloodPressure: string;
      weight: string;
      height: string;
      bmi: string;
    };
    generalCondition: string;
    skin_andAppendages: string;
    head_andOrgans: string;
    neck: string;
    chest: string;
    abdomen: string;
    spine_andLimbs: string;
    nervousSystem: string;
  };

  // 辅助检查（本次入院前在其他机构做的检查）
  assistantExams: AssistantExam[];

  // 诊断部分
  diagnoses: {
    primaryDiagnosis: {
      code: string; // ICD-10编码
      name: string; // 诊断名称
      certainty: '确诊' | '临床诊断' | '疑似';
      admissionDate: string;
    };
    secondaryDiagnoses: {
      code: string;
      name: string;
      certainty: '确诊' | '临床诊断' | '疑似';
      admissionDate: string;
    }[];
  };

  // 入院医嘱
  admissionOrders: string[];
}

// 病程记录
export interface ProgressNote {
  recordType: '病程记录';
  recordId: string;
  recordDateTime: string;
  recordProvider: string;

  patientId: string;
  visitId: string;

  // 病程记录类型
  noteType:
    | '首次病程记录'
    | '日常病程记录'
    | '手术记录'
    | '会诊记录'
    | '转科记录'
    | '出院记录'
    | '抢救记录'
    | '死亡记录';

  // 病情变化
 病情变化: {
    symptomChanges: string; // 症状体征变化
    treatmentEffect: string; // 治疗效果
    newSymptoms: string; // 新发症状
    complications: string; // 并发症情况
  };

  // 诊疗计划
  diagnosticAndTherapeuticPlan: {
    currentDiagnosis: string; // 当前诊断
    diagnosticThinking: string; // 诊断依据与鉴别诊断
    treatmentPlan: string; // 治疗计划
    examinationPlan: string; // 检查计划
    prognosis: string; // 病情评估与预后
  };

  // 医师签名
  signature: {
    physician: string;
    title: string; // 职称
  };
}

// 出院记录
export interface DischargeRecord {
  recordType: '出院记录';
  recordId: string;
  recordDateTime: string;
  recordProvider: string;

  patientInfo: PatientInfo;
  admissionInfo: {
    admissionDate: string;
    admissionDepartment: string;
    admissionDiagnosis: string;
  };
  dischargeDate: string;
  dischargeDepartment: string;
  diagnosis: string; // 入院诊断

  inHospitalCourse: string; // 住院经过
  treatmentResults: string; // 治疗效果
  dischargeCondition: string; // 出院情况
  dischargeDiagnosis: string; // 出院诊断

  // 出院医嘱
  dischargeOrders: {
    medication: string[]; // 出院带药
    followUpAppointment: string; // 复诊时间
    lifestyleInstructions: string; // 生活指导
    warningSymptoms: string; // 警示症状
  };

  // 死亡患者特有
  deathInfo?: {
    deathDate: string;
    deathReason: string;
   抢救记录: string;
  };
}

// 手术记录
export interface SurgeryRecord {
  recordType: '手术记录';
  recordId: string;
  recordDateTime: string;
  recordProvider: string; // 手术记录者

  patientId: string;
  visitId: string;

  surgeryInfo: {
    surgeryName: string;
    surgeryDate: string;
    surgeryLevel: '一级' | '二级' | '三级' | '四级';
    surgeryDepartment: string;
    surgeon: string;
    assistant: string;
    anesthesiologist: string;
    anesthesiaType: '局部麻醉' | '全身麻醉' | '硬膜外麻醉' | '腰麻' | '联合麻醉';
    surgeryDuration: string; // 持续时间
  };

  surgeryFindings: string; // 手术经过
  surgicalSpecimen: {
    name: string;
    sentForPathology: boolean;
    pathologyRequestNumber: string;
  };

  intraoperativeDiagnosis: string; // 术中诊断
  surgicalComplications: string; // 术中并发症

  // 术后处理
  postoperativeManagement: {
    drainage: string;
    medication: string;
    fasting: string;
    fluidReplacement: string;
  };
}

// 会诊记录
export interface ConsultationRecord {
  recordType: '会诊记录';
  consultant: string; // 会诊医师
  consultDateTime: string;
  requestDepartment: string;
  requestDoctor: string;
  patientId: string;

  requestReason: string; // 会诊理由
  patientBriefHistory: string; // 患者简要病情
  consultationOpinion: string; // 会诊意见
  consultationRecord: string; // 会诊记录
}

// 一些常用病历模板类型别名
export type MedicalRecord =
  | AdmissionRecord
  | ProgressNote
  | DischargeRecord
  | SurgeryRecord
  | ConsultationRecord;

// 病历生成请求
export interface MedicalRecordGenerationRequest {
  patientInfo: PatientInfo;
  chiefComplaint: string;
  currentSymptoms: string;
  examinationResults: AssistantExam[];
  targetDepartment: '内科' | '外科' | '急诊科' | '儿科' | '妇产科' | '其他';
  recordType: '入院记录' | '病程记录' | '出院记录';
  templateStyle?: '标准版' | '简化版' | '详细版';
}

// 病历生成响应
export interface MedicalRecordGenerationResponse {
  success: boolean;
  recordId: string;
  generatedRecord: MedicalRecord;
  validationResults?: ValidationReminder[];
 genDuration: number; // 毫秒
}

// 校验提醒
export interface ValidationReminder {
  type: 'warning' | 'error' | 'info';
  category: '时间线' | '药物' | '诊断' | '格式' | '逻辑';
  message: string;
  location?: string;
  suggestedFix?: string;
}
