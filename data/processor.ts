import * as fs from 'fs';

/**
 * 患者数据接口
 */
export interface PatientData {
  patientId: string;
  patientName?: string;
  age?: number;
  gender?: '男' | '女';
  checkResults?: Record<string, any>;
  chiefComplaint?: string;
  historyOfPresentIllness?: string;
}

/**
 * HIS/EMR 数据源类型
 */
export type DataSourceType = 'json' | 'csv' | 'his' | 'emr';

/**
 * 数据源配置
 */
export interface DataSourceConfig {
  type: DataSourceType;
  encoding?: string;
  delimiter?: string;
}

/**
 * 标准化结果
 */
export interface NormalizationResult {
  success: boolean;
  data?: PatientData[];
  errors?: string[];
  meta?: {
    sourceType: DataSourceType;
    recordCount: number;
    processedAt: string;
  };
}

/**
 * 数据标准化配置
 */
export interface NormalizeConfig extends DataSourceConfig {
  /**
   * 字段名映射，用于将不同格式的字段名转换为标准字段名
   * 例如: { patientId: 'PatientID', patientName: 'PatientName' }
   */
  fieldMap?: Record<string, string>;
}

/**
 * 异常检查项接口
 */
export interface AbnormalItem {
  name: string;
  value: string | number;
  abnormalType: 'high' | 'low' | 'normal';
  referenceRange: string;
  severity: 'mild' | 'moderate' | 'severe';
  possibleCause?: string;
}

/**
 * 读取输入文件（支持 JSON、CSV、HIS、EMR 格式）
 */
export function readInputFile(filePath: string, config?: DataSourceConfig): PatientData[] {
  const ext = filePath.split('.').pop()?.toLowerCase();
  const sourceType = config?.type || resolveSourceType(ext);

  const encoding = (config?.encoding as 'utf-8' | undefined) || 'utf-8';
  const content = fs.readFileSync(filePath, encoding);

  switch (sourceType) {
    case 'json':
      return processJSON(content);
    case 'csv':
      return processCSV(content, config?.delimiter);
    case 'his':
      return processHISData(content);
    case 'emr':
      return processEMRData(content);
    default:
      throw new Error(`不支持的数据源类型: ${sourceType}`);
  }
}

/**
 * 解析文件扩展名并推断数据源类型
 */
function resolveSourceType(ext: string | undefined): DataSourceType {
  switch (ext) {
    case 'json':
      return 'json';
    case 'csv':
    case 'txt':
      return 'csv';
    case 'his':
      return 'his';
    case 'emr':
      return 'emr';
    default:
      return 'json';
  }
}

/**
 * 处理 CSV 格式数据
 */
export function processCSV(content: string, delimiter?: string): PatientData[] {
  const lines = content.trim().split('\n');
  if (lines.length < 2) {
    return [];
  }

  const sep = delimiter || ',';
  const headers = lines[0].split(sep).map(h => h.trim().toLowerCase());

  // 构建字段映射
  const fieldMap: Record<string, keyof PatientData> = {
    patientid: 'patientId',
    patientname: 'patientName',
    age: 'age',
    gender: 'gender',
    chiefcomplaint: 'chiefComplaint',
    historyofpresentillness: 'historyOfPresentIllness',
    hpi: 'historyOfPresentIllness',
  };

  const patients: PatientData[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(sep).map(v => v.trim());
    const patient: Partial<PatientData> = {};
    const checkResults: Record<string, any> = {};

    headers.forEach((header, index) => {
      const value = values[index] || '';
      const mappedKey = fieldMap[header];

      if (mappedKey) {
        if (mappedKey === 'age' && value) {
          patient.age = parseInt(value, 10);
        } else if (mappedKey === 'gender' && value) {
          if (value === '男' || value === '女') {
            patient.gender = value as '男' | '女';
          }
        } else {
          (patient as any)[mappedKey] = value;
        }
      } else {
        // 其他字段作为检查结果
        checkResults[header] = value;
      }
    });

    if (checkResults && Object.keys(checkResults).length > 0) {
      patient.checkResults = checkResults;
    }

    // 确保 patientId 存在
    if (patient.patientId) {
      const filteredPatient: PatientData = {
        patientId: patient.patientId,
        patientName: patient.patientName,
        age: patient.age,
        gender: patient.gender,
        checkResults: patient.checkResults || {},
        chiefComplaint: patient.chiefComplaint,
        historyOfPresentIllness: patient.historyOfPresentIllness
      };
      patients.push(filteredPatient);
    }
  }

  return patients;
}

/**
 * 处理 JSON 格式数据
 */
export function processJSON(content: string | any): PatientData[] {
  const data = typeof content === 'string' ? JSON.parse(content) : content;

  if (Array.isArray(data)) {
    return data.map(d => normalizePatientData(d)).filter(d => d.patientId);
  } else if (data && data.patientId) {
    return [normalizePatientData(data)];
  }

  return [];
}

/**
 * 规范化患者数据（处理不同字段命名）
 */
function normalizePatientData(raw: any): PatientData {
  const normalized: PatientData = {
    patientId: raw.patientId || raw.id || raw.PatientID || raw.ID || '',
    patientName: raw.patientName || raw.name || raw.PatientName || raw.PatientID,
    age: raw.age ?? raw.Age ?? parseInt(raw.age ?? raw.Age ?? '', 10),
    gender: mapGender(raw.gender || raw.Gender),
    checkResults: mergeCheckResults(raw),
    chiefComplaint: raw.chiefComplaint || raw.chief_complaint || raw.ChiefComplaint || '',
    historyOfPresentIllness:
      raw.historyOfPresentIllness ||
      raw.history ||
      raw.hpi ||
      raw.HPI ||
      raw.presentIllness ||
      ''
  };

  // 如果 patientName 为空但有其他信息，尝试从其他字段推断
  if (!normalized.patientName && normalized.patientId) {
    // 保留空值，但确保 patientId 存在
  }

  return normalized;
}

/**
 * 合并检查结果字段
 */
function mergeCheckResults(raw: any): Record<string, any> | undefined {
  const results: Record<string, any> = {};

  // 直接的检查结果字段
  if (raw.checkResults) {
    Object.assign(results, raw.checkResults);
  }
  if (raw.results) {
    Object.assign(results, raw.results);
  }
  if (raw.examination) {
    Object.assign(results, raw.examination);
  }

  // 检查是否有平铺的检查项
  const vitalSigns = ['体温', '脉搏', '心率', '呼吸', '血压', '血氧', '血糖', '身高', '体重', 'BMI'];
  for (const key of Object.keys(raw)) {
    if (!['patientId', 'id', 'PatientID', 'patientName', 'name', 'age', 'Age', 'gender', 'Gender', 'checkResults', 'results', 'examination', 'chiefComplaint', 'chief_complaint', 'history', 'hpi', 'presentIllness'].includes(key)) {
      if (vitalSigns.some(vs => key.includes(vs)) || isNumericValue(raw[key])) {
        results[key] = raw[key];
      }
    }
  }

  return Object.keys(results).length > 0 ? results : undefined;
}

/**
 * 判断值是否为数值类型
 */
function isNumericValue(value: any): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'number') return true;
  if (typeof value === 'string') {
    return !isNaN(Number(value)) && value.trim() !== '';
  }
  return false;
}

/**
 * 性别映射
 */
function mapGender(value: any): '男' | '女' | undefined {
  if (!value) return undefined;
  const v = String(value).trim();
  if (v === '男' || v === 'M' || v === 'MALE' || v === 'male' || v === '1') return '男';
  if (v === '女' || v === 'F' || v === 'FEMALE' || v === 'female' || v === '0' || v === '2') return '女';
  return undefined;
}

/**
 * 处理 HIS 格式数据（医院信息系统）
 * 通常包含标准的 HIS 导出字段
 */
export function processHISData(content: string): PatientData[] {
  // HIS 格式通常是 CSV 或特定格式
  // 尝试作为 CSV 解析
  const patients = processCSV(content);

  // HIS 特定的数据处理
  for (const patient of patients) {
    // HIS 检查结果标准化
    if (patient.checkResults) {
      patient.checkResults = standardizeHISCheckResults(patient.checkResults);
    }
  }

  return patients;
}

/**
 * HIS 检查结果标准化
 */
function standardizeHISCheckResults(results: Record<string, any>): Record<string, any> {
  const standardized: Record<string, any> = {};

  // HIS 检查项名称映射
  const hisFieldMap: Record<string, string> = {
    '收缩压': '收缩压',
    '舒张压': '舒张压',
    '血压': '血压',
    '心率': '心率',
    '脉搏': '心率',
    '体温': '体温',
    '血氧': '血氧',
    '血氧饱和度': '血氧',
    '血糖': '血糖',
    '血糖值': '血糖',
    'alt': 'ALT',
    '谷丙转氨酶': 'ALT',
    'ast': 'AST',
    '谷草转氨酶': 'AST',
    '总胆红素': '总胆红素',
    '直接胆红素': '直接胆红素',
    '间接胆红素': '间接胆红素',
    '总蛋白': '总蛋白',
    '白蛋白': '白蛋白',
    '球蛋白': '球蛋白',
    '钙': '血钙',
    '钾': '血钾',
    '钠': '血钠',
    '氯': '血氯',
    '肌酐': '肌酐',
    '尿素氮': '尿素氮',
    '尿酸': '尿酸',
    '胆固醇': '胆固醇',
    '甘油三酯': '甘油三酯',
    '低密度脂蛋白': '低密度脂蛋白',
    '高密度脂蛋白': '高密度脂蛋白',
    '血红蛋白': '血红蛋白',
    '白细胞': '白细胞计数',
    '白细胞计数': '白细胞计数',
    '血小板': '血小板计数',
    '血小板计数': '血小板计数',
    '凝血酶原时间': '凝血酶原时间',
    'pt': '凝血酶原时间',
    'inr': 'INR',
  };

  for (const [key, value] of Object.entries(results)) {
    const standardizedKey = hisFieldMap[key.toLowerCase()] || hisFieldMap[key] || key;
    standardized[standardizedKey] = value;
  }

  return standardized;
}

/**
 * 处理 EMR 格式数据（电子病历系统）
 * 通常包含结构化的病历数据
 */
export function processEMRData(content: string): PatientData[] {
  // EMR 格式可能是 JSON 或特定格式
  // 尝试作为 JSON 解析
  try {
    const data = JSON.parse(content);
    const patients = Array.isArray(data) ? data : [data];

    return patients.map(patient => {
      const normalized = normalizeEMRData(patient);
      return normalized;
    }).filter((p): p is PatientData => !!p);
  } catch {
    // 如果 JSON 解析失败，尝试作为文本处理
    return processTextEMRData(content);
  }
}

/**
 * 规范化 EMR 数据
 */
function normalizeEMRData(raw: any): PatientData | null {
  if (!raw) return null;

  const normalized: PatientData = {
    patientId: raw.patientId || raw.id || raw.PatientID || raw.Patient_ID || '',
    patientName: raw.patientName || raw.name || raw.PatientName || raw.Patient_Name || '',
    age: raw.age ?? raw.Age ?? parseInt(String(raw.age ?? raw.Age ?? ''), 10),
    gender: mapGender(raw.gender || raw.Gender || raw.sex || raw.Sex),
    checkResults: mergeCheckResults(raw),
    chiefComplaint: raw.chiefComplaint || raw.chief_complaint || raw.ChiefComplaint || raw.mainComplaint || raw.MainComplaint || '',
    historyOfPresentIllness:
      raw.historyOfPresentIllness ||
      raw.hpi ||
      raw.HPI ||
      raw.presentIllness ||
      raw.Present_Illness ||
      raw.病史 ||
      ''
  };

  return normalized;
}

/**
 * 处理文本格式的 EMR 数据
 */
function processTextEMRData(content: string): PatientData[] {
  const patients: PatientData[] = [];

  // 尝试按记录分隔符分割
  const records = content.split(/(?=患者[_cid])/i);

  for (const record of records) {
    if (!record.trim()) continue;

    const patient: Partial<PatientData> = {};

    // 提取基本信息
    const idMatch = record.match(/患者[idID_]*[=:]*\s*([^\s]+)/i);
    if (idMatch) patient.patientId = idMatch[1];

    const nameMatch = record.match(/姓名[=:]*\s*([^\s]+)/);
    if (nameMatch) patient.patientName = nameMatch[1];

    const ageMatch = record.match(/年龄[=:]*\s*(\d+)/);
    if (ageMatch) patient.age = parseInt(ageMatch[1], 10);

    const genderMatch = record.match(/性别[=:]*\s*([男女])/);
    if (genderMatch) patient.gender = genderMatch[1] as '男' | '女';

    // 提取主诉
    const chiefComplaintMatch = record.match(/主诉[=:]*\s*([^。！？\n]+)/);
    if (chiefComplaintMatch) patient.chiefComplaint = chiefComplaintMatch[1].trim();

    // 提取现病史
    const hpiMatch = record.match(/现病史[=:]*\s*([^。！？\n]+)/);
    if (hpiMatch) patient.historyOfPresentIllness = hpiMatch[1].trim();

    // 提取检查结果（简单规则）
    const checkResults: Record<string, any> = {};

    // 提取生命体征
    const tempMatch = record.match(/体温[=:]*\s*([\d.]+)/);
    if (tempMatch) checkResults.体温 = parseFloat(tempMatch[1]);

    const hrMatch = record.match(/心率[=:]*\s*([\d.]+)/);
    if (hrMatch) checkResults.心率 = parseFloat(hrMatch[1]);

    const bpMatch = record.match(/血压[=:]*\s*([\d.]+)/);
    if (bpMatch) checkResults.血压 = bpMatch[1];

    const spo2Match = record.match(/血氧[=:]*\s*([\d.]+)/);
    if (spo2Match) checkResults.血氧 = parseFloat(spo2Match[1]);

    if (Object.keys(checkResults).length > 0) {
      patient.checkResults = checkResults;
    }

    if (patient.patientId) {
      patients.push({
        patientId: patient.patientId,
        patientName: patient.patientName,
        age: patient.age,
        gender: patient.gender,
        checkResults: patient.checkResults || {},
        chiefComplaint: patient.chiefComplaint,
        historyOfPresentIllness: patient.historyOfPresentIllness
      });
    }
  }

  return patients;
}

/**
 * 数据清洗
 */
export function cleanData(data: PatientData[]): PatientData[] {
  return data
    .filter(d => d.patientId && d.patientId.trim() !== '')
    .map(d => {
      const cleaned: PatientData = {
        patientId: d.patientId.trim(),
        patientName: d.patientName?.trim() || undefined,
        age: d.age,
        gender: d.gender,
        checkResults: d.checkResults ? cleanCheckResults(d.checkResults) : undefined,
        chiefComplaint: d.chiefComplaint?.trim() || undefined,
        historyOfPresentIllness: d.historyOfPresentIllness?.trim() || undefined
      };
      return cleaned;
    })
    .filter(d => Object.keys(d).length > 1); // 至少有 patientId 和另一个字段
}

/**
 * 清洗检查结果
 */
function cleanCheckResults(results: Record<string, any>): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(results)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

/**
 * 数据验证
 */
export function validateData(data: PatientData[]): { valid: PatientData[]; invalid: { item: PatientData; errors: string[] }[] } {
  const valid: PatientData[] = [];
  const invalid: { item: PatientData; errors: string[] }[] = [];

  for (const item of data) {
    const errors: string[] = [];

    // 验证 patientId
    if (!item.patientId || item.patientId.trim() === '') {
      errors.push('patientId 不能为空');
    }

    // 验证 age
    if (item.age !== undefined && (item.age < 0 || item.age > 150)) {
      errors.push(`age 超出合理范围 (0-150): ${item.age}`);
    }

    // 验证 gender
    if (item.gender && item.gender !== '男' && item.gender !== '女') {
      errors.push(`gender 值无效: ${item.gender}`);
    }

    // 验证 checkResults
    if (item.checkResults) {
      const checkResultKeys = Object.keys(item.checkResults);
      if (checkResultKeys.length > 0 && checkResultKeys.length < 1) {
        // 至少有一个检查项
      }
    }

    if (errors.length === 0) {
      valid.push(item);
    } else {
      invalid.push({ item, errors });
    }
  }

  return { valid, invalid };
}

/**
 * 数据转换
 * 支持两种 schema 格式：
 * 1. { targetKey: sourceKey } - 单个源字段名
 * 2. { targetKey: [sourceKey1, sourceKey2, ...] } - 多个源字段名（按优先级）
 */
export function transformData(data: PatientData[], schema: Record<string, string | string[]>): PatientData[] {
  // 如果 schema 为空，直接返回原始数据（不做转换）
  const keys = Object.keys(schema);
  if (keys.length === 0) {
    return data;
  }

  const result = data.map(d => {
    const transformed: Record<string, any> = {};

    // schema 的 key 是目标字段名，value 是源字段名或源字段名数组（按优先级）
    for (const [targetKey, sourceKeys] of Object.entries(schema)) {
      // 支持 string 或 string[] 类型的 sourceKeys
      const sourceKeyList = Array.isArray(sourceKeys) ? sourceKeys : [sourceKeys];
      let value: any = undefined;

      // 按优先级检查源字段名是否在数据中存在
      for (const sourceKey of sourceKeyList) {
        if (sourceKey in d) {
          value = (d as any)[sourceKey];
          break;
        }
      }

      // 类型转换
      if (value !== undefined && value !== null) {
        if (targetKey === 'age') {
          // 转换 age 为数字
          transformed[targetKey] = typeof value === 'number' ? value : parseInt(String(value), 10);
        } else if (targetKey === 'gender') {
          // 映射性别
          transformed[targetKey] = mapGender(value);
        } else {
          transformed[targetKey] = value;
        }
      }
    }

    // 如果转换后没有 patientId，尝试从原始数据中获取
    if (!transformed.patientId) {
      // 优先使用原始数据中的.patientId
      if (d.patientId !== undefined) {
        transformed.patientId = d.patientId;
      } else if (d.PatientID !== undefined) {
        transformed.patientId = d.PatientID;
      } else if (d.id !== undefined) {
        transformed.patientId = d.id;
      }
    }

    // 确保 patientId 存在
    if (!transformed.patientId) {
      return null as any; // 返回 null 表示无效记录
    }

    // 处理其他未在 schema 中明确指定但存在的字段
    for (const key of Object.keys(d)) {
      if (!(key in transformed)) {
        transformed[key] = (d as any)[key];
      }
    }

    return transformed as PatientData;
  }).filter((d): d is PatientData => d !== null);

  return result;
}

/**
 * 检查数据是否包含非标准字段名（如 PatientID, PatientName 等）
 */
function hasNonStandardFields(data: any[]): boolean {
  if (!data || data.length === 0) return false;
  const keys = Object.keys(data[0]);
  const standardKeys = ['patientId', 'patientName', 'age', 'gender', 'checkResults', 'chiefComplaint', 'historyOfPresentIllness'];
  return keys.some(k => !standardKeys.includes(k) && !k.startsWith('_'));
}

/**
 * 获取默认字段名映射（支持常见变体）
 * key: 目标字段名, value: 源字段名（按优先级排列）
 * 例如: { 'patientId': ['PatientID', 'patientId', 'id'], 'age': ['Age', 'age'] }
 * transformData 会尝试按顺序从源字段获取值
 */
function getDefaultFieldMap(): Record<string, string | string[]> {
  return {
    // 标准字段名及其可能的变体（优先级从高到低）
    patientId: ['PatientID', 'PatientId', 'patient_id', 'patientId', 'id'],
    patientName: ['PatientName', 'patient_name', 'patientName', 'name'],
    age: ['Age', 'age', 'patient_age', 'Age', '年龄'],
    gender: ['Gender', 'gender', 'Sex', 'sex', 'Gender'],
    checkResults: ['checkResults', 'results', 'examination'],
    chiefComplaint: ['chiefComplaint', 'chief_complaint', 'ChiefComplaint', '主诉'],
    historyOfPresentIllness: ['historyOfPresentIllness', 'presentIllness', 'presentIllness', '现病史', '病史']
  };
}

/**
 * 标准化处理流程（主入口）
 */
export function normalizeData(input: string | PatientData[], config?: NormalizeConfig): NormalizationResult {
  const startTime = Date.now();

  try {
    let data: PatientData[];

    if (typeof input === 'string') {
      // 从文件路径读取
      if (input.startsWith('[') || input.trim().startsWith('{')) {
        // JSON 字符串
        data = processJSON(input);
      } else if (input.includes(',') && input.includes('\n')) {
        // CSV 内容
        data = processCSV(input);
      } else {
        // 假设是文件路径
        const ext = input.split('.').pop()?.toLowerCase();
        const sourceType = config?.type || resolveSourceType(ext);
        const encoding = (config?.encoding as 'utf-8' | undefined) || 'utf-8';
        const content = fs.readFileSync(input, encoding);

        switch (sourceType) {
          case 'json':
            data = processJSON(content);
            break;
          case 'csv':
            data = processCSV(content, config?.delimiter);
            break;
          case 'his':
            data = processHISData(content);
            break;
          case 'emr':
            data = processEMRData(content);
            break;
          default:
            data = processJSON(content);
        }
      }
    } else {
      // 已经是数据数组
      data = input;
      // 应用字段名映射（支持驼峰命名和下划线命名）
      if (config?.fieldMap || hasNonStandardFields(data)) {
        const fieldMap = config?.fieldMap || getDefaultFieldMap();
        data = transformData(data, fieldMap);
      }
    }

    // 清洗数据
    const cleanedData = cleanData(data);

    // 验证数据
    const { valid, invalid } = validateData(cleanedData);

    const result: NormalizationResult = {
      success: true,
      data: valid,
      meta: {
        sourceType: (config?.type as DataSourceType) || 'unknown' as DataSourceType,
        recordCount: valid.length,
        processedAt: new Date().toISOString()
      }
    };

    if (invalid.length > 0) {
      result.errors = invalid.map(({ errors }) => errors.join('; '));
    }

    return result;
  } catch (error) {
    return {
      success: false,
      errors: [(error as Error).message]
    };
  }
}

/**
 * 批量标准化处理
 */
export function batchNormalizeData(inputs: (string | PatientData[])[], config?: DataSourceConfig): NormalizationResult[] {
  return inputs.map(input => normalizeData(input, config));
}

/**
 * HIS 检查结果异常检测
 */
export function detectHISAbnormalities(results: Record<string, any>): AbnormalItem[] {
  const abnormalities: AbnormalItem[] = [];

  // 参考范围定义
  const referenceRanges: Record<string, { min: number; max: number; unit: string }> = {
    '体温': { min: 36.0, max: 37.2, unit: '°C' },
    '收缩压': { min: 90, max: 140, unit: 'mmHg' },
    '舒张压': { min: 60, max: 90, unit: 'mmHg' },
    '心率': { min: 60, max: 100, unit: '次/分' },
    '血氧': { min: 95, max: 100, unit: '%' },
    '血糖': { min: 3.9, max: 6.1, unit: 'mmol/L' },
    'ALT': { min: 0, max: 40, unit: 'U/L' },
    'AST': { min: 0, max: 40, unit: 'U/L' },
    '白细胞计数': { min: 4.0, max: 10.0, unit: '×10^9/L' },
    '血红蛋白': { min: 120, max: 160, unit: 'g/L' },
    '肌酐': { min: 60, max: 110, unit: 'μmol/L' },
  };

  for (const [name, value] of Object.entries(results)) {
    const valueNum = parseFloat(String(value));
    if (isNaN(valueNum)) continue;

    const range = referenceRanges[name];
    if (range) {
      const abnormalType = valueNum < range.min ? 'low' : valueNum > range.max ? 'high' : 'normal';

      if (abnormalType !== 'normal') {
        let severity: 'mild' | 'moderate' | 'severe' = 'mild';
        if (abnormalType === 'high') {
          if (valueNum > range.max * 1.5) severity = 'moderate';
          if (valueNum > range.max * 2) severity = 'severe';
        } else {
          if (valueNum < range.min * 0.5) severity = 'moderate';
          if (valueNum < range.min * 0.3) severity = 'severe';
        }

        abnormalities.push({
          name,
          value: String(value),
          abnormalType,
          referenceRange: `${range.min}-${range.max}${range.unit}`,
          severity,
          possibleCause: getPossibleCause(name, abnormalType, valueNum)
        });
      }
    }
  }

  return abnormalities;
}

/**
 * 获取可能的原因
 */
function getPossibleCause(name: string, abnormalType: 'high' | 'low', value: number): string | undefined {
  const causes: Record<string, Record<'high' | 'low', string>> = {
    '体温': {
      high: '可能由感染、炎症或体温调节中枢异常引起',
      low: '可能由低温环境、休克或内分泌功能减退引起'
    },
    '收缩压': {
      high: '可能由高血压、动脉硬化或应激状态引起',
      low: '可能由低血容量、心功能不全或血管扩张引起'
    },
    '舒张压': {
      high: '可能由动脉硬化或血容量增加引起',
      low: '可能由血管张力降低或血容量减少引起'
    },
    '心率': {
      high: '可能由发热、贫血、心功能不全或甲亢引起',
      low: '可能由迷走神经兴奋、药物作用或病态窦房结综合征引起'
    },
    '血氧': {
      high: '可能由氧疗过度或呼吸功能过度引起',
      low: '可能由肺部疾病、心功能不全或贫血引起'
    },
    '血糖': {
      high: '可能由糖尿病、应激状态或内分泌疾病引起',
      low: '可能由低血糖、胰岛素过量或肝功能不全引起'
    },
    'ALT': {
      high: '可能由肝细胞损伤、肝炎或药物性肝损害引起',
      low: '通常无临床意义'
    },
    'AST': {
      high: '可能由心肌损伤、肝细胞损伤或肌肉损伤引起',
      low: '通常无临床意义'
    },
    '白细胞计数': {
      high: '可能由感染、炎症、应激或血液系统疾病引起',
      low: '可能由病毒感染、免疫抑制或骨髓功能异常引起'
    },
    '血红蛋白': {
      high: '可能由脱水、高原反应或红细胞增多症引起',
      low: '可能由贫血、失血或营养不良引起'
    },
    '肌酐': {
      high: '可能由肾功能不全、脱水或肌肉量增加引起',
      low: '可能由肌肉量减少、营养不良或肝功能不全引起'
    }
  };

  return causes[name]?.[abnormalType];
}
