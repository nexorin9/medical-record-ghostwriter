# 医学知识库说明文档

## 目录

- [概述](#概述)
- [知识库结构](#知识库结构)
- [知识库文件](#知识库文件)
- [数据格式](#数据格式)
- [添加新规则](#添加新规则)
- [更新知识库](#更新知识库)
- [知识库扩展](#知识库扩展)

---

## 概述

医学知识库是病历 Ghost Writer 的核心组件之一，它包含了诊断规则、药物指南和病程模式等医学知识，用于：

- **诊断辅助**：支持症状到诊断的推理
- **安全校验**：检查药物相互作用和禁忌症
- **病程演化**：提供典型的疾病发展路径
- **逻辑验证**：确保生成的病历符合医学规律

知识库位于 `knowledge/` 目录，采用 JSON 格式存储，便于编辑和扩展。

---

## 知识库结构

```
medical-record-ghostwriter/
└── knowledge/
    ├── diagnosis-rules.json      # 诊断规则知识库
    ├── medication-guide.json     # 药物指南知识库
    ├── common-patterns.json      # 病程模式知识库
    └── base.ts                   # 知识库加载和查询模块
```

### 知识库类图

```
┌─────────────────────────────────────────────────────────┐
│                   KnowledgeBase                         │
│  - diagnosisRules: JSONArray                            │
│  - medicationGuide: JSONArray                           │
│  - commonPatterns: JSONArray                            │
├─────────────────────────────────────────────────────────┤
│  + getDiagnosisRules(): Array                           │
│  + getMedicationGuide(): Array                          │
│  + getCommonPatterns(): Array                           │
│  + findDiagnosisRule(diseaseName): Object               │
│  + findMedication(drugName): Object                     │
│  + findPossibleDiseases(symptom): Array                 │
└─────────────────────────────────────────────────────────┘
```

### 加载流程

```
┌─────────────┐
│  app.ts     │
└──────┬──────┘
       │
       │ new KnowledgeBase('./knowledge')
       ▼
┌──────────────────┐
│  KnowledgeBase   │
│  - constructor   │
└──────┬───────────┘
       │
       ├─> loadJsonFile('diagnosis-rules.json')
       ├─> loadJsonFile('medication-guide.json')
       └─> loadJsonFile('common-patterns.json')
            │
            ▼
    ┌─────────────────┐
    │   JSON Files    │
    │   (knowledge/)  │
    └─────────────────┘
```

---

## 知识库文件

### 1. diagnosis-rules.json - 诊断规则知识库

描述常见疾病的症状、诊断标准和排除条件。

**文件元数据：**
```json
{
  "version": "1.0.0",
  "lastUpdated": "2026-03-24",
  "description": "诊断规则知识库-包含常见疾病的症状-诊断映射、诊断标准和排除条件"
}
```

**数据结构：**
```json
{
  "diseases": [
    {
      "id": "D001",
      "name": "急性上呼吸道感染",
      "icd10": "J06.9",
      "symptoms": ["鼻塞、流涕", "咽干、咽痒", "打喷嚏"],
      "diagnosticCriteria": [
        "典型上呼吸道症状（鼻塞、流涕、咽痛）",
        "体温升高（一般不超过38.5°C）"
      ],
      "exclusionCriteria": [
        "体温超过39°C且持续超过3天",
        "伴有明显的呼吸困难或喘息"
      ],
      "commonComplications": ["急性气管炎", "肺炎"],
      "typicalDurationDays": 5,
      "priorityLevel": 1
    }
  ]
}
```

**字段说明：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 疾病唯一标识（D001-D999） |
| name | string | 是 | 中文疾病名称 |
| icd10 | string | 是 | ICD-10 编码 |
| symptoms | string[] | 是 | 症状列表 |
| diagnosticCriteria | string[] | 是 | 诊断标准 |
| exclusionCriteria | string[] | 是 | 排除标准 |
| commonComplications | string[] | 否 | 常见并发症 |
| typicalDurationDays | number | 否 | 典型病程天数 |
| priorityLevel | number | 否 | 优先级（1-3） |

---

### 2. medication-guide.json - 药物指南知识库

描述药物的适应症、禁忌症、相互作用等信息。

**文件元数据：**
```json
{
  "version": "1.0.0",
  "lastUpdated": "2026-03-24",
  "description": "药物指南知识库-包含药物相互作用、禁忌症等信息"
}
```

**数据结构：**
```json
{
  "medications": [
    {
      "id": "MED001",
      "name": "阿莫西林",
      "aliases": ["氨苄西林", "阿莫西林胶囊"],
      "category": "抗生素",
      "indications": ["细菌感染", "呼吸道感染"],
      "contraindications": ["青霉素过敏", "严重肝功能不全"],
      "interactions": ["丙磺舒", "甲氨蝶呤"],
      "commonDosage": "500mg 每8小时一次",
      "notes": "用药前需进行皮试"
    }
  ]
}
```

**字段说明：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 药物唯一标识（MED001-MED999） |
| name | string | 是 | 药品通用名称 |
| aliases | string[] | 否 | 常见别名/商品名 |
| category | string | 是 | 药物分类 |
| indications | string[] | 是 | 适应症列表 |
| contraindications | string[] | 是 | 禁忌症列表 |
| interactions | string[] | 是 | 药物相互作用 |
| commonDosage | string | 是 | 常规剂量和用法 |
| notes | string | 否 | 用药注意事项 |

---

### 3. common-patterns.json - 病程模式知识库

描述常见疾病的典型病程演化路径。

**文件元数据：**
```json
{
  "version": "1.0.0",
  "lastUpdated": "2026-03-24",
  "description": "常见病程模式库-记录常见疾病的典型演化路径"
}
```

**数据结构：**
```json
{
  "patterns": [
    {
      "id": "PAT001",
      "disease": "感冒",
      "typicalProgression": [
        "第1-2天: 鼻咽部不适，打喷嚏，流清涕",
        "第3-4天: 症状达到高峰，发热，咽痛，咳嗽",
        "第5-7天: 症状逐渐缓解，体温下降",
        "第7天以后: 大部分患者痊愈"
      ],
      "complications": ["鼻窦炎", "中耳炎"],
      "duration": "5-7天",
      "notes": "病毒性感冒通常自限性"
    }
  ]
}
```

**字段说明：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | string | 是 | 模式唯一标识（PAT001-PAT999） |
| disease | string | 是 | 疾病名称 |
| typicalProgression | string[] | 是 | 典型病程时间线 |
| complications | string[] | 否 | 可能的并发症 |
| duration | string | 否 | 平均病程时长 |
| notes | string | 否 | 临床 Notes |

---

## 数据格式

### JSON Schema

#### Diagnosis Rule Schema
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "diseases": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "name", "icd10", "symptoms", "diagnosticCriteria"],
        "properties": {
          "id": {"type": "string", "pattern": "^D\\d{3}$"},
          "name": {"type": "string", "minLength": 1},
          "icd10": {"type": "string", "pattern": "^[A-Z]\\d{2}(\\.\\d+)?$"},
          "symptoms": {"type": "array", "items": {"type": "string"}},
          "diagnosticCriteria": {"type": "array", "items": {"type": "string"}},
          "exclusionCriteria": {"type": "array", "items": {"type": "string"}},
          "commonComplications": {"type": "array", "items": {"type": "string"}}
        }
      }
    }
  }
}
```

#### Medication Schema
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "medications": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "name", "category", "indications", "contraindications"],
        "properties": {
          "id": {"type": "string", "pattern": "^MED\\d{3}$"},
          "name": {"type": "string", "minLength": 1},
          "aliases": {"type": "array", "items": {"type": "string"}},
          "category": {"type": "string"},
          "indications": {"type": "array", "items": {"type": "string"}},
          "contraindications": {"type": "array", "items": {"type": "string"}},
          "interactions": {"type": "array", "items": {"type": "string"}},
          "commonDosage": {"type": "string"}
        }
      }
    }
  }
}
```

#### Pattern Schema
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "patterns": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "disease", "typicalProgression"],
        "properties": {
          "id": {"type": "string", "pattern": "^PAT\\d{3}$"},
          "disease": {"type": "string", "minLength": 1},
          "typicalProgression": {
            "type": "array",
            "items": {"type": "string"}
          },
          "complications": {"type": "array", "items": {"type": "string"}},
          "duration": {"type": "string"}
        }
      }
    }
  }
}
```

---

## 添加新规则

### 添加新的诊断规则

1. **确定疾病信息**
   - 收集疾病的症状、诊断标准、排除标准
   - 确定 ICD-10 编码
   - 了解常见并发症

2. **编辑 diagnosis-rules.json**
```json
{
  "id": "D004",
  "name": "急性胃肠炎",
  "icd10": "A09.900",
  "symptoms": [
    "腹痛、腹泻",
    "恶心、呕吐",
    "发热",
    "里急后重"
  ],
  "diagnosticCriteria": [
    "急性起病，腹泻为主",
    "可伴有腹痛、恶心、呕吐",
    "可有发热等全身症状"
  ],
  "exclusionCriteria": [
    "脓血便",
    "持续高热超过3天",
    "明显脱水或休克"
  ],
  "commonComplications": ["脱水", "电解质紊乱"],
  "typicalDurationDays": 3,
  "priorityLevel": 1
}
```

3. **验证 JSON 格式**
```bash
# 使用 Node.js 验证
node -e "JSON.parse(require('fs').readFileSync('./knowledge/diagnosis-rules.json')); console.log('Valid JSON');"
```

4. **测试规则加载**
```bash
# 重启服务或重新加载知识库
npx med-ghost template list
```

---

### 添加新的药物信息

1. **收集药物信息**
   - 药品通用名称和常见商品名
   - 适应症、禁忌症
   - 常见相互作用药物

2. **编辑 medication-guide.json**
```json
{
  "id": "MED006",
  "name": "奥美拉唑",
  "aliases": ["洛赛克", "奥美"],
  "category": "质子泵抑制剂",
  "indications": ["胃溃疡", "十二指肠溃疡", "反流性食管炎"],
  "contraindications": ["奥美拉唑过敏", "严重肝功能不全"],
  "interactions": ["氯吡格雷", "地西泮", "苯妥英钠"],
  "commonDosage": "20mg 每日一次，早餐前服用",
  "notes": "长期使用可能影响钙、镁吸收"
}
```

3. **验证规则**
```bash
# 验证药物检查功能
npx med-ghost validate output.json -v
```

---

### 添加新的病程模式

1. **收集病程数据**
   - 疾病的典型发展过程
   - 按天数或阶段描述症状变化
   - 了解可能的并发症

2. **编辑 common-patterns.json**
```json
{
  "id": "PAT006",
  "disease": "急性咽炎",
  "typicalProgression": [
    "第1天: 咽部干燥、灼热感",
    "第2-3天: 咽痛加剧，吞咽困难，可有发热",
    "第4-5天: 症状开始缓解",
    "第7天: 大部分患者痊愈"
  ],
  "complications": ["急性扁桃体炎", "急性喉炎"],
  "duration": "5-7天",
  "notes": "病毒性感染为主，抗生素仅适用于细菌感染"
}
```

---

## 更新知识库

### 版本管理

知识库文件包含版本信息：
```json
{
  "version": "1.0.0",
  "lastUpdated": "2026-03-24",
  "description": "知识库说明"
}
```

**版本策略：**

| 版本号 | 说明 | 使用场景 |
|--------|------|----------|
| x.0.0 | 大版本更新 | 结构性变更、大量规则添加 |
| x.y.0 | 中版本更新 | 新增疾病/药物模块 |
| x.y.z | 小版本更新 | 规则修正、描述优化 |

### 更新流程

1. **备份现有知识库**
```bash
cp knowledge/diagnosis-rules.json knowledge/diagnosis-rules.json.bak
cp knowledge/medication-guide.json knowledge/medication-guide.json.bak
cp knowledge/common-patterns.json knowledge/common-patterns.json.bak
```

2. **修改知识库文件**
- 编辑相应的 JSON 文件
- 确保 JSON 格式正确

3. **测试更新**
```bash
# 验证 JSON 格式
node -e "JSON.parse(require('fs').readFileSync('./knowledge/diagnosis-rules.json')); console.log('Valid');"

# 测试规则加载
npx med-ghost validate tests/valid_input.json
```

4. **提交更新**
```bash
git add knowledge/*.json
git commit -m "Update knowledge: add new disease rules"
```

---

### 批量更新

对于大量规则更新，可以使用脚本：

```typescript
// scripts/update-knowledge.ts
import fs from 'fs';

const knowledgeDir = './knowledge';

// 批量添加疾病
const newDiseases = [
  {
    id: 'D021',
    name: '带状疱疹',
    icd10: 'B02.900',
    symptoms: ['单侧皮肤成簇水泡', '灼热感', '剧烈疼痛'],
    // ...
  }
  // ... 更多疾病
];

const rulesFile = `${knowledgeDir}/diagnosis-rules.json`;
const rules = JSON.parse(fs.readFileSync(rulesFile, 'utf-8'));
rules.diseases.push(...newDiseases);
fs.writeFileSync(rulesFile, JSON.stringify(rules, null, 2), 'utf-8');

console.log(`成功添加 ${newDiseases.length} 条疾病规则`);
```

---

## 知识库扩展

### 自定义知识库目录

可以创建自定义知识库目录：

```bash
mkdir -p knowledge/custom
cp knowledge/diagnosis-rules.json knowledge/custom/
```

修改代码加载自定义目录：
```typescript
const kb = new KnowledgeBase('./knowledge/custom');
```

### 外部知识源

知识库可以扩展为从外部源加载：

```typescript
export class ExtendedKnowledgeBase extends KnowledgeBase {
  async loadExternalSources() {
    // 从 API 加载
    const response = await fetch('https://api.example.com/medical-rules');
    const data = await response.json();
    // 处理外部数据
  }
}
```

### 知识库更新机制

可以实现自动更新：

```typescript
export class AutoUpdatingKnowledgeBase {
  private updateInterval: number = 24 * 60 * 60 * 1000; // 24小时

  async checkForUpdates() {
    const response = await fetch('https://api.example.com/knowledge/version');
    const remoteVersion = await response.json();

    if (remoteVersion > localVersion) {
      await this.downloadAndInstallUpdates();
    }
  }

  setInterval(this.checkForUpdates, this.updateInterval);
}
```

---

## 常见问题

### Q1: 知识库文件损坏如何恢复？

**A:** 恢复备份文件：
```bash
cp knowledge/diagnosis-rules.json.bak knowledge/diagnosis-rules.json
```

如无备份，重新生成默认知识库结构。

---

### Q2: 如何添加多语言支持？

**A:** 创建语言特定的 JSON 文件：
```
knowledge/
├── diagnosis-rules.json        # 中文
├── diagnosis-rules.en.json     # 英文
└── diagnosis-rules.ja.json     # 日文
```

---

### Q3: 知识库太大影响性能怎么办？

**A:** 优化方案：

1. **按需加载**
```typescript
const kb = new KnowledgeBase('./knowledge');
// 只加载需要的模块
const rules = kb.getDiagnosisRules(); // 而不是一次加载全部
```

2. **数据库存储**
```typescript
// 将知识库存入 SQLite
const db = new SQLiteKnowledgeDB('./knowledge.db');
const rules = await db.getDiseasesBySymptom('头痛');
```

3. **缓存机制**
```typescript
const cache = new Map<string, any>();
function getCachedRules() {
  if (!cache.has('rules')) {
    cache.set('rules', loadRules());
  }
  return cache.get('rules');
}
```

---

## 贡献指南

欢迎为知识库贡献内容：

1. Fork 项目
2. 在 `knowledge/` 目录添加或修改规则
3. 确保 JSON 格式正确
4. 运行测试验证
5. 提交 Pull Request

---

## 相关文件

- `knowledge/base.ts` - 知识库加载和查询模块
- `rules/validator.ts` - 规则校验模块
- `generate/core.ts` - 病历生成核心模块
- `tests/knowledge.test.ts` - 知识库测试文件

---

## 历史记录

| 版本 | 日期 | 变更内容 |
|------|------|----------|
| 1.0.0 | 2026-03-24 | 初始版本，包含20种疾病规则、6种药物指南、10种病程模式 |
