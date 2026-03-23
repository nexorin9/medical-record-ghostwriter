# 测试文档

## 目录

- [快速开始](#快速开始)
- [测试结构](#测试结构)
- [运行测试](#运行测试)
- [测试覆盖](#测试覆盖)
- [编写新测试](#编写新测试)
- [CI/CD 集成](#cicd集成)

## 快速开始

### 安装依赖

```bash
npm install
```

### 运行所有测试

```bash
npm test
```

### 运行测试并生成覆盖率报告

```bash
npm test -- --coverage
```

## 测试结构

```
tests/
├── unit/              # 单元测试
│   ├── cli.test.ts    # CLI 模块测试
│   ├── core.test.ts   # 核心生成逻辑测试
│   ├── processor.test.ts  # 数据处理器测试
│   └── simulator.test.ts  # 模拟生成器测试
├── e2e/               # 端到端测试
│   └── workflow.test.ts  # 完整工作流测试
└── utils.ts           # 测试工具和模拟数据
```

### 单元测试 (unit/)

单元测试针对单个模块/函数进行测试，验证其功能正确性。

#### 测试文件说明

| 文件 | 测试内容 |
|------|---------|
| `cli.test.ts` | CLI 命令框架、命令注册、参数解析 |
| `core.test.ts` | 病历生成核心逻辑、检查结果解析、症状演化推断 |
| `processor.test.ts` | 数据读取（JSON/CSV/HIS/EMR）、数据清洗、验证、标准化 |
| `simulator.test.ts` | 模拟生成器、症状演化模式、医学逻辑校验 |

### 端到端测试 (e2e/)

端到端测试验证完整的业务流程。

#### 测试文件说明

| 文件 | 测试内容 |
|------|---------|
| `workflow.test.ts` | 从原始数据到最终记录的完整流程 |

## 运行测试

### 运行所有单元测试

```bash
npm test
```

### 运行特定测试文件

```bash
# 运行 CLI 测试
npm test -- cli.test.ts

# 运行核心逻辑测试
npm test -- core.test.ts

# 运行处理器测试
npm test -- processor.test.ts

# 运行模拟器测试
npm test -- simulator.test.ts
```

### 运行 E2E 测试

```bash
# 运行所有 E2E 测试
npm test -- tests/e2e/workflow.test.ts

# 或使用 glob
npm test -- tests/e2e/**/*.test.ts
```

### 运行测试并watch

```bash
npm test -- --watch
```

### 生成覆盖率报告

```bash
# 生成 HTML 报告
npm test -- --coverage

# 生成 JSON 报告
npm test -- --coverage --coverageProvider=v8 --coverageReporters=json
```

## 测试覆盖

### 当前覆盖率目标

- 核心生成逻辑: **> 80%**
- 数据处理器: **> 85%**
- 模拟生成器: **> 75%**
- CLI 模块: **> 70%**

### 查看覆盖率报告

```bash
npm run test:coverage
```

覆盖率报告位于 `coverage/` 目录。

## 编写新测试

### 单元测试模板

```typescript
import { describe, it, expect, beforeEach } from 'vitest';

describe('Module Name', () => {
  let module: any;

  beforeEach(async () => {
    module = await import('../../path/to/module.js');
  });

  it('should do something', () => {
    // Arrange
    const input = { /* ... */ };

    // Act
    const result = module.functionUnderTest(input);

    // Assert
    expect(result).toBe(expected);
  });

  it('should handle edge cases', () => {
    const result = module.functionUnderTest(null);
    expect(result).toBeUndefined();
  });
});
```

### E2E 测试模板

```typescript
import { describe, it, expect, beforeEach } from 'vitest';

describe('E2E: Complete Workflow', () => {
  let module: any;

  beforeEach(async () => {
    module = await import('../../path/to/module.js');
  });

  it('should complete full workflow', async () => {
    // Step 1: Load data
    const data = loadTestData();

    // Step 2: Process data
    const processed = module.process(data);

    // Step 3: Generate output
    const result = module.generate(processed);

    // Step 4: Verify output
    expect(result.success).toBe(true);
    expect(result.output).toBeDefined();
  });
});
```

### 使用模拟数据

```typescript
import { TestDataGenerator } from '../utils';

it('should handle large datasets', () => {
  const patients = TestDataGenerator.generateLargeDataset(100);
  expect(patients.length).toBe(100);
});
```

## CI/CD 集成

### GitHub Actions 配置

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
      - name: Install dependencies
        run: npm ci
      - name: Run tests
        run: npm test -- --coverage
      - name: Upload coverage
        uses: actions/upload-artifact@v3
        with:
          name: coverage
          path: coverage/
```

### 环境变量

测试可以使用以下环境变量：

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `TEST_VERBOSE` | 启用详细日志 | `false` |
| `TEST_TIMEOUT` | 测试超时（毫秒） | `5000` |

### 模式测试

```bash
# 使用 mock 模式测试（不需要真实 API）
TEST_MODE=mock npm test

# 生成测试数据
TEST_SEED=123 npm test
```

## 最佳实践

1. **测试命名**: 使用描述性名称，说明测试的场景和预期行为
2. **断言明确**: 每个测试应有明确的断言
3. **测试独立**: 测试之间不应有依赖
4. **使用模拟**: 外部依赖应使用模拟对象
5. **覆盖率目标**: 新增代码应达到 80%+ 覆盖率

## 故障排除

### 测试超时

```bash
# 增加超时时间
npm test -- --testTimeout=30000
```

### 内存不足

```bash
# 增加 Node.js 内存限制
NODE_OPTIONS="--max-old-space-size=4096" npm test
```

### TypeScript 编译错误

```bash
# 清理并重新编译
npm run clean
npm install
npm test
```
