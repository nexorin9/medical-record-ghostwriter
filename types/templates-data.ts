/**
 * 内置模板数据
 * Medical Record GhostWriter
 * 移植自原始 templates.ts
 */

import { MedicalRecord } from './medical-records.js';

/**
 * 内科示例模板 - 呼吸系统疾病（肺炎）
 */
export const INTERNAL_MEDICINE_PNEUMONIA: MedicalRecord = {
  recordType: '入院记录',
  recordId: 'IR-20260324-001',
  recordDateTime: '2026-03-24T09:00:00',
  recordProvider: '张医生',

  patientInfo: {
    patientId: 'IP20260324001',
    name: '李明',
    gender: '男' as const,
    age: 45,
    ageDetail: '45岁',
    birthDate: '1981-03-15',
    marriageStatus: '已婚',
    occupation: '教师',
    address: 'XX市XX区XX街道',
    phoneNumber: '138****1234',
  },

  visitInfo: {
    admissionDate: '2026-03-24',
    admissionPath: '门诊入院',
    admissionDepartment: '呼吸内科',
    admissionDiagnosis: '社区获得性肺炎',
  },

  chiefComplaint: '咳嗽、咳痰伴发热3天',

  historyOfPresentIllness: {
    onsetTrigger: '受凉后',
    onsetTime: '3天前',
    symptomDescription: '咳嗽，咳白色泡沫样痰，伴发热，最高体温39.2℃，伴有少量胸闷。',
    symptomProgression: '自服退热药物后体温可暂时下降，但反复升高，咳嗽症状未见明显缓解。',
    diagnosisAndTreatment: '在外院就诊，查胸片提示右下肺感染，给予头孢类抗生素静滴，症状稍有加重。',
    otherRelevantHistory: '无明显诱因情况下出现上述症状，病来精神食欲尚可，大小便正常。',
  },

  pastHistory: {
    pastIllness: '高血压病史5年，平时服用降压药物，血压控制尚可。无糖尿病、冠心病史。',
    surgeryHistory: '无重大手术史。',
    injuryHistory: '无外伤史。',
    bloodTransfusionHistory: '无输血史。',
    vaccineHistory: '预防接种史不详。',
    allergyHistory: '无药物及食物过敏史。',
    habits: '偶有饮酒，已戒烟10年。',
  },

  systemicReview: {
    respiratory: '否认慢性咳嗽、咳痰、呼吸困难史。',
    cardiovascular: '否认心悸、胸痛、下肢水肿史。',
    digestive: '否认呕血、黑便、腹泻史。',
    urinary: '否认尿频、尿急、尿痛史。',
    hematologic: '否认皮肤粘膜出血、贫血史。',
    endocrine: '否认多饮、多食、多尿、体重明显减轻史。',
    musculoskeletal: '否认关节肿痛、肌肉萎缩史。',
    nervous: '否认头痛、眩晕、意识障碍、肢体偏瘫史。',
    sexuallyTransmitted: '否认不洁性生活史。',
  },

  physicalExam: {
    vitalSigns: {
      temperature: '38.5℃',
      pulse: '88次/分',
      respiratoryRate: '20次/分',
      bloodPressure: '135/85mmHg',
      weight: '70kg',
      height: '172cm',
      bmi: '23.7',
    },
    generalCondition: '神志清，精神可，自动体位。皮肤黏膜无黄染、无出血点，浅表淋巴结未触及肿大。',
    skin_andAppendages: '皮肤黏膜无黄染、无出血点，浅表淋巴结未触及肿大。',
    head_andOrgans: '头颅无畸形，眼耳鼻无异常，咽部充血，双肺呼吸音粗。',
    neck: '颈软，气管居中，甲状腺未触及肿大。',
    chest: '胸廓对称，双肺呼吸音粗，右下肺可闻及湿啰音。',
    abdomen: '腹平软，无压痛、反跳痛，肝脾未触及，肠鸣音正常。',
    spine_andLimbs: '脊柱生理弯曲存在，四肢活动自如，双下肢无水肿。',
    nervousSystem: 'Mind: 正常；Cranial nerves: 正常；Motor: 正常；Sensory: 正常；Reflexes: 正常；Gait: 正常',
  },

  assistantExams: [
    {
      examType: '胸部X线',
      examDate: '2026-03-23',
      examResult: '右下肺可见斑片状阴影，边缘模糊，考虑社区获得性肺炎。',
      examDepartment: '放射科',
    },
    {
      examType: '血常规',
      examDate: '2026-03-23',
      examResult: 'WBC 12.5×10^9/L，N 85%，Hb 135g/L，PLT 280×10^9/L。',
      examDepartment: '检验科',
    },
    {
      examType: 'C反应蛋白',
      examDate: '2026-03-23',
      examResult: 'CRP 45mg/L（升高）',
      examDepartment: '检验科',
    },
  ],

  diagnoses: {
    primaryDiagnosis: {
      code: 'J18.900',
      name: '社区获得性肺炎',
      certainty: '临床诊断' as const,
      admissionDate: '2026-03-24',
    },
    secondaryDiagnoses: [],
  },

  admissionOrders: [
    '呼吸内科护理常规',
    '一级护理',
    '低盐低脂饮食',
    '青霉素皮试',
    '头孢曲松 2.0g 静脉滴注 bid',
    '氨溴索 30mg 口服 tid',
    '对症治疗',
  ],
};

/**
 * 内科示例模板 - 心血管疾病（高血压）
 */
export const INTERNAL_MEDICINE_HYPERTENSION: MedicalRecord = {
  recordType: '入院记录',
  recordId: 'IR-20260324-002',
  recordDateTime: '2026-03-24T10:00:00',
  recordProvider: '王医生',

  patientInfo: {
    patientId: 'IP20260324002',
    name: '赵华',
    gender: '女' as const,
    age: 62,
    ageDetail: '62岁',
    birthDate: '1964-05-20',
    marriageStatus: '已婚',
    occupation: '退休',
    address: 'XX市XX区XX街道',
    phoneNumber: '139****5678',
  },

  visitInfo: {
    admissionDate: '2026-03-24',
    admissionPath: '门诊入院',
    admissionDepartment: '心血管内科',
    admissionDiagnosis: '高血压病3级 极高危',
  },

  chiefComplaint: '血压升高伴头晕1周',

  historyOfPresentIllness: {
    onsetTrigger: '未明显诱因',
    onsetTime: '1周前',
    symptomDescription: '血压升高，最高达180/110mmHg，伴有头晕、头痛，无恶心呕吐。',
    symptomProgression: '自行调整降压药物后症状稍缓解，但血压仍控制不佳，前来就诊。',
    diagnosisAndTreatment: '就诊当地医院，诊断为高血压，调整药物治疗。',
    otherRelevantHistory: '病来无胸痛、胸闷、心悸、气短。',
  },

  pastHistory: {
    pastIllness: '高血压病史10年，最高达190/120mmHg，平时服用降压药物。2年前患脑梗死，无后遗症。',
    surgeryHistory: '无手术史。',
    injuryHistory: '无外伤史。',
    bloodTransfusionHistory: '无输血史。',
    vaccineHistory: '预防接种史不详。',
    allergyHistory: '无药物及食物过敏史。',
    habits: '戒烟20年，偶饮酒。',
  },

  systemicReview: {
    respiratory: '无异常。',
    cardiovascular: '否认心前区疼痛、心悸、气促史。',
    digestive: '无异常。',
    urinary: '无异常。',
    hematologic: '无异常。',
    endocrine: '无异常。',
    musculoskeletal: '无异常。',
    nervous: '2年前脑梗死，遗留轻微头晕。',
    sexuallyTransmitted: '无异常。',
  },

  physicalExam: {
    vitalSigns: {
      temperature: '36.8℃',
      pulse: '72次/分',
      respiratoryRate: '18次/分',
      bloodPressure: '170/105mmHg',
      weight: '65kg',
      height: '160cm',
      bmi: '25.4',
    },
    generalCondition: '神志清，精神可，自动体位。',
    skin_andAppendages: '皮肤黏膜无黄染、无出血点。',
    head_andOrgans: '头颅无畸形，双侧瞳孔等大等圆，对光反射灵敏。',
    neck: '颈软，气管居中，甲状腺未触及肿大。',
    chest: '双肺呼吸音清，未闻及干湿啰音。',
    abdomen: '腹平软，无压痛、反跳痛，肝脾未触及。',
    spine_andLimbs: '脊柱生理弯曲存在，四肢活动自如，双下肢无水肿。',
    nervousSystem: 'MMSE: 28分，双侧瞳孔等大等圆，对光反射灵敏，四肢肌力V级，肌张力正常，病理反射未引出。',
  },

  assistantExams: [
    {
      examType: '头颅CT',
      examDate: '2026-03-23',
      examResult: '左侧基底节区腔隙性脑梗死，陈旧性。',
      examDepartment: '放射科',
    },
    {
      examType: '心电图',
      examDate: '2026-03-23',
      examResult: '窦性心律，ST-T轻度改变。',
      examDepartment: '心电图室',
    },
    {
      examType: '血液生化',
      examDate: '2026-03-23',
      examResult: 'GLU 5.8mmol/L，TC 5.2mmol/L，TG 1.8mmol/L，Cr 78μmol/L。',
      examDepartment: '检验科',
    },
  ],

  diagnoses: {
    primaryDiagnosis: {
      code: 'I10.X00',
      name: '高血压病3级 极高危',
      certainty: '确诊' as const,
      admissionDate: '2026-03-24',
    },
    secondaryDiagnoses: [
      {
        code: 'I63.500',
        name: '腔隙性脑梗死',
        certainty: '临床诊断' as const,
        admissionDate: '2024-05-15',
      },
    ],
  },

  admissionOrders: [
    '心血管内科护理常规',
    '一级护理',
    '低盐低脂饮食',
    '硝苯地平控释片 30mg 口服 qd',
    '阿托伐他汀 20mg 口服 qn',
    '阿司匹林 100mg 口服 qd',
    '监测血压',
  ],
};

/**
 * 外科示例模板 - 阑尾炎
 */
export const SURGERY_APPENDICITIS: MedicalRecord = {
  recordType: '入院记录',
  recordId: 'SR-20260324-001',
  recordDateTime: '2026-03-24T14:00:00',
  recordProvider: '李医生',

  patientInfo: {
    patientId: 'SP20260324001',
    name: '张强',
    gender: '男' as const,
    age: 28,
    ageDetail: '28岁',
    birthDate: '1998-07-10',
    marriageStatus: '未婚',
    occupation: '程序员',
    address: 'XX市XX区XX街道',
    phoneNumber: '158****9012',
  },

  visitInfo: {
    admissionDate: '2026-03-24',
    admissionPath: '急诊入院',
    admissionDepartment: '普通外科',
    admissionDiagnosis: '急性化脓性阑尾炎',
  },

  chiefComplaint: '转移性右下腹痛10小时',

  historyOfPresentIllness: {
    onsetTrigger: '10小时前无明显诱因出现上腹疼痛',
    onsetTime: '10小时前',
    symptomDescription: '呈持续性隐痛，伴恶心、呕吐2次，呕吐物为胃内容物。6小时前疼痛转移至右下腹。',
    symptomProgression: '疼痛逐渐加重，伴发热，最高体温38.2℃，无腹泻、无黄疸。',
    diagnosisAndTreatment: '就诊我院急诊科，查体提示右下腹压痛、反跳痛，行超声检查提示阑尾增粗。',
    otherRelevantHistory: '病来饮食正常，大小便正常。',
  },

  pastHistory: {
    pastIllness: '既往体健，无高血压、糖尿病、心脏病史。',
    surgeryHistory: '无手术史。',
    injuryHistory: '3年前有右上腹外伤史，未行手术治疗。',
    bloodTransfusionHistory: '无输血史。',
    vaccineHistory: '按计划接种疫苗。',
    allergyHistory: '青霉素过敏',
    habits: '无吸烟饮酒习惯。',
  },

  systemicReview: {
    respiratory: '无异常。',
    cardiovascular: '无异常。',
    digestive: '除本次发病外无异常。',
    urinary: '无异常。',
    hematologic: '无异常。',
    endocrine: '无异常。',
    musculoskeletal: '无异常。',
    nervous: '无异常。',
    sexuallyTransmitted: '无异常。',
  },

  physicalExam: {
    vitalSigns: {
      temperature: '38.0℃',
      pulse: '84次/分',
      respiratoryRate: '18次/分',
      bloodPressure: '120/75mmHg',
      weight: '68kg',
      height: '175cm',
      bmi: '22.2',
    },
    generalCondition: '急性病容，半卧位，皮肤黏膜无黄染、无出血点。',
    skin_andAppendages: '皮肤黏膜无黄染、无出血点、无皮疹。',
    head_andOrgans: '头颅无畸形，双侧瞳孔等大等圆，对光反射灵敏。',
    neck: '颈软，气管居中，甲状腺未触及肿大。',
    chest: '双肺呼吸音清，未闻及干湿啰音。',
    abdomen: '腹稍膨隆，右下腹麦氏点压痛、反跳痛明显，腹肌稍紧张，肠鸣音减弱。',
    spine_andLimbs: '脊柱生理弯曲存在，四肢活动自如，双下肢无水肿。',
    nervousSystem: '神经系统检查未见异常。',
  },

  assistantExams: [
    {
      examType: '腹部超声',
      examDate: '2026-03-24',
      examResult: '阑尾增粗，直径约8mm，壁增厚，周围可见少量积液，考虑急性阑尾炎。',
      examDepartment: '超声科',
    },
    {
      examType: '血常规',
      examDate: '2026-03-24',
      examResult: 'WBC 14.2×10^9/L，N 88%，Hb 142g/L，PLT 310×10^9/L。',
      examDepartment: '检验科',
    },
    {
      examType: '尿常规',
      examDate: '2026-03-24',
      examResult: '尿常规未见明显异常。',
      examDepartment: '检验科',
    },
  ],

  diagnoses: {
    primaryDiagnosis: {
      code: 'K35.800',
      name: '急性化脓性阑尾炎',
      certainty: '临床诊断' as const,
      admissionDate: '2026-03-24',
    },
    secondaryDiagnoses: [],
  },

  admissionOrders: [
    '普外科护理常规',
    '一级护理',
    '禁食水',
    '胃肠减压',
    '头孢曲松 2.0g 静脉滴注 q12h',
    '甲硝唑 0.5g 静脉滴注 bid',
    '急查凝血功能',
    '术前准备',
    '准备急症行阑尾切除术',
  ],
};

/**
 * 外科示例模板 - 腹股沟疝
 */
export const SURGERY_INGUINAL_HERNIA: MedicalRecord = {
  recordType: '入院记录',
  recordId: 'SR-20260324-002',
  recordDateTime: '2026-03-24T15:00:00',
  recordProvider: '陈医生',

  patientInfo: {
    patientId: 'SP20260324002',
    name: '王军',
    gender: '男' as const,
    age: 68,
    ageDetail: '68岁',
    birthDate: '1958-02-10',
    marriageStatus: '已婚',
    occupation: '退休',
    address: 'XX市XX区XX街道',
    phoneNumber: '137****3456',
  },

  visitInfo: {
    admissionDate: '2026-03-24',
    admissionPath: '门诊入院',
    admissionDepartment: '普通外科',
    admissionDiagnosis: '右侧腹股沟斜疝',
  },

  chiefComplaint: '右侧腹股沟区可复性包块5年，加重1个月',

  historyOfPresentIllness: {
    onsetTrigger: '5年前劳累后出现右侧腹股沟区包块',
    onsetTime: '5年前',
    symptomDescription: '当时包块约核桃大小，站立时出现，平卧时可自行回纳，无疼痛。近1个月来包块增大至鸡蛋大小，咳嗽、站立时明显，平卧时可回纳。',
    symptomProgression: '包块逐渐增大，咳嗽时有明显冲击感，无恶心呕吐，无腹痛腹胀。',
    diagnosisAndTreatment: '未行特殊治疗，为求进一步治疗前来就诊。',
    otherRelevantHistory: '病来饮食睡眠良好，大小便正常。',
  },

  pastHistory: {
    pastIllness: '高血压病史8年，平时服用降压药物，血压控制良好。前列腺增生史3年。',
    surgeryHistory: '无手术史。',
    injuryHistory: '无外伤史。',
    bloodTransfusionHistory: '无输血史。',
    vaccineHistory: '按计划接种疫苗。',
    allergyHistory: '无药物及食物过敏史。',
    habits: '戒烟10年，偶饮酒。',
  },

  systemicReview: {
    respiratory: '无异常。',
    cardiovascular: '无异常。',
    digestive: '便秘史多年，排便困难。',
    urinary: '尿频、尿等待3年。',
    hematologic: '无异常。',
    endocrine: '无异常。',
    musculoskeletal: '无异常。',
    nervous: '无异常。',
    sexuallyTransmitted: '无异常。',
  },

  physicalExam: {
    vitalSigns: {
      temperature: '36.6℃',
      pulse: '70次/分',
      respiratoryRate: '16次/分',
      bloodPressure: '130/80mmHg',
      weight: '72kg',
      height: '170cm',
      bmi: '24.9',
    },
    generalCondition: '神志清，精神可，自动体位。',
    skin_andAppendages: '皮肤黏膜无黄染、无出血点、无皮疹。',
    head_andOrgans: '头颅无畸形，双侧瞳孔等大等圆，对光反射灵敏。',
    neck: '颈软，气管居中，甲状腺未触及肿大，右侧颈动脉未闻及血管杂音。',
    chest: '双肺呼吸音清，未闻及干湿啰音。',
    abdomen: '腹平软，无压痛、反跳痛，肝脾未触及，肠鸣音正常。右侧腹股沟区可及约6cm×5cm包块，质软，可回纳。',
    spine_andLimbs: '脊柱生理弯曲存在，四肢活动自如，双下肢无水肿。',
    nervousSystem: '神经系统检查未见异常。',
  },

  assistantExams: [
    {
      examType: '腹部超声',
      examDate: '2026-03-24',
      examResult: '右侧腹股沟区可及强回声包块，加压可回纳，考虑腹股沟斜疝。',
      examDepartment: '超声科',
    },
  ],

  diagnoses: {
    primaryDiagnosis: {
      code: 'K40.900',
      name: '右侧腹股沟斜疝',
      certainty: '临床诊断' as const,
      admissionDate: '2026-03-24',
    },
    secondaryDiagnoses: [
      {
        code: 'N40.100',
        name: '良性前列腺增生',
        certainty: '临床诊断' as const,
        admissionDate: '2023-01-10',
      },
    ],
  },

  admissionOrders: [
    '普外科护理常规',
    '二级护理',
    '低脂饮食',
    '术前准备',
    '完善相关检查',
    '准备择期行腹腔镜疝修补术',
  ],
};

/**
 * 急诊科示例模板 - 胸痛
 */
export const EMERGENCY_CHEST_PAIN: MedicalRecord = {
  recordType: '入院记录',
  recordId: 'ER-20260324-001',
  recordDateTime: '2026-03-24T20:00:00',
  recordProvider: '刘医生',

  patientInfo: {
    patientId: 'EP20260324001',
    name: '刘芳',
    gender: '女' as const,
    age: 58,
    ageDetail: '58岁',
    birthDate: '1968-11-05',
    marriageStatus: '已婚',
    occupation: '会计',
    address: 'XX市XX区XX街道',
    phoneNumber: '159****7890',
  },

  visitInfo: {
    admissionDate: '2026-03-24',
    admissionPath: '急诊入院',
    admissionDepartment: '急诊医学科',
    admissionDiagnosis: '胸痛待查 急性冠脉综合征？',
  },

  chiefComplaint: '胸骨后压榨性疼痛2小时',

  historyOfPresentIllness: {
    onsetTrigger: '2小时前情绪激动时',
    onsetTime: '2小时前',
    symptomDescription: '突发胸骨后压榨性疼痛，伴大汗、恶心、呕吐，疼痛向左肩放射。自服硝酸甘油不能缓解。',
    symptomProgression: '疼痛持续不缓解，伴有呼吸困难、濒死感，呼叫急救车前来就诊。',
    diagnosisAndTreatment: '急诊科就诊，查体提示痛苦面容，血压升高，心电图提示V4-V6导联ST段压低。',
    otherRelevantHistory: '病来意识清楚，精神极度紧张。',
  },

  pastHistory: {
    pastIllness: '高血压病史10年，最高达180/110mmHg。2型糖尿病史5年，使用胰岛素治疗。高脂血症病史3年。',
    surgeryHistory: '5年前行胆囊切除术。',
    injuryHistory: '无外伤史。',
    bloodTransfusionHistory: '无输血史。',
    vaccineHistory: '按计划接种疫苗。',
    allergyHistory: '无药物及食物过敏史。',
    habits: '吸烟20年，每日10支，已戒3年。饮酒史20年，已戒2年。',
  },

  systemicReview: {
    respiratory: '否认慢性咳嗽、咳痰、呼吸困难史。',
    cardiovascular: '否认心悸、胸痛、下肢水肿史（除本次发病外）。',
    digestive: '否认反酸、烧心、腹痛史。',
    urinary: '否认尿频、尿急、尿痛史。',
    hematologic: '无异常。',
    endocrine: '多饮、多食、多尿、体重减轻（糖尿病病史）。',
    musculoskeletal: '无异常。',
    nervous: '无头痛、头晕、肢体偏瘫史。',
    sexuallyTransmitted: '无异常。',
  },

  physicalExam: {
    vitalSigns: {
      temperature: '36.9℃',
      pulse: '92次/分',
      respiratoryRate: '24次/分',
      bloodPressure: '165/95mmHg',
      weight: '75kg',
      height: '162cm',
      bmi: '28.5',
    },
    generalCondition: '急性病容，大汗淋漓，平卧位，强迫体位。',
    skin_andAppendages: '口唇轻度发绀，皮肤黏膜无黄染、无出血点。',
    head_andOrgans: '头颅无畸形，双侧瞳孔等大等圆，对光反射灵敏，口唇轻度发绀。',
    neck: '颈软，气管居中，甲状腺未触及肿大，颈静脉无怒张。',
    chest: '双肺呼吸音清，未闻及干湿啰音。',
    abdomen: '腹平软，无压痛、反跳痛，肝脾未触及，肠鸣音正常。',
    spine_andLimbs: '脊柱生理弯曲存在，四肢活动自如，双下肢无水肿，皮温正常，背动脉搏动对称。',
    nervousSystem: '意识清楚，定向力正常，颅神经正常，四肢肌力V级，肌张力正常，病理反射未引出。',
  },

  assistantExams: [
    {
      examType: '心电图',
      examDate: '2026-03-24',
      examResult: '窦性心律，V4-V6导联ST段压低>0.1mV，T波倒置，提示心肌缺血。',
      examDepartment: '心电图室',
    },
    {
      examType: '心肌酶谱',
      examDate: '2026-03-24',
      examResult: 'CK 210U/L，CK-MB 25U/L，cTnI 0.5ng/mL（升高）。',
      examDepartment: '检验科',
    },
    {
      examType: 'D-二聚体',
      examDate: '2026-03-24',
      examResult: '0.3mg/L（正常）',
      examDepartment: '检验科',
    },
  ],

  diagnoses: {
    primaryDiagnosis: {
      code: 'R07.900',
      name: '胸痛待查 急性冠脉综合征？',
      certainty: '疑似' as const,
      admissionDate: '2026-03-24',
    },
    secondaryDiagnoses: [
      {
        code: 'I10.X00',
        name: '高血压病3级 极高危',
        certainty: '确诊' as const,
        admissionDate: '2026-03-24',
      },
      {
        code: 'E11.900',
        name: '2型糖尿病',
        certainty: '确诊' as const,
        admissionDate: '2021-06-20',
      },
    ],
  },

  admissionOrders: [
    '急诊医学科护理常规',
    '一级护理',
    '绝对卧床休息',
    '禁食水',
    '持续心电监护',
    '吸氧 2L/min',
    '阿司匹林 300mg 嚼服',
    '替格瑞洛 180mg 口服',
    '肝素钠 5000U 静脉注射',
    '硝酸甘油 10mcg/min 静脉泵入（根据血压调整）',
    '急查心肌标志物',
    '准备冠脉造影',
  ],
};

/**
 * 急诊科示例模板 - 脑卒中
 */
export const EMERGENCY_CVA: MedicalRecord = {
  recordType: '入院记录',
  recordId: 'ER-20260324-002',
  recordDateTime: '2026-03-24T22:00:00',
  recordProvider: '周医生',

  patientInfo: {
    patientId: 'EP20260324002',
    name: '陈大力',
    gender: '男' as const,
    age: 72,
    ageDetail: '72岁',
    birthDate: '1954-08-15',
    marriageStatus: '已婚',
    occupation: '退休',
    address: 'XX市XX区XX街道',
    phoneNumber: '136****2345',
  },

  visitInfo: {
    admissionDate: '2026-03-24',
    admissionPath: '急诊入院',
    admissionDepartment: '急诊医学科',
    admissionDiagnosis: '急性脑梗死',
  },

  chiefComplaint: '右侧肢体无力1小时',

  historyOfPresentIllness: {
    onsetTrigger: '1小时前无明显诱因',
    onsetTime: '1小时前',
    symptomDescription: '突发右侧肢体无力，不能站立和持物，伴口齿不清，无恶心呕吐，无意识丧失。',
    symptomProgression: '症状持续不缓解，家属发现后立即拨打急救电话送来我院。',
    diagnosisAndTreatment: '急诊科就诊，头颅CT示左侧基底节区低密度灶，考虑急性脑梗死。',
    otherRelevantHistory: '病来意识清楚，有饮水呛咳。',
  },

  pastHistory: {
    pastIllness: '高血压病史15年，最高达190/110mmHg。2型糖尿病史8年。冠心病史3年，曾行PCI术。',
    surgeryHistory: '3年前因急性心肌梗死行PCI术。',
    injuryHistory: '无外伤史。',
    bloodTransfusionHistory: '无输血史。',
    vaccineHistory: '按计划接种疫苗。',
    allergyHistory: '青霉素过敏',
    habits: '吸烟40年，每日20支，已戒5年。饮酒史30年，已戒8年。',
  },

  systemicReview: {
    respiratory: '无异常。',
    cardiovascular: '心悸、胸闷（冠心病史）。',
    digestive: '无异常。',
    urinary: '无异常。',
    hematologic: '无异常。',
    endocrine: '多饮、多食、多尿、体重减轻（糖尿病病史）。',
    musculoskeletal: '右侧肢体无力为主要表现。',
    nervous: '意识清楚，言语含糊，右侧鼻唇沟变浅，伸舌右偏，右侧肢体肌力下降。',
    sexuallyTransmitted: '无异常。',
  },

  physicalExam: {
    vitalSigns: {
      temperature: '36.7℃',
      pulse: '78次/分',
      respiratoryRate: '18次/分',
      bloodPressure: '175/98mmHg',
      weight: '70kg',
      height: '170cm',
      bmi: '24.2',
    },
    generalCondition: '急性病容，意识清楚，言语含糊。',
    skin_andAppendages: '皮肤黏膜无黄染、无出血点，口角歪向左侧。',
    head_andOrgans: '头颅无畸形，双侧瞳孔等大等圆，对光反射灵敏，口角歪向左侧，伸舌右偏。',
    neck: '颈软，气管居中，甲状腺未触及肿大，颈静脉无怒张。',
    chest: '双肺呼吸音清，未闻及干湿啰音。',
    abdomen: '腹平软，无压痛、反跳痛，肝脾未触及，肠鸣音正常。',
    spine_andLimbs: '脊柱生理弯曲存在，右侧肢体肌力：上肢III级，下级IV级，左侧肢体肌力V级，右侧病理反射阳性。',
    nervousSystem: '意识：清楚；语言：运动性失语；颅神经：右侧面舌瘫；运动：右侧偏瘫；感觉：正常；反射：右侧巴宾斯基征阳性；共济运动：正常；脑膜刺激征：阴性。',
  },

  assistantExams: [
    {
      examType: '头颅CT',
      examDate: '2026-03-24',
      examResult: '左侧基底节区可见低密度灶，边界不清，考虑急性脑梗死。',
      examDepartment: '放射科',
    },
    {
      examType: '头颅MRI+DWI',
      examDate: '2026-03-24',
      examResult: '左侧基底节区急性腔隙性脑梗死。',
      examDepartment: '放射科',
    },
    {
      examType: '颈动脉超声',
      examDate: '2026-03-24',
      examResult: '左侧颈内动脉起始段斑块形成，管腔狭窄约50%。',
      examDepartment: '超声科',
    },
  ],

  diagnoses: {
    primaryDiagnosis: {
      code: 'I63.300',
      name: '急性脑梗死',
      certainty: '确诊' as const,
      admissionDate: '2026-03-24',
    },
    secondaryDiagnoses: [
      {
        code: 'I10.X00',
        name: '高血压病3级 极高危',
        certainty: '确诊' as const,
        admissionDate: '2026-03-24',
      },
      {
        code: 'E11.900',
        name: '2型糖尿病',
        certainty: '确诊' as const,
        admissionDate: '2018-03-15',
      },
      {
        code: 'I25.200',
        name: '冠状动脉粥样硬化性心脏病',
        certainty: '确诊' as const,
        admissionDate: '2023-01-10',
      },
    ],
  },

  admissionOrders: [
    '急诊医学科护理常规',
    '一级护理',
    '绝对卧床休息',
    '持续心电监护',
    '吸氧 2L/min',
    '阿司匹林 300mg 嚼服',
    '阿托伐他汀 40mg 口服 qn',
    '控制血压（目标<140/90mmHg）',
    '控制血糖（目标空腹6-8mmol/L）',
    '完善相关检查',
    '神经内科会诊',
    '准备溶栓评估',
  ],
};

/**
 * 所有内科模板
 */
export const INTERNAL_MEDICINE_TEMPLATES = {
  pneumonia: INTERNAL_MEDICINE_PNEUMONIA,
  hypertension: INTERNAL_MEDICINE_HYPERTENSION,
};

/**
 * 所有外科模板
 */
export const SURGERY_TEMPLATES = {
  appendicitis: SURGERY_APPENDICITIS,
  hernia: SURGERY_INGUINAL_HERNIA,
};

/**
 * 所有急诊科模板
 */
export const EMERGENCY_TEMPLATES = {
  chestPain: EMERGENCY_CHEST_PAIN,
  stroke: EMERGENCY_CVA,
};

/**
 * 所有科室模板的总集合
 */
export const ALL_DEPARTMENT_TEMPLATES = {
  internalMedicine: INTERNAL_MEDICINE_TEMPLATES,
  surgery: SURGERY_TEMPLATES,
  emergency: EMERGENCY_TEMPLATES,
};

/**
 * 获取模板列表
 */
export function getTemplateList() {
  return [
    {
      department: '内科',
      category: '呼吸系统',
      name: '社区获得性肺炎',
      template: INTERNAL_MEDICINE_PNEUMONIA,
    },
    {
      department: '内科',
      category: '心血管系统',
      name: '高血压病',
      template: INTERNAL_MEDICINE_HYPERTENSION,
    },
    {
      department: '外科',
      category: '普通外科',
      name: '急性阑尾炎',
      template: SURGERY_APPENDICITIS,
    },
    {
      department: '外科',
      category: '普通外科',
      name: '腹股沟疝',
      template: SURGERY_INGUINAL_HERNIA,
    },
    {
      department: '急诊科',
      category: '胸痛',
      name: '急性冠脉综合征',
      template: EMERGENCY_CHEST_PAIN,
    },
    {
      department: '急诊科',
      category: '神经内科',
      name: '急性脑梗死',
      template: EMERGENCY_CVA,
    },
  ];
}

/**
 * 根据科室获取模板
 */
export function getTemplatesByDepartment(department: string): any[] {
  const templates = getTemplateList();
  if (!department) return templates;
  return templates.filter(t => t.department === department);
}
