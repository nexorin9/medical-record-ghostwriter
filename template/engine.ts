/**
 * 模板引擎
 * 支持简单的模板替换和病历文书渲染
 */

import {
  AdmissionRecord,
  ProgressNote,
  DischargeRecord,
  SurgeryRecord,
  ConsultationRecord,
  MedicalRecord,
} from '../types/medical-records';

/**
 * 模板引擎类
 * 提供简单的模板渲染功能
 */
export class TemplateEngine {
  /**
   * 渲染模板
   * @param template 模板字符串，使用 {{variable}} 格式
   * @param data 数据对象
   * @returns 渲染后的字符串
   */
  render(template: string, data: Record<string, any>): string {
    return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (match, path) => {
      const value = this.getPathValue(data, path);
      return value !== undefined && value !== null ? String(value) : '';
    });
  }

  /**
   * 支持嵌套路径获取
   */
  private getPathValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * 格式化日期
   */
  formatDateTime(dateString: string, format: 'full' | 'date' | 'time' = 'full'): string {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');

    if (format === 'date') return `${year}年${month}月${day}日`;
    if (format === 'time') return `${hour}:${minute}`;
    return `${year}年${month}月${day}日 ${hour}:${minute}`;
  }

  /**
   * 格式化年龄
   */
  formatAge(age: number, ageDetail?: string): string {
    if (ageDetail) return ageDetail;
    return `${age}岁`;
  }

  /**
   * 将数组转换为列表字符串
   */
  arrayToList(items: string[], separator: string = '，', lastSeparator: string = '和'): string {
    if (!items || items.length === 0) return '';
    if (items.length === 1) return items[0];
    if (items.length === 2) return `${items[0]}${lastSeparator}${items[1]}`;
    return `${items.slice(0, -1).join(separator)}${lastSeparator}${items[items.length - 1]}`;
  }

  /**
   * 生成编号
   */
  generateId(prefix: string, timestamp: number = Date.now()): string {
    const random = Math.random().toString(36).substring(2, 8);
    return `${prefix}-${timestamp}-${random}`;
  }

  /**
   * 从数据对象生成病历文书
   */
  generateRecord(record: MedicalRecord): string {
    const renderers: Record<string, () => string> = {
      '入院记录': () => this.renderAdmissionRecord(record as AdmissionRecord),
      '病程记录': () => this.renderProgressNote(record as ProgressNote),
      '出院记录': () => this.renderDischargeRecord(record as DischargeRecord),
      '手术记录': () => this.renderSurgeryRecord(record as SurgeryRecord),
      '会诊记录': () => this.renderConsultationRecord(record as ConsultationRecord),
    };

    return renderers[record.recordType]?.() || '不支持的病历类型';
  }

  /**
   * 渲染入院记录
   */
  private renderAdmissionRecord(record: AdmissionRecord): string {
    const {
      patientInfo,
      visitInfo,
      chiefComplaint,
      historyOfPresentIllness,
      pastHistory,
      systemicReview,
      physicalExam,
      assistantExams,
      diagnoses,
    } = record;

    return `
================================================================================
                              医院病历文书
================================================================================

【入院记录】

记录时间：${this.formatDateTime(record.recordDateTime)}
记录医生：${record.recordProvider}

--------------------------------------------------------------------------------
一、一般项目
--------------------------------------------------------------------------------
姓名：${patientInfo.name}                    性别：${patientInfo.gender}
年龄：${this.formatAge(patientInfo.age, patientInfo.ageDetail)}
婚姻状况：${patientInfo.marriageStatus}        职业：${patientInfo.occupation}
住址：${patientInfo.address}
电话：${patientInfo.phoneNumber}

--------------------------------------------------------------------------------
二、入院信息
--------------------------------------------------------------------------------
入院日期：${this.formatDateTime(visitInfo.admissionDate, 'date')}
入院途径：${visitInfo.admissionPath}
入院科室：${visitInfo.admissionDepartment}
入院诊断：${visitInfo.admissionDiagnosis}

--------------------------------------------------------------------------------
三、主诉
--------------------------------------------------------------------------------
${chiefComplaint}

--------------------------------------------------------------------------------
四、现病史
--------------------------------------------------------------------------------
起病诱因：${historyOfPresentIllness.onsetTrigger}
起病时间：${historyOfPresentIllness.onsetTime}

主要症状描述：
${historyOfPresentIllness.symptomDescription}

症状演变过程：
${historyOfPresentIllness.symptomProgression}

就诊曾行检查和治疗：
${historyOfPresentIllness.diagnosisAndTreatment}

与本次疾病有关的其他情况：
${historyOfPresentIllness.otherRelevantHistory}

--------------------------------------------------------------------------------
五、既往史
--------------------------------------------------------------------------------
既往疾病史：
${pastHistory.pastIllness}

手术史：
${pastHistory.surgeryHistory}

外伤史：
${pastHistory.injuryHistory}

输血史：
${pastHistory.bloodTransfusionHistory}

预防接种史：
${pastHistory.vaccineHistory}

过敏史：
${pastHistory.allergyHistory}

习惯嗜好：
${pastHistory.habits}

--------------------------------------------------------------------------------
六、系统回顾
--------------------------------------------------------------------------------
呼吸系统：${systemicReview.respiratory}
心血管系统：${systemicReview.cardiovascular}
消化系统：${systemicReview.digestive}
泌尿系统：${systemicReview.urinary}
造血系统：${systemicReview.hematologic}
内分泌系统：${systemicReview.endocrine}
肌肉骨骼系统：${systemicReview.musculoskeletal}
神经系统：${systemicReview.nervousSystem}
性传播疾病：${systemicReview.sexuallyTransmitted}

--------------------------------------------------------------------------------
七、体格检查
--------------------------------------------------------------------------------
生命体征：
  体温：${physicalExam.vitalSigns.temperature}
  脉搏：${physicalExam.vitalSigns.pulse}
  呼吸：${physicalExam.vitalSigns.respiratoryRate}
  血压：${physicalExam.vitalSigns.bloodPressure}
  体重：${physicalExam.vitalSigns.weight}
  身高：${physicalExam.vitalSigns.height}
  BMI：${physicalExam.vitalSigns.bmi}

一般情况：
${physicalExam.generalCondition}

皮肤及 annexes：
${physicalExam.skin_andAppendages}

头及器官：
${physicalExam.head_andOrgans}

颈部：
${physicalExam.neck}

胸部：
${physicalExam.chest}

腹部：
${physicalExam.abdomen}

脊柱及四肢：
${physicalExam.spine_andLimbs}

神经系统：
${physicalExam.nervousSystem}

--------------------------------------------------------------------------------
八、辅助检查（本次入院前）
--------------------------------------------------------------------------------
${this.renderAssistantExams(assistantExams)}

--------------------------------------------------------------------------------
九、诊断
--------------------------------------------------------------------------------
主要诊断：
  ICD编码：${diagnoses.primaryDiagnosis.code}
  诊断名称：${diagnoses.primaryDiagnosis.name}
  确诊程度：${diagnoses.primaryDiagnosis.certainty}
  门诊/入院日期：${this.formatDateTime(diagnoses.primaryDiagnosis.admissionDate, 'date')}

其他诊断：
${diagnoses.secondaryDiagnoses.map(d => `  - [${d.certainty}] ${d.name}（${d.code}）`).join('\n')}

--------------------------------------------------------------------------------
十、入院医嘱
--------------------------------------------------------------------------------
${record.admissionOrders?.join('\n') || '无'}

================================================================================
                              记录完毕
================================================================================
`;
  }

  /**
   * 渲染辅助检查列表
   */
  private renderAssistantExams(exams: AssistantExam[]): string {
    if (!exams || exams.length === 0) return '无相关检查';

    return exams.map(exam => {
      return `
检查项目：${exam.examType}
检查日期：${this.formatDateTime(exam.examDate, 'date')}
检查结果：${exam.examResult}
检查科室：${exam.examDepartment}
`;
    }).join('');
  }

  /**
   * 渲染病程记录
   */
  private renderProgressNote(record: ProgressNote): string {
    return `
================================================================================
                              病程记录
================================================================================

记录时间：${this.formatDateTime(record.recordDateTime)}
记录医生：${record.recordProvider}

--------------------------------------------------------------------------------
一、基本信息
--------------------------------------------------------------------------------
患者_ID：${record.patientId}
住院_ID：${record.visitId}
记录类型：${record.noteType}

--------------------------------------------------------------------------------
二、病情变化
--------------------------------------------------------------------------------
症状体征变化：
${record.病情变化.symptomChanges}

治疗效果：
${record.病情变化.treatmentEffect}

新发症状：
${record.病情变化.newSymptoms}

并发症情况：
${record.病情变化.complications}

--------------------------------------------------------------------------------
三、诊疗计划
--------------------------------------------------------------------------------
当前诊断：
${record.diagnosticAndTherapeuticPlan.currentDiagnosis}

诊断依据与鉴别诊断：
${record.diagnosticAndTherapeuticPlan.diagnosticThinking}

治疗计划：
${record.diagnosticAndTherapeuticPlan.treatmentPlan}

检查计划：
${record.diagnosticAndTherapeuticPlan.examinationPlan}

病情评估与预后：
${record.diagnosticAndTherapeuticPlan.prognosis}

--------------------------------------------------------------------------------
四、医师签名
--------------------------------------------------------------------------------
医师姓名：${record.signature.physician}
职    称：${record.signature.title}

================================================================================
`;
  }

  /**
   * 渲染出院记录
   */
  private renderDischargeRecord(record: DischargeRecord): string {
    return `
================================================================================
                              出院记录
================================================================================

记录时间：${this.formatDateTime(record.recordDateTime)}
记录医生：${record.recordProvider}

--------------------------------------------------------------------------------
一、患者信息
--------------------------------------------------------------------------------
姓名：${record.patientInfo.name}                    性别：${record.patientInfo.gender}
年龄：${this.formatAge(record.patientInfo.age, record.patientInfo.ageDetail)}
住院号：${record.patientInfo.patientId}

--------------------------------------------------------------------------------
二、入院信息
--------------------------------------------------------------------------------
入院日期：${this.formatDateTime(record.admissionInfo.admissionDate, 'date')}
入院科室：${record.admissionInfo.admissionDepartment}
入院诊断：${record.admissionInfo.admissionDiagnosis}

--------------------------------------------------------------------------------
三、出院信息
--------------------------------------------------------------------------------
出院日期：${this.formatDateTime(record.dischargeDate, 'date')}
出院科室：${record.dischargeDepartment}
出院诊断：${record.dischargeDiagnosis}

--------------------------------------------------------------------------------
四、住院经过
--------------------------------------------------------------------------------
${record.inHospitalCourse}

--------------------------------------------------------------------------------
五、治疗效果
--------------------------------------------------------------------------------
${record.treatmentResults}

--------------------------------------------------------------------------------
六、出院情况
--------------------------------------------------------------------------------
${record.dischargeCondition}

--------------------------------------------------------------------------------
七、出院医嘱
--------------------------------------------------------------------------------
出院带药：
${record.dischargeOrders.medication.map(m => `  - ${m}`).join('\n')}

复诊时间：${record.dischargeOrders.followUpAppointment}

生活指导：
${record.dischargeOrders.lifestyleInstructions}

警示症状：
${record.dischargeOrders.warningSymptoms}

${record.deathInfo ? this.renderDeathInfo(record.deathInfo) : ''}

================================================================================
`;
  }

  /**
   * 渲染死亡信息
   */
  private renderDeathInfo(deathInfo: any): string {
    return `
--------------------------------------------------------------------------------
八、抢救及死亡记录
--------------------------------------------------------------------------------
死亡日期：${this.formatDateTime(deathInfo.deathDate, 'date')}
死亡原因：${deathInfo.deathReason}

抢救记录：
${deathInfo.抢救记录}
`;
  }

  /**
   * 渲染手术记录
   */
  private renderSurgeryRecord(record: SurgeryRecord): string {
    return `
================================================================================
                              手术记录
================================================================================

记录时间：${this.formatDateTime(record.recordDateTime)}
记录医生：${record.recordProvider}

--------------------------------------------------------------------------------
一、手术信息
--------------------------------------------------------------------------------
手术名称：${record.surgeryInfo.surgeryName}
手术日期：${this.formatDateTime(record.surgeryInfo.surgeryDate, 'date')}
手术级别：${record.surgeryInfo.surgeryLevel}
手术科室：${record.surgeryInfo.surgeryDepartment}

手术医师：${record.surgeryInfo.surgeon}
 Assist医师：${record.surgeryInfo.assistant}
麻醉医师：${record.surgeryInfo.anesthesiologist}
麻醉方式：${record.surgeryInfo.anesthesiaType}
手术时长：${record.surgeryInfo.surgeryDuration}

--------------------------------------------------------------------------------
二、手术经过
--------------------------------------------------------------------------------
${record.surgeryFindings}

--------------------------------------------------------------------------------
三、术中诊断
--------------------------------------------------------------------------------
${record.intraoperativeDiagnosis}

--------------------------------------------------------------------------------
四、病理标本
--------------------------------------------------------------------------------
标本名称：${record.surgicalSpecimen.name}
送病理检查：${record.surgicalSpecimen.sentForPathology ? '是' : '否'}
病理申请单号：${record.surgicalSpecimen.pathologyRequestNumber}

--------------------------------------------------------------------------------
五、术后处理
--------------------------------------------------------------------------------
引流：${record.postoperativeManagement.drainage}
用药：${record.postoperativeManagement.medication}
禁食：${record.postoperativeManagement.fasting}
补液：${record.postoperativeManagement.fluidReplacement}

================================================================================
`;
  }

  /**
   * 渲染会诊记录
   */
  private renderConsultationRecord(record: ConsultationRecord): string {
    return `
================================================================================
                              会诊记录
================================================================================

会诊时间：${this.formatDateTime(record.consultDateTime)}
会诊医师：${record.consultant}

--------------------------------------------------------------------------------
一、基本信息
--------------------------------------------------------------------------------
申请科室：${record.requestDepartment}
申请医生：${record.requestDoctor}
患者_ID：${record.patientId}

--------------------------------------------------------------------------------
二、会诊内容
--------------------------------------------------------------------------------
会诊理由：
${record.requestReason}

患者简要病情：
${record.patientBriefHistory}

会诊意见：
${record.consultationOpinion}

--------------------------------------------------------------------------------
三、会诊记录
--------------------------------------------------------------------------------
${record.consultationRecord}

================================================================================
`;
  }
}

// 导出常见模板字符串
export const templates = {
  // 入院记录模板
  admissionRecord: `{{#record}}
【入院记录】

记录时间：{{recordDateTime}}    记录医生：{{recordProvider}}

--------------------------------------------------------------------------------
一、主诉
--------------------------------------------------------------------------------
{{chiefComplaint}}

--------------------------------------------------------------------------------
二、现病史
--------------------------------------------------------------------------------
起病诱因：{{historyOfPresentIllness.onsetTrigger}}
起病时间：{{historyOfPresentIllness.onsetTime}}

主要症状：{{historyOfPresentIllness.symptomDescription}}

症状演变：{{historyOfPresentIllness.symptomProgression}}

--------------------------------------------------------------------------------
三、既往史
--------------------------------------------------------------------------------
过敏史：{{pastHistory.allergyHistory}}
手术史：{{pastHistory.surgeryHistory}}

--------------------------------------------------------------------------------
四、体格检查
--------------------------------------------------------------------------------
生命体征：T {{physicalExam.vitalSigns.temperature}} P {{physicalExam.vitalSigns.pulse}} R {{physicalExam.vitalSigns.respiratoryRate}} BP {{physicalExam.vitalSigns.bloodPressure}}

--------------------------------------------------------------------------------
五、辅助检查
--------------------------------------------------------------------------------
{{#assistantExams}}
- {{examType}}（{{examDate}}）：{{examResult}}
{{/assistantExams}}

--------------------------------------------------------------------------------
六、初步诊断
--------------------------------------------------------------------------------
{{#diagnoses.primaryDiagnosis}}
[{{certainty}}] {{name}}（{{code}}）
{{/diagnoses.primaryDiagnosis}}

{{#diagnoses.secondaryDiagnoses}}
[{{certainty}}] {{name}}（{{code}}）
{{/diagnoses.secondaryDiagnoses}}
{{/record}}`,

  // 病程记录模板
  progressNote: `{{#record}}
【病程记录】

记录时间：{{recordDateTime}}    记录医生：{{recordProvider}}

病情变化：
{{#病情变化}}
- 症状变化：{{symptomChanges}}
- 治疗效果：{{treatmentEffect}}
- 新发症状：{{newSymptoms}}
- 并发症：{{complications}}
{{/病情变化}}

诊疗计划：
{{#diagnosticAndTherapeuticPlan}}
- 当前诊断：{{currentDiagnosis}}
- 诊断依据：{{diagnosticThinking}}
- 治疗计划：{{treatmentPlan}}
- 检查计划：{{examinationPlan}}
{{/diagnosticAndTherapeuticPlan}}
{{/record}}`,

  // 出院记录模板
  dischargeRecord: `{{#record}}
【出院记录】

出院时间：{{recordDateTime}}    记录医生：{{recordProvider}}

--------------------------------------------------------------------------------
出院诊断：{{dischargeDiagnosis}}

--------------------------------------------------------------------------------
出院医嘱：
{{#dischargeOrders}}
- 带药：{{medication}}
- 复诊：{{followUpAppointment}}
- 指导：{{lifestyleInstructions}}
{{/dischargeOrders}}
{{/record}}`,
};

// 导出默认实例
export const templateEngine = new TemplateEngine();
