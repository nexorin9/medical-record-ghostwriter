# 病历模拟生成器使用说明

## 简介

病历模拟生成器 (`src/ai/simulator.ts`) 是一个在没有 LLM API 密钥时的替代方案。它使用规则和模板生成符合医学逻辑的病历记录。

## 主要功能

- 基于症状生成病程演化路径
- 根据主诉生成检查结果
- 生命体征自动模拟
- 医学逻辑校验
- 多科室模板支持（内科、外科、急诊科）

## 基本用法

### 快速开始

```typescript
import { simulateMedicalRecord, randomDiseaseProgression } from '../ai/simulator';
import { PatientData } from '../data/processor';

// 模拟输入数据
const input: PatientData = {
  patientId: 'P001',
  patientName: '张三',
  age: 45,
  gender: '男',
  chiefComplaint: '发热、咳嗽3天',
  historyOfPresentIllness: '患者3天前受凉后出现发热'
};

// 生成病历记录
const result = simulateMedicalRecord(input, {
  department: '内科',
  recordType: '病程记录'
});

console.log(result.output); // 生成的病历内容
```

### 模拟器类用法

```typescript
import { MedicalRecordSimulator } from '../ai/simulator';

// 创建模拟器实例
const simulator = new MedicalRecordSimulator();

// 生成病历
const result = simulator.generate(input, {
  randomness: 0.3,        // 随机性系数 (0-1)
  medicalLogic: true,     // 启用医学逻辑校验
  department: '内科',      // 科室模板
  recordType: '病程记录'   // 记录类型
});

console.log(result.recordId); // 生成的记录ID
console.log(result.output);   // 病历内容
console.log(result.metadata); // 元数据
```

## 配置选项

```typescript
interface SimulationConfig {
  randomness?: number;        // 随机性系数 (0-1)，越高越随机
  medicalLogic?: boolean;     // 是否启用医学逻辑校验
  template?: string;          // 使用的模板ID
  department?: '内科' | '外科' | '急诊科' | '儿科';  // 科室
  recordType?: '病程记录' | '入院记录' | '出院记录'; // 记录类型
}
```

## 模拟生成的内容

### 1. 生命体征

- 体温 (36-38°C)
- 心率 (60-100 次/分)
- 呼吸频率 (18-22 次/分)
- 血压 (110-135 / 70-85 mmHg)
- 血氧饱和度 (96-99%)

### 2. 实验室检查

- 血常规（白细胞、中性粒细胞、淋巴细胞、血红蛋白、血小板）
- 尿常规（尿蛋白、尿糖、尿潜血）
- 肝功能（ALT、AST、总胆红素、直接胆红素、白蛋白、球蛋白）
- 肾功能（肌酐、尿素、尿酸）
- 电解质（钾、钠、氯、钙）
- 血糖
- 血脂（总胆固醇、甘油三酯、LDL、HDL）
- 凝血功能（凝血酶原时间、INR）

### 3. 病程演化

模拟器会根据主诉生成7天的病程演化记录：

```
第1-2天：症状初现
第3-4天：症状加重
第5-7天：症状缓解
```

## 医学逻辑校验

启用 `medicalLogic: true` 后，模拟器会检查：

- **年龄与疾病匹配**: 老年患者更常见高血压、冠心病等
- **性别与疾病匹配**: 男性常见前列腺问题，女性常见妇科问题
- **检查结果与诊断一致性**: 糖尿病患者血糖应偏高，高血压患者血压应偏高
- **体温与肺炎诊断**: 肺炎患者应有发热表现

警告示例：
```
[警告] 年龄78岁患者诊断高血压符合流行病学特征
[警告] 糖尿病患者血糖8.5mmol/L，提示血糖控制不佳
```

## 症状演化模式

内置的症状演化模式：

| 症状 | 演化路径 |
|------|---------|
| 发热 | 发热升高 → 高热持续 → 体温下降 → 症状缓解 |
| 咳嗽 | 干咳 → 咳痰增多 → 症状缓解 |
| 胸痛 | 阵发性 → 持续加重 → 疼痛缓解 |
| 腹痛 | 持续隐痛 → 疼痛加剧 → 疼痛缓解 |
| 头痛 | 搏动性 → 加剧头晕 → 症状缓解 |
| 呼吸困难 | 活动后气促 → 静息气促 → 症状缓解 |
| 心悸 | 劳力后心悸 → 胸闷气短 → 症状缓解 |
| 头晕 | 旋转感 → 恶心呕吐 → 症状缓解 |

## 使用示例

### 批量生成病历

```typescript
import { MedicalRecordSimulator } from '../ai/simulator';
import { TestDataGenerator } from '../tests/utils';

// 生成测试数据
const patients = TestDataGenerator.generateLargeDataset(10);

// 创建模拟器
const simulator = new MedicalRecordSimulator();

// 批量生成
const results = patients.map(patient => simulator.generate(patient, {
  department: '内科',
  medicalLogic: true
}));

// 保存结果
results.forEach((result, index) => {
  simulator.saveResult(result, `output/patient_${index + 1}.txt`);
});
```

### 自定义主诉生成

```typescript
const simulator = new MedicalRecordSimulator();

// 生成特定主诉
const input = {
  patientId: 'P001',
  chiefComplaint: '胸闷、气促1天'
};

const result = simulator.generate(input, { department: '心内科' });
```

### 生成随机病程演化

```typescript
import { randomDiseaseProgression } from '../ai/simulator';

// 生成7天病程演化
const progression = randomDiseaseProgression(['发热', '咳嗽'], 7);

console.log(progression);
// 输出：
// 第1-2天：发热，伴有轻度全身不适
// 第3-4天：症状逐渐加重
// ...
```

### 校验生成结果

```typescript
import { validateSimulationResult } from '../ai/simulator';

const isValid = validateSimulationResult(result.output);
console.log(isValid); // true/false
```

## 输出格式

```typescript
interface SimulationResult {
  success: boolean;
  recordId: string;          // 生成的记录ID
  output: string;            // 病历文本内容
  metadata: {
    recordType: string;      // 记录类型
    timestamp: string;       // 生成时间
    confidence: number;      // 置信度 (0-1)
    simulation: {
      randomness: number;    // 随机性系数
      medicalLogic: boolean; // 是否启用医学逻辑
      usedTemplate: string;  // 使用的模板
    };
  };
  warnings?: string[];        // 警告信息
  errors?: string[];          // 错误信息
}
```

## 注意事项

1. **模拟生成 vs 真实生成**: 模拟生成使用规则和模板，不涉及真实 AI 模型
2. **医学逻辑**: 虽然有校验，但模拟结果不能替代真实医生诊断
3. **数据安全**: 模拟数据不包含真实患者信息
4. **部门模板**: 当前支持内科、外科、急诊科，可根据需要扩展

## 扩展自定义模板

```typescript
// 在 simulator.ts 中添加自定义模板
const CUSTOM_TEMPLATES: Record<string, { name: string; content: string }> = {
  '儿科': {
    name: '儿科病程记录模板',
    content: `儿科病程记录

记录时间：{{recordDateTime}}

患者{{patientName}}，{{age}}岁，{{gender}}。
主诉：{{chiefComplaint}}
现病史：{{historyOfPresentIllness}}
...
`
  }
};
```

## 常见问题

### Q: 模拟生成和真实 LLM 生成有什么区别？

A:
- 模拟生成使用预定义规则和模板，可离线运行，不需要 API 密钥
- LLM 生成使用大语言模型，生成结果更灵活自然，但需要 API 访问

### Q: 如何判断模拟结果是否合理？

A:
- 检查 `warnings` 字段中的医学逻辑校验警告
- 验证生命体征是否在合理范围内
- 确认病程演化符合疾病发展规律

### Q: 可以自定义生成逻辑吗？

A: 可以。修改 `src/ai/simulator.ts` 中的模板和规则，或添加新的演化模式。
