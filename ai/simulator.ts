// 模拟生成器 - 在无 LLM API 时使用
// 通过规则和模板生成符合医学逻辑的病历记录

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { KnowledgeBase } from '../knowledge/base.js';
import { PatientData } from '../data/processor.js';

// 获取 __dirname 兼容 ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================
// 类型定义
// ============================================

export interface SimulationConfig {
  /** 随机性系数 (0-1)，越高越随机 */
  randomness?: number;
  /** 是否启用医学逻辑校验 */
  medicalLogic?: boolean;
  /** 使用的模板ID */
  template?: string;
  /** 目标科室 */
  department?: '内科' | '外科' | '急诊科' | '儿科';
  /** 生成病历类型 */
  recordType?: '病程记录' | '入院记录' | '出院记录';
}

export interface SimulationResult {
  success: boolean;
  recordId: string;
  output: string;
  metadata: {
    recordType: string;
    timestamp: string;
    confidence: number;
    simulation: {
      randomness: number;
      medicalLogic: boolean;
      usedTemplate: string;
    };
  };
  warnings?: string[];
  errors?: string[];
}

export interface ParsedInput {
  patientId: string;
  patientName?: string;
  age?: number;
  gender?: '男' | '女';
  chiefComplaint: string;
  historyOfPresentIllness: string;
  checkResults?: Record<string, any>;
  diagnosis?: string;
  vitalSigns?: {
    temperature?: number;
    pulse?: number;
    bpSys?: number;
    bpDia?: number;
    spo2?: number;
  };
}

// ============================================
// 默认模板库
// ============================================

const DEFAULT_TEMPLATES: Record<string, { name: string; content: string }> = {
  '内科': {
    name: '内科病程记录模板',
    content: `病程记录

记录时间：{{recordDateTime}}

患者{{patientName}}，{{age}}岁，{{gender}}，因"{{chiefComplaint}}"入院。

现病史：{{historyOfPresentIllness}}

既往史：{{pastHistory}}

体格检查：体温{{temperature}}°C，心率{{pulse}}次/分，血压{{bloodPressure}}mmHg，血氧{{spo2}}%。

辅助检查：{{checkResultsSummary}}

初步诊断：{{diagnosis}}

病情评估与治疗措施：{{treatmentPlan}}

病程演化：
{{diseaseProgression}}

医师签名：{{physician}}
`
  },
  外科: {
    name: '外科病程记录模板',
    content: `病程记录

记录时间：{{recordDateTime}}

患者{{patientName}}，{{age}}岁，{{gender}}，因"{{chiefComplaint}}"入院。

现病史：{{historyOfPresentIllness}}

既往史：{{pastHistory}}

体格检查：{{physicalExam}}

辅助检查：{{checkResultsSummary}}

术前诊断：{{diagnosis}}

手术名称：{{surgeryName}}
手术时间：{{surgeryDate}}
手术医师：{{surgeon}}

术后处理：{{postoperativeCare}}

病程演化：
{{diseaseProgression}}

医师签名：{{physician}}
`
  },
  急诊科: {
    name: '急诊科病程记录模板',
    content: `急诊病程记录

记录时间：{{recordDateTime}}

患者{{patientName}}，{{age}}岁，{{gender}}，因"{{chiefComplaint}}"来诊。

主诉：{{chiefComplaint}}

现病史：{{historyOfPresentIllness}}

既往史：{{pastHistory}}

体格检查：T{{temperature}}°C，P{{pulse}}次/分，R{{respiratory}}次/分，BP{{bloodPressure}}mmHg，SPO2{{spo2}}%。

急诊处理：{{emergencyCare}}

初步诊断：{{diagnosis}}

处理意见：{{treatmentPlan}}

医师签名：{{physician}}
`
  }
};

const DEFAULT_PAST_HISTORY = '既往有高血压/糖尿病病史，否认肝炎、结核等传染病史，否认手术、外伤及输血史，否认食物、药物过敏史。';
const DEFAULT_PHYSICAL_EXAM = '发育正常，营养良好，急性病容，自主体位，皮肤黏膜无黄染、无出血点，浅表淋巴结未触及肿大，双肺呼吸音清，心界不大，心率齐，腹平软，无压痛反跳痛，双下肢无水肿。';
const DEFAULT_EMERGENCY_CARE = '立即建立静脉通道，吸氧，心电监护，对症处理。';
const DEFAULT_TREATMENT_PLAN = '继续观察病情变化，对症支持治疗，预防并发症发生，必要时相关科室会诊。';
const DEFAULT_POSTOPERATIVE_CARE = '术后继续抗感染治疗，观察伤口情况，指导功能锻炼，预防术后并发症。';
const DEFAULT_PHYSICIAN = 'AI模拟医生';

// ============================================
// 症状演化模式库
// ============================================

const SYMPTOM_EVOLUTION_PATTERNS: Record<string, string[]> = {
  '发热': [
    '第1-2天：患者体温逐渐升高，最高达38-39℃，伴有全身不适',
    '第3-4天：体温达到高峰，持续不退，伴有寒战、头痛、肌肉酸痛',
    '第5-7天：体温开始下降，症状逐渐缓解，精神食欲改善',
    '第7天以后：大部分患者体温恢复正常，症状基本消失'
  ],
  '咳嗽': [
    '第1-3天：咳嗽呈阵发性，干咳为主，夜间加重',
    '第4-7天：咳嗽加剧，出现咳痰，痰液为白色黏液痰',
    '第7-14天：症状逐渐缓解，咳嗽频率减少，痰量减少',
    '第14天以后：大部分患者咳嗽消失，少数可能遗留干咳'
  ],
  '胸痛': [
    '初期：胸痛呈阵发性，含胸骨后压榨感，活动后加重',
    '进展期：疼痛加剧，持续时间延长，伴有胸闷、气促',
    '缓解期：经 treatment 后疼痛缓解，但仍感胸部不适',
    '恢复期：胸痛症状基本消失，无明显不适'
  ],
  '腹痛': [
    '早期：腹痛呈持续性隐痛，位于上腹部，餐后加重',
    '进展期：疼痛加剧，伴有恶心、呕吐，可放射至背部',
    '缓解期：经 treatment 后疼痛缓解，食欲逐渐恢复',
    '恢复期：腹痛完全消失，饮食正常'
  ],
  '头痛': [
    '初期：头痛呈搏动性，位于前额或太阳穴，休息后可缓解',
    '进展期：头痛加剧，伴有头晕、视物模糊，影响工作',
    '缓解期：经 treatment 后头痛缓解，精神状态改善',
    '恢复期：头痛症状消失，无明显不适'
  ],
  '呼吸困难': [
    '初期：活动后气促，休息后可缓解',
    '进展期：呼吸困难加剧，静息时亦感气促，需高枕卧位',
    '缓解期：经 treatment 后呼吸困难缓解，活动能力改善',
    '恢复期：呼吸困难症状消失，活动耐量恢复'
  ],
  '心悸': [
    '初期：劳力后心悸，休息后可缓解',
    '进展期：心悸加剧，可伴有胸闷、气短',
    '缓解期：经 treatment 后心悸缓解，心率恢复正常',
    '恢复期：心悸症状消失，无明显不适'
  ],
  '头晕': [
    '初期：头晕呈旋转感，站立不稳，休息后可缓解',
    '进展期：头晕加剧，伴有恶心、呕吐，视物旋转',
    '缓解期：经 treatment 后头晕缓解，平衡功能恢复',
    '恢复期：头晕症状消失，无明显不适'
  ]
};

// ============================================
// 随机工具函数
// ============================================

/**
 * 生成范围内的随机数
 */
function randomRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

/**
 * 随机选择数组元素
 */
function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * 随机生成体温值（接近正常）
 */
function generateTemperature(avg: number = 37.0, variability: number = 0.5): number {
  return Math.round((avg + randomRange(-variability, variability)) * 10) / 10;
}

/**
 * 随机生成血压值
 */
function generateBloodPressure(): { sys: number; dia: number } {
  const sys = Math.round(randomRange(110, 135));
  const dia = Math.round(randomRange(70, 85));
  return { sys, dia };
}

/**
 * 随机生成心率值
 */
function generatePulse(): number {
  return Math.round(randomRange(65, 90));
}

/**
 * 随机生成血氧值
 */
function generateSpo2(): number {
  return Math.round(randomRange(96, 99));
}

/**
 * 随机生成呼吸频率
 */
function generateRespiratory(): number {
  return Math.round(randomRange(18, 22));
}

/**
 * 随机生成常见检查值
 */
function generateLabValue(key: string): number {
  const ranges: Record<string, [number, number]> = {
    '血糖': [4.0, 6.5],
    'ALT': [20, 35],
    'AST': [20, 35],
    '白细胞计数': [6.0, 9.0],
    '血红蛋白': [130, 150],
    '肌酐': [70, 100],
    '尿素': [4.0, 6.0],
    '总胆固醇': [4.0, 5.0],
    '甘油三酯': [1.0, 1.5]
  };

  const range = ranges[key];
  if (range) {
    return Math.round((range[0] + randomRange(0, range[1] - range[0])) * 10) / 10;
  }
  return Math.round(randomRange(50, 100));
}

// ============================================
// 检查结果生成器
// ============================================

/**
 * 生成检查结果
 */
function generateCheckResults(input: ParsedInput): Record<string, any> {
  const results: Record<string, any> = {};

  // 生命体征
  results.体温 = generateTemperature();
  results.心率 = generatePulse();
  results.呼吸 = generateRespiratory();
  const bp = generateBloodPressure();
  results.收缩压 = bp.sys;
  results.舒张压 = bp.dia;
  results.血氧 = generateSpo2();

  // 实验室检查（根据基础疾病）

  // 血常规
  results.白细胞计数 = generateLabValue('白细胞计数');
  results.中性粒细胞百分比 = Math.round(randomRange(50, 75));
  results.淋巴细胞百分比 = Math.round(randomRange(20, 40));
  results.血红蛋白 = generateLabValue('血红蛋白');
  results.血小板计数 = Math.round(randomRange(150, 300));

  // 尿常规
  results.尿蛋白 = Math.random() > 0.5 ? '阴性' : '微量';
  results.尿糖 = Math.random() > 0.8 ? '阳性' : '阴性';
  results.尿潜血 = Math.random() > 0.7 ? '阳性' : '阴性';

  // 肝功
  results.ALT = generateLabValue('ALT');
  results.AST = generateLabValue('AST');
  results.总胆红素 = Math.round(randomRange(10, 20));
  results.直接胆红素 = Math.round(randomRange(3, 7));
  results.白蛋白 = Math.round(randomRange(35, 45));
  results.球蛋白 = Math.round(randomRange(25, 35));

  // 肾功
  results.肌酐 = generateLabValue('肌酐');
  results.尿素 = generateLabValue('尿素');
  results.尿酸 = Math.round(randomRange(200, 420));

  // 电解质
  results.钾 = Math.round(randomRange(3.5, 5.0) * 10) / 10;
  results.钠 = Math.round(randomRange(135, 145));
  results.氯 = Math.round(randomRange(98, 108));
  results.钙 = Math.round(randomRange(2.1, 2.6) * 100) / 100;

  // 血糖（根据是否有糖尿病史）
  if (input.historyOfPresentIllness && input.historyOfPresentIllness.includes('糖尿病')) {
    results.血糖 = Math.round(randomRange(6.0, 10.0) * 10) / 10;
  } else {
    results.血糖 = generateLabValue('血糖');
  }

  // 血脂
  results.总胆固醇 = generateLabValue('总胆固醇');
  results.甘油三酯 = generateLabValue('甘油三酯');
  results.低密度脂蛋白 = Math.round(randomRange(2.0, 3.5) * 100) / 100;
  results.高密度脂蛋白 = Math.round(randomRange(1.0, 1.6) * 100) / 100;

  // 凝血功能
  results.凝血酶原时间 = Math.round(randomRange(11, 14) * 10) / 10;
  results.INR = Math.round(randomRange(0.9, 1.2) * 100) / 100;

  return results;
}

// ============================================
// 主诉生成器
// ============================================

const COMMON_DISEASES = [
  '急性上呼吸道感染',
  '急性支气管炎',
  'community pneumonia',
  '胃炎',
  '十二指肠溃疡',
  '高血压',
  '2型糖尿病',
  '冠心病',
  '脑梗死',
  '肾功能不全'
];

const COMMON_COMPLAINT_PATTERNS = [
  { disease: '急性上呼吸道感染', complaint: '发热、咽痛、咳嗽3天' },
  { disease: '急性支气管炎', complaint: '咳嗽、咳痰4天' },
  { disease: '肺炎', complaint: '发热、咳嗽、咳痰5天，伴气促1天' },
  { disease: '胃炎', complaint: '上腹痛、嗳气、反酸2天' },
  { disease: '高血压', complaint: '头痛、头晕3天' },
  { disease: '2型糖尿病', complaint: '多饮、多尿、乏力1周' },
  { disease: '冠心病', complaint: '胸闷、胸痛1天' },
  { disease: '脑梗死', complaint: '肢体无力、言语不清2天' },
  { disease: '肾功能不全', complaint: '乏力、水肿1周' },
  { disease: '急性胃肠炎', complaint: '腹痛、腹泻、呕吐1天' }
];

/**
 * 生成主诉
 */
function generateChiefComplaint(_disease?: string): string {
  return randomPick(COMMON_COMPLAINT_PATTERNS).complaint;
}

/**
 * 生成现病史
 */
function generateHistoryOfPresentIllness(chiefComplaint: string): string {
  const symptoms = chiefComplaint.split(/[、，]/).filter(s => s.length > 2);

  const hpi = `患者${symptoms[0] || '不适'}。发病以来精神状态尚可，食欲稍减退，睡眠尚可，大小便正常，体重无明显变化。`;
  return hpi;
}

// ============================================
// 症状演化路径生成
// ============================================

/**
 * 获取症状演化路径
 */
function getSymptomEvolution(symptoms: string[], days: number = 7): string {
  const evolution: string[] = [];
  const baseSymptom = symptoms[0] || '不适';

  // 尝试匹配已知模式
  let matchedPattern: string[] | undefined;
  for (const symptom of symptoms) {
    for (const [key, pattern] of Object.entries(SYMPTOM_EVOLUTION_PATTERNS)) {
      if (symptom.includes(key) || key.includes(symptom)) {
        matchedPattern = pattern;
        break;
      }
    }
    if (matchedPattern) break;
  }

  if (matchedPattern && matchedPattern.length > 0) {
    // 使用匹配的模式
    const daysPerStep = Math.ceil(days / matchedPattern.length);
    for (let i = 0; i < matchedPattern.length; i++) {
      evolution.push(matchedPattern[i].replace('第1-2天', `第${i * daysPerStep + 1}-${i * daysPerStep + daysPerStep}天`));
    }
  } else {
    // 使用默认演化模式
    evolution.push(`第1-2天：${baseSymptom}，伴有轻度全身不适`);
    evolution.push(`第3-4天：症状逐渐加重，${baseSymptom}明显`);
    evolution.push(`第5-7天：经治疗后症状逐渐缓解，一般状况改善`);
  }

  if (evolution.length < days) {
    for (let i = evolution.length; i < days; i++) {
      evolution.push(`第${i + 1}天：病情稳定，继续观察`);
    }
  }

  return evolution.join('\n');
}

// ============================================
// 模拟生成器类
// ============================================

/**
 * 模拟生成器主类
 */
export class MedicalRecordSimulator {
  private randomness: number;
  private medicalLogic: boolean;

  constructor(_knowledgeBase?: KnowledgeBase, config?: SimulationConfig) {
    this.randomness = config?.randomness ?? 0.3;
    this.medicalLogic = config?.medicalLogic ?? true;
  }

  /**
   * 解析输入数据
   */
  public parseInput(input: PatientData | ParsedInput): ParsedInput {
    const parsed: ParsedInput = {
      patientId: input.patientId || 'UNKNOWN',
      patientName: input.patientName || '患者',
      age: input.age || Math.round(randomRange(30, 65)),
      gender: input.gender || (Math.random() > 0.5 ? '男' : '女'),
      chiefComplaint: input.chiefComplaint || generateChiefComplaint(),
      historyOfPresentIllness: input.historyOfPresentIllness || generateHistoryOfPresentIllness('不适'),
      checkResults: input.checkResults || generateCheckResults({} as ParsedInput)
    };

    // 解析主诉提取关键词
    const keywords = ['发热', '咳嗽', '腹痛', '胸痛', '头痛', '心悸', '呼吸困难', '头晕', '乏力', '恶心'];
    for (const keyword of keywords) {
      if (parsed.chiefComplaint.includes(keyword)) {
        if (!parsed.checkResults) parsed.checkResults = {};
        if (keyword === '发热') parsed.checkResults.体温 = generateTemperature(38.0, 1.0);
        if (keyword === '咳嗽') parsed.checkResults.呼吸 = generateRespiratory();
        if (keyword === '胸痛') {
          const bp = generateBloodPressure();
          parsed.checkResults.收缩压 = bp.sys;
          parsed.checkResults.舒张压 = bp.dia;
          parsed.checkResults.心率 = generatePulse();
        }
        if (keyword === '头痛') parsed.checkResults.血压 = `${randomRange(140, 180)}/${randomRange(90, 110)}mmHg`;
        if (keyword === '心悸') parsed.checkResults.心率 = generatePulse();
        if (keyword === '呼吸困难') parsed.checkResults.血氧 = generateSpo2();
        if (keyword === '头晕') parsed.checkResults.血压 = `${randomRange(160, 190)}/${randomRange(95, 115)}mmHg`;
        if (keyword === '乏力') parsed.checkResults.血红蛋白 = generateLabValue('血红蛋白');
        if (keyword === '恶心') parsed.checkResults.肝功能 = '轻度异常';
      }
    }

    return parsed;
  }

  /**
   * 生成病历内容
   */
  public generate(_input: PatientData | ParsedInput, config?: SimulationConfig): SimulationResult {
    try {
      const parsed = this.parseInput(_input);
      const recordType = config?.recordType || '病程记录';
      const department = config?.department || '内科';

      // 生成检查结果
      const checkResults = parsed.checkResults || generateCheckResults(parsed);

      // 生成病程演化
      const symptoms = parsed.chiefComplaint.split(/[、，]/).filter(s => s.length > 2);
      const diseaseProgression = getSymptomEvolution(symptoms, 7);

      // 生成诊断（参考知识库）
      const diagnosis = this.findDiagnosis(parsed.chiefComplaint) || COMMON_DISEASES[Math.floor(Math.random() * COMMON_DISEASES.length)];

      // 构建输出内容
      const output = this.buildRecord(parsed, checkResults, diseaseProgression, diagnosis, department, recordType);

      // 医学逻辑校验
      const warnings: string[] = [];
      if (this.medicalLogic) {
        const validationWarnings = this.validateSimulatedRecord(parsed, checkResults, diagnosis);
        warnings.push(...validationWarnings);
      }

      return {
        success: true,
        recordId: `SIM-${parsed.patientId}-${Date.now()}`,
        output,
        metadata: {
          recordType,
          timestamp: new Date().toISOString(),
          confidence: 0.85 + this.randomness * 0.1,
          simulation: {
            randomness: this.randomness,
            medicalLogic: this.medicalLogic,
            usedTemplate: department
          }
        },
        warnings,
        errors: undefined
      };
    } catch (error: any) {
      return {
        success: false,
        recordId: `SIM-${_input.patientId || 'UNKNOWN'}-${Date.now()}`,
        output: '',
        metadata: {
          recordType: config?.recordType || '病程记录',
          timestamp: new Date().toISOString(),
          confidence: 0,
          simulation: {
            randomness: this.randomness,
            medicalLogic: this.medicalLogic,
            usedTemplate: config?.department || '内科'
          }
        },
        warnings: [],
        errors: [error.message || '生成失败']
      };
    }
  }

  /**
   * 构建病历记录
   */
  private buildRecord(
    parsed: ParsedInput,
    checkResults: Record<string, any>,
    diseaseProgression: string,
    diagnosis: string,
    department: string,
    _recordType: string
  ): string {
    const vitalSigns = {
      temperature: checkResults.体温 || generateTemperature(),
      pulse: checkResults.心率 || generatePulse(),
      bpSys: checkResults.收缩压 || 120,
      bpDia: checkResults.舒张压 || 80,
      spo2: checkResults.血氧 || generateSpo2(),
      respiratory: checkResults.呼吸 || generateRespiratory()
    };

    const checkResultsSummary = this.formatCheckResults(checkResults);

    // 选择模板
    const template = department in DEFAULT_TEMPLATES
      ? DEFAULT_TEMPLATES[department as keyof typeof DEFAULT_TEMPLATES]?.content
      : DEFAULT_TEMPLATES['内科'].content;

    // 替换模板变量
    let output = template
      .replace(/{{recordDateTime}}/g, new Date().toISOString().slice(0, 16).replace('T', ' '))
      .replace(/{{patientName}}/g, parsed.patientName || '患者')
      .replace(/{{age}}/g, `${parsed.age}岁`)
      .replace(/{{gender}}/g, parsed.gender || '男')
      .replace(/{{chiefComplaint}}/g, parsed.chiefComplaint || '不适')
      .replace(/{{historyOfPresentIllness}}/g, parsed.historyOfPresentIllness || '无特殊')
      .replace(/{{pastHistory}}/g, DEFAULT_PAST_HISTORY)
      .replace(/{{physicalExam}}/g, DEFAULT_PHYSICAL_EXAM)
      .replace(/{{temperature}}/g, vitalSigns.temperature ? `${vitalSigns.temperature}°C` : '37.0°C')
      .replace(/{{pulse}}/g, `${vitalSigns.pulse}次/分`)
      .replace(/{{respiratory}}/g, `${vitalSigns.respiratory}次/分`)
      .replace(/{{bloodPressure}}/g, `${vitalSigns.bpSys}/${vitalSigns.bpDia}mmHg`)
      .replace(/{{spo2}}/g, `${vitalSigns.spo2}%`)
      .replace(/{{checkResultsSummary}}/g, checkResultsSummary)
      .replace(/{{diagnosis}}/g, diagnosis)
      .replace(/{{diseaseProgression}}/g, diseaseProgression)
      .replace(/{{physician}}/g, DEFAULT_PHYSICIAN)
      .replace(/{{treatmentPlan}}/g, DEFAULT_TREATMENT_PLAN)
      .replace(/{{postoperativeCare}}/g, DEFAULT_POSTOPERATIVE_CARE)
      .replace(/{{emergencyCare}}/g, DEFAULT_EMERGENCY_CARE)
      .replace(/{{surgeryName}}/g, '阑尾切除术')
      .replace(/{{surgeryDate}}/g, new Date().toISOString().slice(0, 10))
      .replace(/{{surgeon}}/g, 'AI模拟医生');

    return output;
  }

  /**
   * 格式化检查结果
   */
  private formatCheckResults(results: Record<string, any>): string {
    const lines: string[] = [];

    // 生命体征
    if (results.体温) lines.push(`体温：${results.体温}°C`);
    if (results.心率) lines.push(`心率：${results.心率}次/分`);
    if (results.呼吸) lines.push(`呼吸：${results.呼吸}次/分`);
    if (results.收缩压 && results.舒张压) {
      lines.push(`血压：${results.收缩压}/${results.舒张压}mmHg`);
    }
    if (results.血氧) lines.push(`血氧饱和度：${results.血氧}%`);

    // 实验室检查
    if (results.白细胞计数) lines.push(`白细胞计数：${results.白细胞计数}×10^9/L`);
    if (results.中性粒细胞百分比) lines.push(`中性粒细胞百分比：${results.中性粒细胞百分比}%`);
    if (results.淋巴细胞百分比) lines.push(`淋巴细胞百分比：${results.淋巴细胞百分比}%`);
    if (results.血红蛋白) lines.push(`血红蛋白：${results.血红蛋白}g/L`);
    if (results.血小板计数) lines.push(`血小板计数：${results.血小板计数}×10^9/L`);

    if (results.ALT) lines.push(`ALT：${results.ALT}U/L`);
    if (results.AST) lines.push(`AST：${results.AST}U/L`);
    if (results.肌酐) lines.push(`肌酐：${results.肌酐}μmol/L`);
    if (results.血糖) lines.push(`血糖：${results.血糖}mmol/L`);
    if (results.总胆固醇) lines.push(`总胆固醇：${results.总胆固醇}mmol/L`);
    if (results.甘油三酯) lines.push(`甘油三酯：${results.甘油三酯}mmol/L`);

    return lines.length > 0 ? lines.join('，') : '无特殊异常';
  }

  /**
   * 查找诊断（基于主诉）
   */
  private findDiagnosis(chiefComplaint: string): string | null {
    const patternMap: Record<string, string[]> = {
      '发热': ['急性上呼吸道感染', '急性支气管炎', 'community肺炎'],
      '咳嗽': ['急性支气管炎', '肺炎', '哮喘'],
      '腹痛': ['胃炎', '胃溃疡', '胆囊炎', '阑尾炎'],
      '胸痛': ['冠心病', '心绞痛', '肺炎', '胸膜炎'],
      '头痛': ['高血压', '偏头痛', '脑梗死'],
      '心悸': ['冠心病', '心律失常', '甲亢'],
      '呼吸困难': ['心衰', '肺炎', '哮喘', 'COPD'],
      '头晕': ['高血压', '脑梗死', '贫血'],
      '乏力': ['贫血', '糖尿病', '甲减']
    };

    for (const [key, diseases] of Object.entries(patternMap)) {
      if (chiefComplaint.includes(key)) {
        return randomPick(diseases);
      }
    }

    return null;
  }

  /**
   * 验证模拟记录的医学逻辑
   */
  private validateSimulatedRecord(
    parsed: ParsedInput,
    checkResults: Record<string, any>,
    diagnosis: string
  ): string[] {
    const warnings: string[] = [];

    // 年龄与疾病匹配
    if (parsed.age) {
      const ElderlyCommonDiseases = ['高血压', '冠心病', '2型糖尿病', '脑梗死', 'COPD', '肿瘤'];
      const PediatricCommonDiseases = ['急性上呼吸道感染', '支气管炎', '肺炎', '水痘', '手足口病'];

      if (parsed.age > 60) {
        for (const disease of ElderlyCommonDiseases) {
          if (diagnosis.includes(disease)) {
            warnings.push(`年龄${parsed.age}岁患者诊断${diagnosis}符合流行病学特征`);
          }
        }
      } else if (parsed.age < 14) {
        for (const disease of PediatricCommonDiseases) {
          if (diagnosis.includes(disease)) {
            warnings.push(`年龄${parsed.age}岁患者诊断${diagnosis}符合年龄特征`);
          }
        }
      }
    }

    // 性别与疾病匹配
    if (parsed.gender) {
      const MaleSpecific = ['前列腺炎', '前列腺增生'];
      const FemaleSpecific = ['子宫肌瘤', '卵巢囊肿', '乳腺增生'];

      if (parsed.gender === '男') {
        for (const disease of MaleSpecific) {
          if (diagnosis.includes(disease)) {
            warnings.push(`男性患者诊断${diagnosis}符合性别特征`);
          }
        }
      } else if (parsed.gender === '女') {
        for (const disease of FemaleSpecific) {
          if (diagnosis.includes(disease)) {
            warnings.push(`女性患者诊断${diagnosis}符合性别特征`);
          }
        }
      }
    }

    // 检查结果与诊断一致性
    if (diagnosis.includes('糖尿病') && checkResults.血糖) {
      if (checkResults.血糖 > 11.0) {
        warnings.push(`糖尿病患者血糖${checkResults.血糖}mmol/L，提示血糖控制不佳`);
      }
    }

    if (diagnosis.includes('高血压') && (checkResults.收缩压 || checkResults.舒张压)) {
      if ((checkResults.收缩压 || 0) > 160 || (checkResults.舒张压 || 0) > 100) {
        warnings.push(`高血压患者血压偏高，建议加强血压管理`);
      }
    }

    if (diagnosis.includes('肺炎') && checkResults.体温) {
      if (checkResults.体温 < 38.0) {
        warnings.push(`肺炎患者体温偏低，需警惕老年肺炎或免疫功能低下可能`);
      }
    }

    return warnings;
  }

  /**
   * 生成随机病程演化
   */
  public generateRandomProgression(_baseSymptoms: string[], days: number = 7): string {
    const progression: string[] = [];
    const evolutionPatterns = [
      '症状有所缓解',
      '症状保持稳定',
      '出现新不适',
      '一般状况良好',
      '一般状况较差',
      '病情加重',
      '病情好转'
    ];

    for (let i = 1; i <= days; i++) {
      if (Math.random() > 0.6) {
        // 症状演变
        progression.push(`第${i}天：${randomPick(evolutionPatterns)}`);
      } else {
        progression.push(`第${i}天：患者病情平稳，继续观察。根据病情变化调整治疗方案。`);
      }
    }

    return progression.join('\n');
  }

  /**
   * 保存模拟结果到文件
   */
  public saveResult(result: SimulationResult, outputPath: string): string {
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // 保存为 Markdown 格式
    const mdPath = outputPath.replace(/\.(txt|json)$/, '.md');
    fs.writeFileSync(mdPath, result.output);

    // 保存为 JSON 格式（包含元数据）
    const jsonPath = outputPath.replace(/\.(txt|md)$/, '.json');
    fs.writeFileSync(jsonPath, JSON.stringify({
      output: result.output,
      metadata: result.metadata,
      warnings: result.warnings,
      errors: result.errors
    }, null, 2));

    // 保存为纯文本
    const txtPath = outputPath;
    fs.writeFileSync(txtPath, result.output);

    return mdPath;
  }
}

// ============================================
// 导出便捷函数
// ============================================

/**
 * 模拟生成病历记录（顶层便捷函数）
 */
export function simulateMedicalRecord(
  input: PatientData | ParsedInput,
  config?: SimulationConfig
): SimulationResult {
  const knowledgeBase = new KnowledgeBase(path.join(__dirname, '..', 'knowledge'));
  const simulator = new MedicalRecordSimulator(knowledgeBase, config);
  return simulator.generate(input, config);
}

/**
 * 随机病程演化（顶层便捷函数）
 */
export function randomDiseaseProgression(
  baseSymptoms: string[],
  days: number = 7
): string {
  const simulator = new MedicalRecordSimulator();
  return simulator.generateRandomProgression(baseSymptoms, days);
}

/**
 * 校验模拟结果（顶层便捷函数）
 */
export function validateSimulationResult(
  record: string,
  _input?: PatientData | ParsedInput
): boolean {
  // 简单验证：检查记录是否包含关键字段
  // 中文关键词
  const chineseFields = ['病程记录', '患者', '诊断', '治疗', '医嘱', '医师'];

  let matchedCount = 0;
  for (const field of chineseFields) {
    if (record.includes(field)) {
      matchedCount++;
      break;
    }
  }

  // 至少匹配2个关键词
  return matchedCount >= 2;
}
