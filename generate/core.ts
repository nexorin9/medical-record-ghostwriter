// 生成核心逻辑

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { MedicalRecordInput, MedicalRecordOutput } from './types.js';
import { KnowledgeBase } from '../knowledge/base.js';

// 获取 __dirname 兼容 ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 默认模板
const DEFAULT_TEMPLATE = `# 病历记录

## 基本信息
- 患者ID: {{patientId}}
- 患者姓名: {{patientName}}
- 年龄: {{age}}
- 性别: {{gender}}

## 主诉
{{chiefComplaint}}

## 现病史
{{historyOfPresentIllness}}

## 检查结果摘要
{{checkResultsSummary}}

## 诊断与分析
{{diagnosisAnalysis}}

## 病程演化
{{diseaseProgression}}

## 医嘱建议
{{advice}}

---
生成时间: {{timestamp}}
记录类型: {{recordType}}
`;

/**
 * 解析检查结果，提取关键指标
 */
export function parseCheckResults(results: Record<string, any>): Record<string, any> {
  const parsed: Record<string, any> = {
    vitalSigns: {}, // 生命体征
    labResults: {}, // 实验室检查
    imagingResults: {}, // 影像学检查
    otherResults: {}, // 其他检查
    abnormalIndices: [] // 异常指标
  };

  // 关键字映射
  const vitalSignsKeys = ['体温', '温度', 't温度', '心率', '心律', '脉搏', '呼吸', '血压', '血氧', 'spO2', 'sao2', 'weight', 'height', 'bmi', '收缩压', '舒张压', '高压', '低压'];
  const labKeys = ['血常规', '尿常规', '大便', '肝功能', '肾功能', '电解质', '血糖', '血脂', '心肌酶', '凝血', '血气', '糖', '血脂', '肌酐', '尿素', '尿酸', 'alt', 'ast', 'bil', 'alb', 'glob'];
  const imagingKeys = ['ct', 'mri', 'x光', 'x ray', 'x-ray', '超声', '彩超', 'b超', '心电图', 'ecg', 'ekg', '内窥镜', '胃镜', '肠镜', '支气管镜'];

  // 归类检查结果
  for (const [key, value] of Object.entries(results)) {
    const lowerKey = key.toLowerCase();
    let categorized = false;

    // 检查生命体征
    for (const vk of vitalSignsKeys) {
      if (lowerKey.includes(vk) || vk.includes(lowerKey)) {
        parsed.vitalSigns[key] = value;
        categorized = true;
        break;
      }
    }
    if (categorized) continue;

    // 检查实验室检查
    for (const lk of labKeys) {
      if (lowerKey.includes(lk) || lk.includes(lowerKey)) {
        parsed.labResults[key] = value;
        categorized = true;
        break;
      }
    }
    if (categorized) continue;

    // 检查影像学检查
    for (const ik of imagingKeys) {
      if (lowerKey.includes(ik) || ik.includes(lowerKey)) {
        parsed.imagingResults[key] = value;
        categorized = true;
        break;
      }
    }
    if (categorized) continue;

    // 其他检查
    parsed.otherResults[key] = value;
  }

  // 标记异常指标（简单逻辑：数值型数据的异常）
  const allResults = { ...parsed.vitalSigns, ...parsed.labResults, ...parsed.imagingResults, ...parsed.otherResults };
  for (const [key, value] of Object.entries(allResults)) {
    if (typeof value === 'number' || (typeof value === 'string' && /^\d+(\.\d+)?$/.test(value.trim()))) {
      const numValue = parseFloat(value as string);
      // 简单的异常判断规则
      if (isAbnormalValue(key, numValue)) {
        parsed.abnormalIndices.push({
          name: key,
          value: value,
          severity: getAbnormalSeverity(key, numValue),
          possibleCause: getPossibleCause(key, numValue)
        });
      }
    }
  }

  return parsed;
}

/**
 * 判断值是否异常（简单规则）
 */
function isAbnormalValue(key: string, value: number): boolean {
  key = key.toLowerCase();

  // 体温异常 (36.5-37.5)
  if (key.includes('体温') || key.includes('温度') || key === 't') {
    return value < 36.0 || value > 38.0;
  }

  // 心率异常 (60-100)
  if (key.includes('心率') || key.includes('脉搏') || key.match(/^(hr|pulse)$/)) {
    return value < 50 || value > 120;
  }

  // 血压异常 (收缩压 90-140, 舒张压 60-90)
  if (key.includes('收缩压') || key.includes('高压') || key.match(/^(sbp|sys)$/)) {
    return value < 90 || value > 180;
  }
  if (key.includes('舒张压') || key.includes('低压') || key.match(/^(dbp|dia)$/)) {
    return value < 60 || value > 110;
  }

  // 血氧异常 (< 95%)
  if (key.includes('血氧') || key.includes('spO2') || key.includes('sao2') || key.match(/^(spo2|saao2)$/)) {
    return value < 90;
  }

  // 血糖异常 (空腹 3.9-6.1 mmol/L)
  if (key.includes('血糖') || key.match(/^(glu|blood sugar)$/)) {
    return value < 3.0 || value > 10.0;
  }

  // 肌酐异常 (男性 59-104, 女性 52-97)
  if (key.includes('肌酐') || key.match(/^(cr|cre)$/)) {
    return value < 30 || value > 150;
  }

  // 尿素异常 (2.5-7.1 mmol/L)
  if (key.includes('尿素')) {
    return value < 1.5 || value > 12.0;
  }

  // 转氨酶异常 (ALT: 0-40, AST: 0-40)
  if (key.includes('alt') || key.includes('谷丙')) {
    return value > 60;
  }
  if (key.includes('ast') || key.includes('谷草')) {
    return value > 60;
  }

  return false; // 默认不过滤，让具体规则引擎处理
}

/**
 * 获取异常严重程度
 */
function getAbnormalSeverity(key: string, value: number): '轻度' | '中度' | '重度' {
  key = key.toLowerCase();

  // 体温
  if (key.includes('体温') || key.includes('温度')) {
    if (value < 35.0 || value > 40.0) return '重度';
    if (value < 36.0 || value > 38.5) return '中度';
    return '轻度';
  }

  // 心率
  if (key.includes('心率') || key.includes('脉搏')) {
    if (value < 40 || value > 150) return '重度';
    if (value < 50 || value > 120) return '中度';
    return '轻度';
  }

  // 血糖
  if (key.includes('血糖')) {
    if (value < 2.0 || value > 15.0) return '重度';
    if (value < 3.0 || value > 10.0) return '中度';
    return '轻度';
  }

  return '轻度'; // 默认
}

/**
 * 获取可能的原因
 */
function getPossibleCause(key: string, value: number): string {
  key = key.toLowerCase();

  const causes: Record<string, string[]> = {
    '体温': ['感染', '炎症', '脱水', '环境高温', '药物反应'],
    '心率': ['心脏疾病', '贫血', '甲状腺功能亢进', '情绪紧张', '药物影响'],
    '收缩压': ['高血压', '动脉硬化', '肾脏疾病', '原发性醛固酮增多症'],
    '舒张压': ['高血压', '肾脏疾病', '动脉僵硬'],
    '血糖': ['糖尿病', '胰腺炎', '应激状态', '药物影响'],
    '肌酐': ['肾功能不全', '脱水', '肌肉损伤', '药物毒性'],
    '尿素': ['肾功能不全', '脱水', '高蛋白饮食', '消化道出血'],
    'alt': ['肝损伤', '病毒性肝炎', '药物性肝损', '脂肪肝'],
    'ast': ['心肌损伤', '肝损伤', '肌肉损伤']
  };

  for (const [k, v] of Object.entries(causes)) {
    if (key.includes(k) || k.includes(key)) {
      return v[Math.floor(Math.random() * v.length)];
    }
  }

  return '需进一步检查确认';
}

/**
 * 推断症状演化路径
 */
export function inferSymptomEvolution(
  baseSymptoms: string[],
  timeRange: number,
  baseConditions?: string[]
): string[] {
  const progression: string[] = [...baseSymptoms];

  // 症状演化模式库
  const evolutionPatterns: Record<string, string[]> = {
    '感冒': ['流涕加重', '咳嗽加剧', '咽痛', '发热持续'],
    '支气管炎': ['咳嗽加剧', '咳痰增多', '呼吸困难', '发热不退'],
    '肺炎': ['高热持续', '咳嗽加剧', '呼吸急促', '胸痛', '乏力加重'],
    '胃炎': ['腹痛加剧', '恶心呕吐', '食欲减退', '反酸嗳气'],
    '高血压': ['头痛加剧', '头晕加重', '心悸', '胸闷'],
    '糖尿病': ['口渴加重', '尿频增多', '乏力明显', '视力模糊'],
    '心脏病': ['心悸加重', '气促加剧', '胸痛发作', '下肢水肿'],
    '肾炎': ['水肿加重', '尿量减少', '乏力明显', '血压升高']
  };

  // 模拟症状随时间演化
  for (let day = 1; day <= timeRange; day++) {
    // 随机添加新症状或加剧现有症状
    if (Math.random() > 0.6) {
      // 根据基础疾病推断可能的症状演化
      if (baseConditions && baseConditions.length > 0) {
        for (const condition of baseConditions) {
          const pattern = evolutionPatterns[condition];
          if (pattern && Math.random() > 0.7) {
            const newSymptom = pattern[Math.floor(Math.random() * pattern.length)];
            if (!progression.includes(newSymptom)) {
              progression.push(`第${day}天: ${newSymptom}`);
            }
          }
        }
      } else {
        // 通用症状演化
        const genericPatterns = [
          '症状逐渐显现',
          '症状有所缓解',
          '症状保持稳定',
          '出现新不适',
          '一般状况良好',
          '一般状况较差'
        ];
        progression.push(`第${day}天: ${genericPatterns[Math.floor(Math.random() * genericPatterns.length)]}`);
      }
    }
  }

  return progression;
}

/**
 * 生成诊断分析文本
 */
function generateDiagnosisAnalysis(
  input: MedicalRecordInput,
  parsedResults: Record<string, any>
): string {
  const analysis: string[] = [];

  // 基于检查结果生成诊断分析
  if (parsedResults.abnormalIndices.length > 0) {
    analysis.push('### 异常指标分析');
    parsedResults.abnormalIndices.slice(0, 5).forEach((item: any) => {
      analysis.push(`- **${item.name}**: ${item.value} (${item.severity}异常) - 可能原因: ${item.possibleCause}`);
    });
  }

  // 基于症状生成初步诊断
  if (input.chiefComplaint || input.historyOfPresentIllness) {
    analysis.push('\n### 初步诊断');
    analysis.push('依据患者的主诉、现病史及检查结果，初步考虑以下诊断：');

    const possibleDiagnoses = [
      '待查：请结合进一步检查明确',
      '待排除：建议完善相关检查',
      '可能性较大：需进一步确诊'
    ];

    if (input.historyOfPresentIllness) {
      analysis.push(`1. **现病史相关**: ${input.historyOfPresentIllness.substring(0, 50)}...`);
    }
    if (input.chiefComplaint) {
      analysis.push(`2. **主诉相关**: ${input.chiefComplaint}`);
    }

    analysis.push(`3. ${possibleDiagnoses[Math.floor(Math.random() * possibleDiagnoses.length)]}`);
  }

  // 检查结果摘要
  if (Object.keys(parsedResults.vitalSigns).length > 0) {
    analysis.push('\n### 生命体征');
    for (const [key, value] of Object.entries(parsedResults.vitalSigns)) {
      analysis.push(`- ${key}: ${value}`);
    }
  }

  return analysis.join('\n\n');
}

/**
 * 生成病程演化文本
 */
function generateDiseaseProgression(
  input: MedicalRecordInput,
  timeRange: number = 7
): string {
  const progression: string[] = [];

  // 基于主诉推断可能的病程
  const chiefComplaint = input.chiefComplaint || '';
  const history = input.historyOfPresentIllness || '';

  // 病程演化模式
  const progressionPatterns: Record<string, string[]> = {
    '发热': [
      '患者发热呈持续性，体温波动在38-39之间',
      '给予物理降温及对症处理，体温略有下降',
      '患者自觉乏力加重，食欲减退',
      '复查血常规提示感染指标升高',
      '调整治疗方案，加强抗感染治疗'
    ],
    '咳嗽': [
      '咳嗽呈阵发性，夜间加重',
      '给予止咳化痰处理，症状略有缓解',
      '患者诉咽部不适，干咳为主',
      '建议行胸部影像学检查明确病因',
      '维持当前治疗，观察病情变化'
    ],
    '胸痛': [
      '胸痛呈压榨性，伴有胸闷',
      '给予硝酸甘油含服，症状部分缓解',
      '心电图示ST段轻度改变',
      '建议心内科会诊，进一步排查',
      '卧床休息，持续心电监护'
    ],
    '腹痛': [
      '腹痛呈持续性，伴有恶心',
      '给予解痉止痛处理，疼痛稍缓解',
      '查体示上腹压痛，无反跳痛',
      '建议胃镜检查明确诊断',
      '暂禁食，行对症支持治疗'
    ],
    '头痛': [
      '头痛呈搏动性，伴有头晕',
      '给予止痛药物后症状稍缓解',
      '患者失眠多梦，情绪紧张',
      '建议完善头颅影像学检查',
      '保持充足休息，避免过度劳累'
    ]
  };

  // 根据主诉选择对应的病程模式
  let pattern: string[] = [];
  for (const [key, value] of Object.entries(progressionPatterns)) {
    if (chiefComplaint.includes(key) || history.includes(key)) {
      pattern = value;
      break;
    }
  }

  if (pattern.length > 0) {
    // 选取部分模式作为病程演化
    const selected = pattern.slice(0, Math.min(timeRange, pattern.length));
    progression.push('#### 病程演化记录');
    selected.forEach((step, index) => {
      progression.push(`- 第${index + 1}天: ${step}`);
    });
  } else {
    // 默认病程记录
    progression.push('#### 病程演化记录');
    for (let day = 1; day <= timeRange; day++) {
      progression.push(`- 第${day}天: 患者病情平稳，继续观察。根据病情变化调整治疗方案。`);
    }
  }

  return progression.join('\n');
}

/**
 * 生成医嘱建议
 */
function generateAdvice(input: MedicalRecordInput, parsedResults: Record<string, any>): string {
  const advice: string[] = [];

  advice.push('### 医学建议');

  // 检查结果相关的建议
  if (parsedResults.abnormalIndices.length > 0) {
    advice.push('\n**异常指标处理建议**:');
    parsedResults.abnormalIndices.slice(0, 3).forEach((item: any) => {
      advice.push(`- ${item.name}异常: ${item.suggestedFix || '密切观察，必要时复查'}`);
    });
  }

  // 基础建议
  advice.push('\n**一般建议**:');
  advice.push('- 保持充足休息，避免过度劳累');
  advice.push('- 饮食清淡，忌辛辣刺激食物');
  advice.push('- 适量饮水，保持大小便通畅');
  advice.push('- 如有不适及时就诊');

  // 药物建议（模拟）
  advice.push('\n**药物治疗** (请以实际处方为准):');
  advice.push('- 对症治疗药物');
  advice.push('- 支持治疗药物');

  // 随访建议
  advice.push('\n**随访建议**:');
  advice.push('- 3天后复诊或根据病情需要');
  advice.push('- 保持电话联络，告知病情变化');

  return advice.join('\n');
}

/**
 * 生成病历记录主函数
 */
export async function generateMedicalRecord(
  input: MedicalRecordInput,
  options?: { timeRange?: number; template?: string }
): Promise<MedicalRecordOutput> {
  const timeRange = options?.timeRange ?? 7;
  const template = options?.template || DEFAULT_TEMPLATE;

  // 1. 解析检查结果
  const parsedResults = parseCheckResults(input.checkResults);

  // 2. 推断症状演化
  const baseSymptoms = [];
  if (input.chiefComplaint) baseSymptoms.push(input.chiefComplaint);
  if (input.historyOfPresentIllness) baseSymptoms.push(input.historyOfPresentIllness);
  const symptomEvolution = inferSymptomEvolution(
    baseSymptoms,
    timeRange,
    input.chiefComplaint ? [input.chiefComplaint] : undefined
  );

  // 3. 生成各个部分
  const patientName = input.patientName || '未知';
  const age = input.age ? `${input.age}岁` : '年龄未详';
  const gender = input.gender || '未知';

  // 检查结果摘要
  let checkResultsSummary = '无特殊异常';
  if (Object.keys(parsedResults.vitalSigns).length > 0) {
    checkResultsSummary = '生命体征监测：' + Object.entries(parsedResults.vitalSigns)
      .slice(0, 5)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
  }
  if (Object.keys(parsedResults.labResults).length > 0) {
    checkResultsSummary += '\n实验室检查：部分指标异常（见下方分析）';
  }
  if (Object.keys(parsedResults.imagingResults).length > 0) {
    checkResultsSummary += '\n影像学检查：依赖影像报告结果';
  }

  // 诊断与分析
  const diagnosisAnalysis = generateDiagnosisAnalysis(input, parsedResults);

  // 病程演化
  const diseaseProgression = generateDiseaseProgression(input, timeRange);

  // 医嘱建议
  const advice = generateAdvice(input, parsedResults);

  // 格式化模板
  const rendered = template
    .replace(/{{patientId}}/g, input.patientId || '未知')
    .replace(/{{patientName}}/g, patientName)
    .replace(/{{age}}/g, age)
    .replace(/{{gender}}/g, gender)
    .replace(/{{chiefComplaint}}/g, input.chiefComplaint || '无特殊主诉')
    .replace(/{{historyOfPresentIllness}}/g, input.historyOfPresentIllness || '无特殊现病史')
    .replace(/{{checkResultsSummary}}/g, checkResultsSummary)
    .replace(/{{diagnosisAnalysis}}/g, diagnosisAnalysis)
    .replace(/{{diseaseProgression}}/g, diseaseProgression)
    .replace(/{{advice}}/g, advice)
    .replace(/{{timestamp}}/g, new Date().toISOString())
    .replace(/{{recordType}}/g, '病程记录');

  // 生成记录ID
  const recordId = `REC-${input.patientId}-${Date.now()}`;

  return {
    recordId,
    patientId: input.patientId,
    recordType: '病程记录',
    content: rendered,
    timestamp: new Date().toISOString(),
    metadata: {
      version: '0.1.0',
      confidence: 0.85 + Math.random() * 0.1 // 模拟置信度
    }
  };
}

/**
 * 批量生成病历记录
 */
export async function batchGenerateMedicalRecords(
  inputs: MedicalRecordInput[],
  options?: { timeRange?: number; template?: string }
): Promise<MedicalRecordOutput[]> {
  const results: MedicalRecordOutput[] = [];
  for (const input of inputs) {
    const result = await generateMedicalRecord(input, options);
    results.push(result);
  }
  return results;
}

/**
 * 保存生成的病历记录到文件
 */
export function saveRecordToFile(record: MedicalRecordOutput, outputPath: string): string {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // 保存为 JSON 格式
  const jsonPath = outputPath.replace(/\.(txt|md)$/, '.json');
  fs.writeFileSync(jsonPath, JSON.stringify(record, null, 2));

  // 保存为 Markdown 格式
  const mdPath = outputPath.replace(/\.(txt|json)$/, '.md');
  fs.writeFileSync(mdPath, record.content);

  // 保存为纯文本
  const txtPath = outputPath;
  fs.writeFileSync(txtPath, record.content);

  return mdPath;
}

/**
 * 加载知识库
 */
export function loadKnowledgeBase(knowledgeDir?: string): KnowledgeBase {
  const dir = knowledgeDir || path.join(__dirname, '..', 'knowledge');
  return new KnowledgeBase(dir);
}
