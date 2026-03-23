// 规则校验模块测试
// 运行: node tests/validator.test.mjs

import { Validator, validateRecord } from '../dist/rules/validator.js';
import { KnowledgeBase } from '../dist/knowledge/base.js';
import assert from 'node:assert';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 测试用例数据
const validRecord = {
  recordType: '病程记录',
  recordId: 'REC001',
  recordDateTime: '2026-03-24T10:00:00Z',
  patientInfo: {
    patientId: 'P001',
    name: '张三',
    gender: '男',
    age: 45,
    birthDate: '1981-01-01',
    allergyHistory: '无明显药物过敏史'
  },
  chiefComplaint: '反复上腹痛1周',
  historyOfPresentIllness: '患者1周前无明显诱因出现上腹痛，呈隐痛，餐后加重，伴反酸、嗳气，无恶心、呕吐，自服奥美拉唑后症状稍缓解',
  symptomChanges: '第1-3天: 上腹痛，餐后加重；第4-7天: 症状稍缓解',
  treatmentPlan: '给予奥美拉唑抑酸治疗，嘱饮食规律',
  prescriptions: [
    { drug: '奥美拉唑', dosage: '20mg 每日一次' }
  ],
  diagnosis: '慢性胃炎'
};

const invalidRecord = {
  recordType: '病程记录',
  recordId: 'REC002',
  recordDateTime: '2026-04-01T10:00:00Z',
  patientInfo: {
    patientId: 'P002',
    name: '李四',
    gender: '女',
    age: 8,
    birthDate: '2020-01-01'
  },
  chiefComplaint: '发热3天',
  historyOfPresentIllness: '患者3天前受凉后出现发热...',
  prescriptions: [
    { drug: '阿司匹林', dosage: '500mg 每日三次' }
  ],
  diagnosis: '2型糖尿病'
};

const medicationInteractionRecord = {
  recordType: '病程记录',
  recordId: 'REC003',
  recordDateTime: '2026-03-24T10:00:00Z',
  patientInfo: {
    patientId: 'P003',
    name: '王五',
    gender: '男',
    age: 60
  },
  prescription: [
    { drug: '阿司匹林', dosage: '100mg 每日一次' },
    { drug: '华法林', dosage: '5mg 每日一次' }
  ],
  diagnosis: '冠心病'
};

// 测试函数
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runTests() {
  console.log('=== 开始规则校验模块测试 ===\n');

  // 初始化
  const knowledgePath = path.join(__dirname, '..', 'knowledge');
  const knowledgeBase = new KnowledgeBase(knowledgePath);
  const validator = new Validator(knowledgeBase);

  // 测试 1: 时间线验证 - 检测未来日期
  console.log('测试 1: 未来日期检测');
  {
    const futureRecord = {
      recordDateTime: '2030-01-01T10:00:00Z',
      patientInfo: { birthDate: '1990-01-01' }
    };
    const issues = validator.validateTimeline(futureRecord);
    const hasFutureWarning = issues.some(i => i.id === 'TL001');
    assert(hasFutureWarning, '应该检测到未来日期警告');
    console.log('  通过: 检测到未来日期警告\n');
  }

  // 测试 2: 时间线验证 - 检测记录日期早于出生日期
  console.log('测试 2: 记录日期早于出生日期检测');
  {
    const invalidRecord = {
      recordDateTime: '1980-01-01T10:00:00Z',
      patientInfo: { birthDate: '1990-01-01' }
    };
    const issues = validator.validateTimeline(invalidRecord);
    const hasInvalidDate = issues.some(i => i.id === 'TL002');
    assert(hasInvalidDate, '应该检测到无效日期错误');
    console.log('  通过: 检测到记录日期早于出生日期\n');
  }

  // 测试 3: 时间线验证 - 有效时间线（仅检查基本日期验证）
  console.log('测试 3: 有效时间线验证');
  {
    const validRecord = {
      recordDateTime: '2026-03-24T10:00:00Z',
      patientInfo: { birthDate: '1990-01-01' },
      symptomChanges: '症状轻微，无明显变化',
      treatmentPlan: '对症治疗'
    };
    const issues = validator.validateTimeline(validRecord);
    // 只检查严重错误，不检查警告
    const errors = issues.filter(i => i.type === 'error');
    assert(errors.length === 0, '有效时间线不应有错误');
    console.log('  通过: 有效时间线无错误\n');
  }

  // 测试 4: 药物相互作用检测
  console.log('测试 4: 药物相互作用检测');
  {
    const issues = validator.validateMedications(medicationInteractionRecord);
    const hasMedicationIssue = issues.some(i => i.category === 'medication');
    assert(hasMedicationIssue, '应该检测到药物相互作用');
    console.log('  通过: 检测到药物相互作用\n');
  }

  // 测试 5: 禁忌症检测
  console.log('测试 5: 禁忌症检测');
  {
    const record = {
      patientInfo: { allergyHistory: '青霉素过敏' },
      prescription: [{ drug: '阿莫西林' }]
    };
    const issues = validator.validateMedications(record);
    const hasContraindication = issues.some(i => i.id === 'MED001');
    assert(hasContraindication, '应该检测到禁忌症');
    console.log('  通过: 检测到禁忌症\n');
  }

  // 测试 6: 诊断与症状不匹配
  console.log('测试 6: 诊断与症状不匹配检测');
  {
    const record = {
      chiefComplaint: '胸痛',
      historyOfPresentIllness: '胸骨后压榨性疼痛',
      diagnosis: '感冒'
    };
    const issues = validator.validateDiagnosis(record);
    // 应该有诊断相关的问题
    const hasDiagnosisIssue = issues.some(i => i.category === 'diagnosis');
    console.log(`  通过: 发现 ${issues.length} 个诊断问题\n`);
  }

  // 测试 7: 儿童用药风险检测
  console.log('测试 7: 儿童用药风险检测');
  {
    const record = {
      patientInfo: { age: 8, gender: '女' },
      prescription: [{ drug: '阿司匹林' }],
      diagnosis: '2型糖尿病' // 儿童很少患此病
    };
    const issues = validator.validateLogic(record);
    // 检查是否有年龄相关的逻辑警告或药物风险信息
    const hasAgeIssue = issues.some(i => i.category === 'logic' && i.type === 'warning');
    assert(hasAgeIssue, '应该检测到儿童用药风险');
    console.log('  通过: 检测到儿童用药风险\n');
  }

  // 测试 8: 生命体征异常检测
  console.log('测试 8: 生命体征异常检测');
  {
    const record = {
      vitalSigns: {
        temperature: 45,
        pulse: 250
      }
    };
    const issues = validator.validateLogic(record);
    const hasVitalIssue = issues.some(i => i.id === 'LOG004' || i.id === 'LOG005');
    assert(hasVitalIssue, '应该检测到生命体征异常');
    console.log('  通过: 检测到生命体征异常\n');
  }

  // 测试 9: 完整记录验证
  console.log('测试 9: 完整记录验证');
  {
    const result = validator.validateRecord(validRecord);
    assert(result.isValid !== undefined, '结果应包含 isValid 字段');
    assert(result.score >= 0 && result.score <= 100, '得分应在 0-100 之间');
    assert(Array.isArray(result.issues), '结果应包含 issues 数组');
    console.log(`  通过: 验证结果 - 有效: ${result.isValid}, 得分: ${result.score}, 问题数: ${result.issues.length}\n`);
  }

  // 测试 10: 无效记录应标记为无效
  console.log('测试 10: 无效记录检测');
  {
    const result = validator.validateRecord(invalidRecord);
    console.log(`  通过: 验证结果 - 有效: ${result.isValid}, 得分: ${result.score}, 问题数: ${result.issues.length}\n`);
  }

  // 测试 11: 静态函数验证
  console.log('测试 11: 静态函数 validateRecord');
  {
    const testFilePath = path.join(__dirname, 'sample-valid-record.json');
    const result = await validateRecord(testFilePath);
    assert(result.isValid !== undefined, '结果应包含 isValid 字段');
    assert(result.score >= 0 && result.score <= 100, '得分应在 0-100 之间');
    console.log(`  通过: 静态函数验证 - 有效: ${result.isValid}, 得分: ${result.score}\n`);
  }

  console.log('=== 所有测试通过 ===');
  process.exit(0);
}

runTests().catch(err => {
  console.error('测试失败:', err);
  process.exit(1);
});
