// 规则校验模块
// 实现病历文书的规则校验功能

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { KnowledgeBase } from '../knowledge/base.js';
import { ProgressNote, ValidationReminder } from '../types/medical-records.js';

// 获取 __dirname 兼容 ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================
// 校验结果类型定义
// ============================================

export interface ValidationError {
  id: string;
  type: 'error' | 'warning' | 'info';
  category: 'timeline' | 'medication' | 'diagnosis' | 'format' | 'logic';
  message: string;
  location?: string;
  suggestedFix?: string;
  relatedData?: any;
}

export interface ValidationResult {
  isValid: boolean;
  score: number;
  issues: ValidationError[];
  passedChecks: number;
  failedChecks: number;
}

// ============================================
// 校验器类
// ============================================

export class Validator {
  private knowledgeBase: KnowledgeBase;
  private rulesDir: string;

  constructor(knowledgeBase: KnowledgeBase, rulesDir?: string) {
    this.knowledgeBase = knowledgeBase;
    this.rulesDir = rulesDir || path.join(__dirname, '..', 'data', 'rules');
  }

  /**
   * 验证病历记录
   */
  public validateRecord(record: any, options?: {StrictMode?: boolean}): ValidationResult {
    const issues: ValidationError[] = [];
    const strictMode = options?.StrictMode ?? false;

    // 时间线合理性检查
    issues.push(...this.validateTimeline(record));

    // 药物相互作用检查
    issues.push(...this.validateMedications(record));

    // 诊断与症状匹配检查
    issues.push(...this.validateDiagnosis(record));

    // 格式检查
    issues.push(...this.validateFormat(record));

    // 逻辑检查
    issues.push(...this.validateLogic(record));

    // 计算得分
    const totalChecks = issues.length;
    const errorCount = issues.filter(i => i.type === 'error').length;
    const warningCount = issues.filter(i => i.type === 'warning').length;
    const infoCount = issues.filter(i => i.type === 'info').length;

    // 得分计算：每个error扣20分，每个warning扣10分，info不扣分
    let score = 100 - (errorCount * 20) - (warningCount * 10);
    score = Math.max(0, Math.min(100, score));

    const result: ValidationResult = {
      isValid: strictMode ? errorCount === 0 : errorCount <= 2,
      score,
      issues,
      passedChecks: totalChecks - errorCount - warningCount,
      failedChecks: errorCount + warningCount
    };

    return result;
  }

  // =========================================
  // 时间线合理性检查
  // =========================================

  /**
   * 验证时间线合理性
   */
  private validateTimeline(record: any): ValidationError[] {
    const issues: ValidationError[] = [];
    const today = new Date();

    // 检查记录日期
    if (record.recordDateTime) {
      const recordDate = new Date(record.recordDateTime);
      if (recordDate > today) {
        issues.push({
          id: 'TL001',
          type: 'warning',
          category: 'timeline',
          message: '记录日期在未来，可能存在录入错误',
          location: 'record.recordDateTime',
          suggestedFix: '请检查记录日期是否正确'
        });
      }

      // 检查记录日期与患者出生日期的逻辑
      if (record.patientInfo?.birthDate) {
        const birthDate = new Date(record.patientInfo.birthDate);
        const ageInDays = (recordDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24);
        if (ageInDays < 0) {
          issues.push({
            id: 'TL002',
            type: 'error',
            category: 'timeline',
            message: '记录日期早于患者出生日期',
            location: 'record.recordDateTime vs patientInfo.birthDate',
            suggestedFix: '请检查出生日期和记录日期'
          });
        }
      }
    }

    // 检查入院日期和出院日期
    if (record.admissionDate && record.dischargeDate) {
      const admissionDate = new Date(record.admissionDate);
      const dischargeDate = new Date(record.dischargeDate);
      if (dischargeDate < admissionDate) {
        issues.push({
          id: 'TL003',
          type: 'error',
          category: 'timeline',
          message: '出院日期早于入院日期',
          location: 'admissionDate vs dischargeDate',
          suggestedFix: '请检查入院和出院日期'
        });
      }
    }

    // 检查症状时间线
    if (record.symptomChanges) {
      const symptomTimeline = this.extractSymptomTimeline(record.symptomChanges);
      if (symptomTimeline.length > 1) {
        // 检查症状是否合理演变
        for (let i = 1; i < symptomTimeline.length; i++) {
          const prev = symptomTimeline[i - 1];
          const curr = symptomTimeline[i];
          if (prev && curr && this.isSymptomWorsening(prev, curr)) {
            // 检查是否有对应的治疗措施更新
            if (!record.treatmentPlan || !record.treatmentPlan.includes(curr)) {
              issues.push({
                id: 'TL004',
                type: 'warning',
                category: 'timeline',
                message: `症状从"${prev}"发展到"${curr}"，但未见相应治疗调整`,
                location: 'symptomChanges',
                suggestedFix: '请补充相应的治疗调整记录'
              });
            }
          }
        }
      }
    }

    return issues;
  }

  /**
   * 提取症状时间线
   */
  private extractSymptomTimeline(symptomText: string): string[] {
    // 简单按逗号、分号、句号分割
    const separators = /[，；。；、]/;
    const parts = symptomText.split(separators).map(s => s.trim()).filter(Boolean);

    // 提取时间相关的描述
    const timePattern = /第\d+天|第\d+-\d+天|早期|进展期|后期|急性期|慢性期/;
    const timelineSymptoms: string[] = [];

    for (const part of parts) {
      if (timePattern.test(part) || part.length > 5) {
        timelineSymptoms.push(part);
      }
    }

    return timelineSymptoms;
  }

  /**
   * 判断症状是否加重
   */
  private isSymptomWorsening(prev: string, curr: string): boolean {
    const worseningKeywords = ['加剧', '加重', '升高', '下降', '恶化', '扩展', '增多'];
    return worseningKeywords.some(keyword => curr.includes(keyword));
  }

  // =========================================
  // 药物相互作用检查
  // =========================================

  /**
   * 验证药物相互作用
   */
  private validateMedications(record: any): ValidationError[] {
    const issues: ValidationError[] = [];
    const medications = this.knowledgeBase.getMedicationGuide();

    // 获取记录中的药物
    const prescribedDrugs = this.extractPrescribedDrugs(record);

    if (prescribedDrugs.length === 0) {
      return issues;
    }

    // 检查每个药物的禁忌症
    for (const drug of prescribedDrugs) {
      const medicationInfo = medications.find(m =>
        m.name?.toLowerCase() === drug.toLowerCase() ||
        m.aliases?.some((a: string) => a.toLowerCase() === drug.toLowerCase())
      );

      if (medicationInfo) {
        // 检查禁忌症
        if (record.patientInfo && medicationInfo.contraindications) {
          for (const contraindication of medicationInfo.contraindications) {
            if (this.matchesContraindication(contraindication, record.patientInfo)) {
              issues.push({
                id: 'MED001',
                type: 'error',
                category: 'medication',
                message: `药物"${medicationInfo.name}"存在禁忌症: ${contraindication}`,
                location: `medications.${medicationInfo.name}`,
                suggestedFix: `请考虑更换药物，避免使用${contraindication}患者`
              });
            }
          }
        }

        // 检查药物相互作用
        if (medicationInfo.interactions) {
          for (const interaction of medicationInfo.interactions) {
            if (prescribedDrugs.some(d => d.toLowerCase() === interaction.toLowerCase())) {
              issues.push({
                id: 'MED002',
                type: 'warning',
                category: 'medication',
                message: `药物"${medicationInfo.name}"与"${interaction}"存在已知相互作用`,
                location: `medications.${medicationInfo.name}.interactions`,
                suggestedFix: '请评估药物相互作用风险，必要时调整剂量'
              });
            }
          }
        }
      }
    }

    // 检查药物用量
    for (const drug of prescribedDrugs) {
      const medicationInfo = medications.find(m => m.name?.toLowerCase() === drug.toLowerCase());
      if (medicationInfo && medicationInfo.commonDosage) {
        // 检查是否有用药频率和剂量信息
        if (record.prescription) {
          const drugPrescription = record.prescription.find((p: any) =>
            p.drug?.toLowerCase() === drug.toLowerCase()
          );
          if (drugPrescription && !this.validateDosage(drugPrescription, medicationInfo)) {
            issues.push({
              id: 'MED003',
              type: 'warning',
              category: 'medication',
              message: `药物"${drug}"的剂量或频率可能异常`,
              location: `prescription.${drug}`,
              suggestedFix: '请核对常规用量：' + medicationInfo.commonDosage
            });
          }
        }
      }
    }

    return issues;
  }

  /**
   * 提取处方中的药物
   */
  private extractPrescribedDrugs(record: any): string[] {
    const drugs: string[] = [];

    // 从医嘱中提取
    if (record.advice) {
      const adviceText = typeof record.advice === 'string'
        ? record.advice
        : JSON.stringify(record.advice);

      // 常见药物关键词
      const drugKeywords = ['阿莫西林', '对乙酰氨基酚', '阿司匹林', '硝苯地平', '二甲双胍', '奥美拉唑', '头孢', '青霉素', ' glucophage', ' lopressor'];
      for (const keyword of drugKeywords) {
        if (adviceText.includes(keyword)) {
          drugs.push(keyword);
        }
      }
    }

    // 从处方中提取
    if (record.prescription && Array.isArray(record.prescription)) {
      for (const item of record.prescription) {
        if (item.drug) {
          drugs.push(item.drug);
        }
      }
    }

    // 从治疗计划中提取
    if (record.treatmentPlan && typeof record.treatmentPlan === 'string') {
      const treatmentText = record.treatmentPlan;
      const drugKeywords = ['抗生素', '降压药', '降糖药', '解热镇痛', '抑酸药', '护肝药'];
      for (const keyword of drugKeywords) {
        if (treatmentText.includes(keyword)) {
          drugs.push(keyword);
        }
      }
    }

    return drugs;
  }

  /**
   * 匹配禁忌症
   */
  private matchesContraindication(contraindication: string, patientInfo: any): boolean {
    // 检查过敏史
    if (patientInfo.allergyHistory && contraindication.includes('过敏')) {
      const allergyText = patientInfo.allergyHistory.toLowerCase();
      const contraindicationText = contraindication.toLowerCase();
      return allergyText.includes(contraindicationText.replace('过敏', ''));
    }

    // 检查其他禁忌症关键词
    const patientText = JSON.stringify(patientInfo).toLowerCase();
    const contraindicationText = contraindication.toLowerCase();

    if (contraindicationText.includes('肝功能')) {
      return patientText.includes('肝') || patientText.includes('liver');
    }
    if (contraindicationText.includes('肾功能')) {
      return patientText.includes('肾') || patientText.includes('kidney');
    }

    return false;
  }

  /**
   * 验证药物剂量
   */
  private validateDosage(prescription: any, medicationInfo: any): boolean {
    const commonDosage = medicationInfo.commonDosage?.toLowerCase() || '';
    const prescribedDosage = (prescription.dosage || '').toLowerCase();

    // 简单检查：如果处方中没有剂量信息，返回false
    if (!prescribedDosage && !commonDosage.includes('根据')) {
      return false;
    }

    // 检查是否有关键剂量信息
    const dosagePatterns = [
      /\d+mg/i,
      /\d+g/i,
      /\d+单位/i,
      /每\d+小时/i,
      /每日/i
    ];

    for (const pattern of dosagePatterns) {
      if (pattern.test(commonDosage) && !pattern.test(prescribedDosage)) {
        return false;
      }
    }

    return true;
  }

  // =========================================
  // 诊断与症状匹配检查
  // =========================================

  /**
   * 验证诊断与症状匹配
   */
  private validateDiagnosis(record: any): ValidationError[] {
    const issues: ValidationError[] = [];
    const diagnosisRules = this.knowledgeBase.getDiagnosisRules();

    // 获取诊断和症状
    const diagnoses = this.extractDiagnoses(record);
    const symptoms = this.extractSymptoms(record);

    // 检查每个诊断的症状支持
    for (const diagnosis of diagnoses) {
      const rule = this.findDiagnosisRule(diagnosis, diagnosisRules);

      if (rule) {
        // 检查是否有足够的症状支持诊断
        if (rule.symptoms && rule.symptoms.length > 0) {
          const matchingSymptoms = rule.symptoms.filter((s: string) =>
            symptoms.some(sym => sym.toLowerCase().includes(s.toLowerCase()))
          );

          if (matchingSymptoms.length < Math.ceil(rule.symptoms.length / 2)) {
            issues.push({
              id: 'DIA001',
              type: 'warning',
              category: 'diagnosis',
              message: `诊断"${diagnosis}"缺少典型症状支持`,
              location: `diagnoses.${diagnosis}`,
              suggestedFix: `该诊断通常伴随症状: ${rule.symptoms.join(', ')}`
            });
          }
        }

        // 检查是否进行了必要的检查
        if (rule.commonTests && record.assistantExams) {
          const performedTests = record.assistantExams.map((e: any) => e.examType?.toLowerCase() || '');
          const requiredTests = rule.commonTests.filter((t: string) =>
            !performedTests.some((pt: string) => pt.includes(t.toLowerCase()))
          );

          if (requiredTests.length > rule.commonTests.length / 2) {
            issues.push({
              id: 'DIA002',
              type: 'info',
              category: 'diagnosis',
              message: `诊断"${diagnosis}"建议补充检查: ${requiredTests.join(', ')}`,
              location: `diagnoses.${diagnosis}`,
              suggestedFix: '请根据诊断指南完善相关检查'
            });
          }
        }
      } else {
        // 未知诊断提示
        issues.push({
          id: 'DIA003',
          type: 'info',
          category: 'diagnosis',
          message: `未知诊断"${diagnosis}"，请确认诊断名称是否规范`,
          location: `diagnoses.${diagnosis}`,
          suggestedFix: '建议使用ICD-10标准诊断名称'
        });
      }
    }

    // 检查症状与主诉的一致性
    if (symptoms.length > 0 && record.chiefComplaint) {
      const complaintText = record.chiefComplaint.toLowerCase();
      const symptomMatches = symptoms.filter((s: string) =>
        complaintText.includes(s.toLowerCase())
      );

      if (symptomMatches.length < symptoms.length * 0.5) {
        issues.push({
          id: 'DIA004',
          type: 'warning',
          category: 'diagnosis',
          message: '现病史中的症状与主诉一致性较低',
          location: 'chiefComplaint vs symptoms',
          suggestedFix: '请检查主诉是否准确概括了患者的主要问题'
        });
      }
    }

    return issues;
  }

  /**
   * 提取诊断
   */
  private extractDiagnoses(record: any): string[] {
    const diagnoses: string[] = [];

    if (record.diagnoses) {
      if (record.diagnoses.primaryDiagnosis?.name) {
        diagnoses.push(record.diagnoses.primaryDiagnosis.name);
      }
      if (record.diagnoses.secondaryDiagnoses) {
        for (const diag of record.diagnoses.secondaryDiagnoses) {
          if (diag.name) {
            diagnoses.push(diag.name);
          }
        }
      }
    }

    if (record.diagnosis) {
      diagnoses.push(record.diagnosis);
    }

    if (record.currentDiagnosis) {
      diagnoses.push(record.currentDiagnosis);
    }

    return diagnoses;
  }

  /**
   * 提取症状
   */
  private extractSymptoms(record: any): string[] {
    const symptoms: string[] = [];

    // 从症状变化中提取
    if (record.symptomChanges) {
      const text = record.symptomChanges;
      // 简单分词
      const parts = text.split(/[，；。]/).map((s: string) => s.trim()).filter(Boolean);
      symptoms.push(...parts);
    }

    // 从现病史中提取
    if (record.historyOfPresentIllness) {
      symptoms.push(record.historyOfPresentIllness);
    }

    // 从主诉中提取
    if (record.chiefComplaint) {
      symptoms.push(record.chiefComplaint);
    }

    return symptoms;
  }

  /**
   * 查找诊断规则
   */
  private findDiagnosisRule(diagnosisName: string, rules: any[]): any | null {
    return rules.find((rule: any) =>
      rule.disease?.toLowerCase() === diagnosisName.toLowerCase()
    ) || null;
  }

  // =========================================
  // 格式检查
  // =========================================

  /**
   * 验证基本格式
   */
  private validateFormat(record: any): ValidationError[] {
    const issues: ValidationError[] = [];

    // 必填字段检查
    const requiredFields: [string, string[]][] = [
      ['patientInfo', ['patientId']],
      ['入院记录', ['recordDateTime', 'recordProvider']],
      ['病程记录', ['recordDateTime', 'noteType']],
      ['出院记录', ['dischargeDate', 'dischargeDiagnosis']]
    ];

    for (const [recordType, fields] of requiredFields) {
      if (record.recordType === recordType || !record.recordType) {
        for (const field of fields) {
          if (!this.pathExists(record, field)) {
            issues.push({
              id: 'FMT001',
              type: 'error',
              category: 'format',
              message: `缺少必填字段: ${field}`,
              location: field,
              suggestedFix: `请提供${field}信息`
            });
          }
        }
      }
    }

    // 文本字段长度检查
    if (record.chiefComplaint && record.chiefComplaint.length > 100) {
      issues.push({
        id: 'FMT002',
        type: 'warning',
        category: 'format',
        message: '主诉过长，建议精简到100字以内',
        location: 'chiefComplaint',
        suggestedFix: '主诉应简明扼要，突出核心症状'
      });
    }

    if (record.historyOfPresentIllness && record.historyOfPresentIllness.length > 500) {
      issues.push({
        id: 'FMT003',
        type: 'warning',
        category: 'format',
        message: '现病史过长，建议精简到500字以内',
        location: 'historyOfPresentIllness',
        suggestedFix: '现病史应重点突出，避免冗余'
      });
    }

    return issues;
  }

  /**
   * 检查路径是否存在
   */
  private pathExists(obj: any, path: string): boolean {
    const parts = path.split('.');
    let current: any = obj;

    for (const part of parts) {
      if (current === null || current === undefined || !(part in current)) {
        return false;
      }
      current = current[part];
    }

    return true;
  }

  // =========================================
  // 逻辑检查
  // =========================================

  /**
   * 验证逻辑一致性
   */
  private validateLogic(record: any): ValidationError[] {
    const issues: ValidationError[] = [];

    // 年龄与疾病合理性检查
    if (record.patientInfo?.age) {
      const age = record.patientInfo.age;

      // 儿童常见病检查
      if (age < 14) {
        const diagnoses = this.extractDiagnoses(record).map(d => d.toLowerCase());
        const adultOnlyDiseases = ['2型糖尿病', '高血压', '冠心病', '肺癌', '胃癌'];
        for (const disease of adultOnlyDiseases) {
          if (diagnoses.some(d => d.includes(disease.toLowerCase()))) {
            issues.push({
              id: 'LOG001',
              type: 'warning',
              category: 'logic',
              message: `诊断"${disease}"在${age}岁患者中可能性较低`,
              location: 'patientInfo.age vs diagnoses',
              suggestedFix: '请重新评估诊断，考虑儿童特有疾病'
            });
          }
        }
      }

      // 老年人常见病检查
      if (age >= 65) {
        const diagnoses = this.extractDiagnoses(record).map(d => d.toLowerCase());
        const elderlySensitiveDrugs = ['二甲双胍', '硝苯地平', '阿司匹林'];
        const prescribedDrugs = this.extractPrescribedDrugs(record).map(d => d.toLowerCase());
        for (const drug of elderlySensitiveDrugs) {
          if (prescribedDrugs.some(d => d.includes(drug))) {
            issues.push({
              id: 'LOG002',
              type: 'info',
              category: 'logic',
              message: `药物"${drug}"在老年患者中需注意剂量调整`,
              location: 'patientInfo.age vs medications',
              suggestedFix: '老年患者用药应从小剂量开始，密切观察'
            });
          }
        }
      }
    }

    // 性别与疾病检查
    if (record.patientInfo?.gender) {
      const diagnoses = this.extractDiagnoses(record).map(d => d.toLowerCase());
      const genderSpecificConditions: [string, string[]][] = [
        ['男', ['前列腺炎', '前列腺增生', '睾丸炎']],
        ['女', ['子宫肌瘤', '卵巢囊肿', '乳腺增生']]
      ];

      for (const [gender, conditions] of genderSpecificConditions) {
        if (record.patientInfo.gender === gender) {
          for (const condition of conditions) {
            if (diagnoses.some(d => d.includes(condition))) {
              // 正常，无需提示
            }
          }
        } else {
          // 检查是否有跨性别诊断
          for (const condition of conditions) {
            if (diagnoses.some(d => d.includes(condition))) {
              issues.push({
                id: 'LOG003',
                type: 'warning',
                category: 'logic',
                message: `诊断"${condition}"与患者性别不匹配`,
                location: 'patientInfo.gender vs diagnoses',
                suggestedFix: '请重新评估该诊断的合理性'
              });
            }
          }
        }
      }
    }

    // 生命体征逻辑检查
    if (record.vitalSigns) {
      const vs = record.vitalSigns;

      // 体温异常
      if (vs.temperature) {
        const temp = parseFloat(vs.temperature);
        if (temp < 35 || temp > 42) {
          issues.push({
            id: 'LOG004',
            type: 'error',
            category: 'logic',
            message: `体温 ${temp}°C 超出正常生理范围`,
            location: 'vitalSigns.temperature',
            suggestedFix: '请核实体温测量值'
          });
        }
      }

      // 心率异常
      if (vs.pulse) {
        const pulse = parseFloat(vs.pulse);
        if (pulse < 30 || pulse > 200) {
          issues.push({
            id: 'LOG005',
            type: 'error',
            category: 'logic',
            message: `心率 ${pulse} 次/分超出正常生理范围`,
            location: 'vitalSigns.pulse',
            suggestedFix: '请核实心率测量值'
          });
        }
      }

      // 血压异常
      if (vs.systolicPressure && vs.diastolicPressure) {
        const sbp = parseFloat(vs.systolicPressure);
        const dbp = parseFloat(vs.diastolicPressure);
        if (sbp < 50 || sbp > 300 || dbp < 30 || dbp > 200) {
          issues.push({
            id: 'LOG006',
            type: 'error',
            category: 'logic',
            message: `血压 ${sbp}/${dbp} mmHg 超出正常生理范围`,
            location: 'vitalSigns.systolicPressure vs diastolicPressure',
            suggestedFix: '请核实血压测量值'
          });
        }
      }
    }

    return issues;
  }
}

// ============================================
// 静态验证函数
// ============================================

/**
 * 验证病历记录（简化接口）
 */
export async function validateRecord(
  inputPath: string,
  options?: { rulesDir?: string; strictMode?: boolean }
): Promise<ValidationResult> {
  try {
    // 读取输入文件
    const content = fs.readFileSync(inputPath, 'utf-8');
    let record: any;

    try {
      record = JSON.parse(content);
    } catch {
      throw new Error('输入文件不是有效的JSON格式');
    }

    // 加载知识库
    const knowledgePath = options?.rulesDir || path.join(__dirname, '..', 'knowledge');
    const knowledgeBase = new KnowledgeBase(knowledgePath);

    // 创建验证器并执行验证
    const validator = new Validator(knowledgeBase, options?.rulesDir);
    return validator.validateRecord(record, { StrictMode: options?.strictMode ?? false });
  } catch (error: any) {
    return {
      isValid: false,
      score: 0,
      issues: [{
        id: 'SYS001',
        type: 'error',
        category: 'format',
        message: error.message || '验证失败',
        location: 'system'
      }],
      passedChecks: 0,
      failedChecks: 1
    };
  }
}
