import React, { useState } from 'react';
import { Upload, FileText, Download, RefreshCw, CheckCircle, AlertCircle, XCircle, Wrench, Activity, Info } from 'lucide-react';

// 定义接口
interface PatientData {
  patientId: string;
  patientName: string;
  age: number;
  gender: '男' | '女';
  chiefComplaint: string;
  historyOfPresentIllness: string;
  checkResults: Record<string, any>;
}

interface GeneratedRecord {
  recordId: string;
  patientId: string;
  recordType: string;
  content: string;
  timestamp: string;
  metadata: {
    version: string;
    generator: 'ai' | 'simulator';
  };
}

interface ValidationIssue {
  id: string;
  type: 'error' | 'warning' | 'info';
  category: 'timeline' | 'medication' | 'diagnosis' | 'format' | 'logic';
  message: string;
  location?: string;
  suggestedFix?: string;
  section?: string;
}

interface ValidationNonexistent {
  isValid: boolean;
  score: number;
  issues: ValidationIssue[];
  passedChecks: number;
  failedChecks: number;
}

// 模拟校验函数
function simulateValidation(record: GeneratedRecord, patientData: PatientData): ValidationNonexistent {
  const issues: ValidationIssue[] = [];
  let score = 100;

  // 时间线检查
  if (!record.content.includes('第1天') && !record.content.includes('入院')) {
    issues.push({
      id: 'TL001',
      type: 'warning',
      category: 'timeline',
      message: '时间线记录不够详细，建议补充症状发展过程',
      location: '病程演化',
      suggestedFix: '补充症状从出现到就诊的时间线描述'
    });
    score -= 10;
  }

  // 检查诊断与症状匹配
  const chiefComplaint = patientData.chiefComplaint.toLowerCase();
  const contentLower = record.content.toLowerCase();
  if (chiefComplaint && !contentLower.includes(chiefComplaint)) {
    issues.push({
      id: 'DIA001',
      type: 'warning',
      category: 'diagnosis',
      message: '病历内容与主诉匹配度较低',
      location: '诊断分析',
      suggestedFix: '在诊断分析中更明确地关联主诉'
    });
    score -= 10;
  }

  // 逻辑检查 - 年龄相关
  if (patientData.age < 14) {
    issues.push({
      id: 'LOG001',
      type: 'info',
      category: 'logic',
      message: '患者为儿童，建议关注儿童常见病',
      location: '患者信息',
      suggestedFix: '在诊断分析中考虑儿童特有疾病'
    });
  }

  if (patientData.age >= 65) {
    issues.push({
      id: 'LOG002',
      type: 'info',
      category: 'logic',
      message: '患者为老年人，建议关注老年常见病',
      location: '患者信息',
      suggestedFix: '在诊断分析中考虑老年患者特点'
    });
  }

  // 检查生命体征异常（从checkResults中）
  const checkResults = patientData.checkResults;
  if (checkResults) {
    for (const [key, value] of Object.entries(checkResults)) {
      const lowerKey = key.toLowerCase();

      // 简单异常检测
      if (typeof value === 'number') {
        if ((lowerKey.includes('体温') || lowerKey.includes('温度')) && (value < 35 || value > 38)) {
          issues.push({
            id: 'LOG003',
            type: 'warning',
            category: 'logic',
            message: `体温异常: ${value}°C`,
            location: `检查结果.${key}`,
            suggestedFix: '建议复查体温，观察趋势变化'
          });
          score -= 5;
        }

        if ((lowerKey.includes('心率') || lowerKey.includes('脉搏')) && (value < 50 || value > 120)) {
          issues.push({
            id: 'LOG004',
            type: 'warning',
            category: 'logic',
            message: `心率异常: ${value} 次/分`,
            location: `检查结果.${key}`,
            suggestedFix: '建议心电图检查，排除心律失常'
          });
          score -= 5;
        }

        if (lowerKey.includes('血压')) {
          const systolic = lowerKey.includes('收缩压') || lowerKey.includes('高压') ? value : null;
          if (systolic && (systolic < 90 || systolic > 180)) {
            issues.push({
              id: 'LOG005',
              type: 'warning',
              category: 'logic',
              message: `收缩压异常: ${systolic} mmHg`,
              location: `检查结果.${key}`,
              suggestedFix: '建议进一步心血管评估'
            });
            score -= 5;
          }
        }
      }
    }
  }

  return {
    isValid: score >= 80,
    score: Math.max(0, score),
    issues,
    passedChecks: 0,
    failedChecks: issues.length
  };
}

// 主组件
export default function App() {
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [generatedRecord, setGeneratedRecord] = useState<GeneratedRecord | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [template, setTemplate] = useState<string>('default');
  const [validationResult, setValidationResult] = useState<ValidationNonexistent | null>(null);
  const [autoValidate, setAutoValidate] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'error' | 'warning' | 'info'>('all');

  // 模拟文件上传处理
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  // 处理文件内容
  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);
        setPatientData({
          patientId: data.patientId || 'P' + Date.now(),
          patientName: data.patientName || '未知',
          age: data.age || 0,
          gender: data.gender || '男',
          chiefComplaint: data.chiefComplaint || '',
          historyOfPresentIllness: data.historyOfPresentIllness || '',
          checkResults: data.checkResults || {}
        });
      } catch (error) {
        console.error('文件解析失败:', error);
        alert('文件格式错误，请上传有效的 JSON 文件');
      }
    };
    reader.readAsText(file);
  };

  // 模拟病历生成
  const handleGenerate = async () => {
    if (!patientData) {
      alert('请先上传患者数据');
      return;
    }

    setIsGenerating(true);

    // 模拟 API 调用延迟
    await new Promise(resolve => setTimeout(resolve, 1500));

    const mockRecord: GeneratedRecord = {
      recordId: 'R' + Date.now(),
      patientId: patientData.patientId,
      recordType: template === 'default' ? '入院记录' : template === 'followup' ? '病程记录' : '出院记录',
      content: generateMockContent(patientData, template),
      timestamp: new Date().toISOString(),
      metadata: {
        version: '0.1.0',
        generator: 'simulator'
      }
    };

    setGeneratedRecord(mockRecord);

    if (autoValidate) {
      const validation = simulateValidation(mockRecord, patientData);
      setValidationResult(validation);
    }

    setIsGenerating(false);
  };

  // 手动触发校验
  const handleValidate = () => {
    if (generatedRecord && patientData) {
      const validation = simulateValidation(generatedRecord, patientData);
      setValidationResult(validation);
    }
  };

  // 一键修复
  const handleAutoFix = () => {
    if (!generatedRecord) return;

    const fixedContent = fixIssues(generatedRecord.content, validationResult?.issues || []);
    setGeneratedRecord({
      ...generatedRecord,
      content: fixedContent
    });

    // 修复后重新校验
    if (patientData) {
      const newValidation = simulateValidation(
        { ...generatedRecord, content: fixedContent },
        patientData
      );
      setValidationResult(newValidation);
    }
  };

  // 修复函数
  const fixIssues = (content: string, issues: ValidationIssue[]): string => {
    let fixed = content;

    // 根据建议修复内容
    for (const issue of issues) {
      if (issue.suggestedFix) {
        switch (issue.id) {
          case 'TL001':
            // 补充时间线
            if (!fixed.includes('病程演化')) {
              fixed += '\n\n## 病程演化记录\n- 入院第1天: 患者因主诉入院，完善相关检查\n- 入院第2天: 病情平稳，继续观察';
            }
            break;
          case 'DIA001':
            // 增强主诉关联
            if (patientData?.chiefComplaint && !fixed.includes(patientData.chiefComplaint.substring(0, 5))) {
              fixed = fixed.replace('初步诊断', `初步诊断\n- 与主诉"${patientData.chiefComplaint.substring(0, 10)}"相关分析`);
            }
            break;
          case 'LOG001':
            // 添加儿童注意事项
            fixed += '\n\n## 特殊关注\n- 患者为儿童，治疗方案考虑儿童用药剂量';
            break;
          case 'LOG002':
            // 添加老年注意事项
            fixed += '\n\n## 特殊关注\n- 患者为老年人，治疗方案考虑老年患者特点';
            break;
        }
      }
    }

    return fixed;
  };

  // 过滤问题
  const filteredIssues = validationResult?.issues.filter(issue => {
    if (filterSeverity === 'all') return true;
    return issue.type === filterSeverity;
  }) || [];

  // 生成模拟病历内容
  const generateMockContent = (data: PatientData, templateName: string): string => {
    const currentDate = new Date().toLocaleDateString('zh-CN');
    const templateType = templateName === 'default' ? '入院记录' : templateName === 'followup' ? '病程记录' : '出院记录';

    return `患者姓名：${data.patientName}
年龄：${data.age}岁
性别：${data.gender}
住院号：${data.patientId}
记录时间：${currentDate}

[${templateType}]

一、一般情况
  ${data.patientName}，${data.age}岁，${data.gender}，因"${data.chiefComplaint || '主诉不详'}"入院。

二、现病史
  ${data.historyOfPresentIllness || '患者自述近期有相关症状，具体细节详见检查报告。'}

三、辅助检查
  ${Object.entries(data.checkResults).length > 0
    ? JSON.stringify(data.checkResults, null, 2)
    : '暂无检查结果'}

四、初步诊断
  待完善

五、诊疗计划
  1. 完善相关检查
  2. 对症支持治疗
  3. 密切观察病情变化

记录医生：AI Ghost Writer
记录时间：${currentDate}
`;
  };

  // 更新内容
  const handleContentChange = (newContent: string) => {
    if (generatedRecord) {
      setGeneratedRecord({
        ...generatedRecord,
        content: newContent
      });
      if (autoValidate && patientData) {
        const validation = simulateValidation({ ...generatedRecord, content: newContent }, patientData);
        setValidationResult(validation);
      }
    }
  };

  // 下载功能
  const handleDownload = () => {
    if (!generatedRecord) return;

    const blob = new Blob([generatedRecord.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `record_${generatedRecord.recordId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // 清除状态
  const handleReset = () => {
    setFile(null);
    setPatientData(null);
    setGeneratedRecord(null);
    setValidationResult(null);
  };

  // 渲染严重程度图标
  const renderSeverityIcon = (type: 'error' | 'warning' | 'info') => {
    switch (type) {
      case 'error':
        return <XCircle className="h-5 w-5 text-red-600 mr-3" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-600 mr-3" />;
      case 'info':
        return <Info className="h-5 w-5 text-blue-600 mr-3" />;
      default:
        return <CheckCircle className="h-5 w-5 text-green-600 mr-3" />;
    }
  };

  // 渲染分类图标
  const renderCategoryIcon = (category: string) => {
    switch (category) {
      case 'timeline':
        return <Activity className="h-4 w-4 text-gray-400 mr-1" />;
      case 'medication':
        return <FileText className="h-4 w-4 text-gray-400 mr-1" />;
      case 'diagnosis':
        return <Activity className="h-4 w-4 text-gray-400 mr-1" />;
      case 'logic':
        return <CheckCircle className="h-4 w-4 text-gray-400 mr-1" />;
      default:
        return <Info className="h-4 w-4 text-gray-400 mr-1" />;
    }
  };

  // 渲染规则配置
  const renderRuleConfig = () => {
    const rules = [
      { id: 'TL001', name: '时间线记录检查', category: 'timeline', enabled: true },
      { id: 'TL002', name: '记录日期与出生日期检查', category: 'timeline', enabled: true },
      { id: 'TL003', name: '入院/出院日期检查', category: 'timeline', enabled: true },
      { id: 'TL004', name: '症状演变检查', category: 'timeline', enabled: true },
      { id: 'MED001', name: '药物禁忌症检查', category: 'medication', enabled: true },
      { id: 'MED002', name: '药物相互作用检查', category: 'medication', enabled: true },
      { id: 'MED003', name: '药物剂量检查', category: 'medication', enabled: true },
      { id: 'DIA001', name: '诊断症状匹配检查', category: 'diagnosis', enabled: true },
      { id: 'DIA002', name: '必要检查补充检查', category: 'diagnosis', enabled: true },
      { id: 'LOG001', name: '儿童用药风险检查', category: 'logic', enabled: true },
      { id: 'LOG002', name: '老年患者药物调整提示', category: 'logic', enabled: true },
      { id: 'LOG003', name: '性别疾病匹配检查', category: 'logic', enabled: true },
    ];

    return (
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">校验规则配置</h2>
          <button className="text-sm text-primary-600 hover:text-primary-700">
            保存配置
          </button>
        </div>
        <div className="space-y-3">
          {rules.map(rule => (
            <div key={rule.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <div className="font-medium text-sm text-gray-900">
                  {rule.id} - {rule.name}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  分类: {rule.category}
                </div>
              </div>
              <button
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  rule.enabled ? 'bg-green-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    rule.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <FileText className="h-8 w-8 text-primary-600" />
              <span className="ml-2 text-xl font-bold text-gray-900">病历Ghost Writer</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500">AI辅助病历生成系统</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 上传区域 */}
        {!patientData ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <Upload className="h-16 w-16 mx-auto text-gray-400 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">上传患者数据</h2>
            <p className="text-gray-600 mb-6">请上传包含患者信息的 JSON 文件</p>

            <div className="max-w-md mx-auto">
              <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="h-10 w-10 mb-3 text-gray-400" />
                  <p className="mb-2 text-sm text-gray-700">
                    <span className="font-semibold">点击上传</span> 或拖拽文件
                  </p>
                  <p className="text-xs text-gray-500">JSON 文件</p>
                </div>
                <input
                  type="file"
                  className="hidden"
                  accept=".json"
                  onChange={handleFileSelect}
                />
              </label>
            </div>

            <div className="mt-6 text-left text-sm text-gray-600 bg-gray-50 p-4 rounded">
              <h3 className="font-semibold mb-2">示例 JSON 格式：</h3>
              <pre className="bg-gray-100 p-3 rounded overflow-x-auto text-xs">
{`{
  "patientId": "P123456",
  "patientName": "张三",
  "age": 45,
  "gender": "男",
  "chiefComplaint": "咳嗽咳血3天",
  "historyOfPresentIllness": "患者3天前无明显诱因出现咳嗽，伴少量咯血...",
  "checkResults": {
    "体温": 38.5,
    "心率": 95,
    "血常规": "白细胞升高"
  }
}`}
              </pre>
            </div>
          </div>
        ) : (
          <>
            {/* 患者信息卡片 */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-bold text-gray-900">患者信息</h2>
                <button
                  onClick={handleReset}
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  选择其他患者
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <span className="text-sm text-gray-500">患者ID</span>
                  <p className="font-medium">{patientData.patientId}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">姓名</span>
                  <p className="font-medium">{patientData.patientName}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">年龄/性别</span>
                  <p className="font-medium">{patientData.age}岁 / {patientData.gender}</p>
                </div>
                <div>
                  <span className="text-sm text-gray-500">主诉</span>
                  <p className="font-medium text-sm">{patientData.chiefComplaint}</p>
                </div>
              </div>
            </div>

            {/* 生成区域 */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">生成设置</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    模板选择
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {['default', 'followup', 'discharge'].map((t) => (
                      <button
                        key={t}
                        onClick={() => setTemplate(t)}
                        className={`p-3 rounded-lg border ${
                          template === t
                            ? 'border-primary-600 bg-primary-50 text-primary-700'
                            : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {t === 'default' ? '入院记录' : t === 'followup' ? '病程记录' : '出院记录'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-gray-600">生成后自动校验</span>
                    <button
                      onClick={() => setAutoValidate(!autoValidate)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        autoValidate ? 'bg-primary-600' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          autoValidate ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  <button
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    className={`flex items-center px-6 py-2 rounded-lg font-medium transition ${
                      isGenerating
                        ? 'bg-gray-400 cursor-not-allowed'
                        : 'bg-primary-600 hover:bg-primary-700 text-white'
                    }`}
                  >
                    {isGenerating ? (
                      <>
                        <RefreshCw className="animate-spin h-5 w-5 mr-2" />
                        生成中...
                      </>
                    ) : (
                      <>
                        <FileText className="h-5 w-5 mr-2" />
                        生成病历
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* 生成结果 */}
            {generatedRecord && (
              <>
                {/* 校验状态栏 */}
                {validationResult && (
                  <div className="bg-white rounded-lg shadow p-6 mb-6 border-l-4 border-primary-500">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xl font-bold text-gray-900">校验结果</h2>
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm text-gray-600">严重程度:</span>
                          <select
                            value={filterSeverity}
                            onChange={(e) => setFilterSeverity(e.target.value as any)}
                            className="text-sm border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500"
                          >
                            <option value="all">全部</option>
                            <option value="error">错误</option>
                            <option value="warning">警告</option>
                            <option value="info">提示</option>
                          </select>
                        </div>
                        <button
                          onClick={handleValidate}
                          disabled={isGenerating}
                          className="px-3 py-1 text-sm rounded-lg border border-gray-300 hover:bg-gray-50"
                        >
                          重新校验
                        </button>
                        <button
                          onClick={handleAutoFix}
                          disabled={filteredIssues.length === 0 || isGenerating}
                          className="flex items-center px-3 py-1 text-sm rounded-lg bg-green-600 hover:bg-green-700 text-white disabled:bg-gray-300 disabled:cursor-not-allowed"
                        >
                          <Wrench className="h-4 w-4 mr-1" />
                          一键修复 ({filteredIssues.length})
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{validationResult.score}</div>
                    <div className="text-sm text-gray-600">得分</div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{filteredIssues.filter(i => i.type === 'info').length}</div>
                    <div className="text-sm text-gray-600">提示 (Info)</div>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-yellow-600">{filteredIssues.filter(i => i.type === 'warning').length}</div>
                    <div className="text-sm text-gray-600">警告 (Warning)</div>
                  </div>
                </div>

                    {filteredIssues.length > 0 ? (
                      <div className="space-y-2">
                        {filteredIssues.map((issue, index) => (
                          <div
                            key={index}
                            className={`flex items-start p-4 rounded-lg border ${
                              issue.type === 'error'
                                ? 'bg-red-50 border-red-200'
                                : issue.type === 'warning'
                                ? 'bg-yellow-50 border-yellow-200'
                                : 'bg-blue-50 border-blue-200'
                            }`}
                          >
                            {renderSeverityIcon(issue.type)}
                            <div className="flex-1">
                              <div className="flex items-center mb-1">
                                <span className={`text-sm font-medium ${
                                  issue.type === 'error' ? 'text-red-800' :
                                  issue.type === 'warning' ? 'text-yellow-800' : 'text-blue-800'
                                }`}>
                                  {issue.message}
                                </span>
                              </div>
                              <div className="flex items-center text-xs text-gray-600 mb-1">
                                {renderCategoryIcon(issue.category)}
                                <span className="mr-3">规则代码: {issue.id}</span>
                                <span>位置: {issue.location || '通用'}</span>
                              </div>
                              {issue.suggestedFix && (
                                <div className="bg-white/80 p-2 rounded text-xs text-gray-700 border border-gray-200">
                                  <span className="font-semibold mr-1">修复建议:</span>
                                  {issue.suggestedFix}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-4 text-gray-500">
                        <CheckCircle className="h-8 w-8 mx-auto text-green-500 mb-2" />
                        未发现需要修复的问题
                      </div>
                    )}

                    {/* 校验规则配置 */}
                    {generatedRecord && (
                      <div className="mt-6">
                        {renderRuleConfig()}
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-white rounded-lg shadow p-6 mb-6">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-gray-900">生成结果</h2>
                    <div className="flex space-x-2">
                      <span className="text-sm text-gray-500">
                        记录ID: {generatedRecord.recordId}
                      </span>
                      <button
                        onClick={handleDownload}
                        className="flex items-center px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        下载
                      </button>
                    </div>
                  </div>

                  {/* 标签页 */}
                  <div className="border-b border-gray-200 mb-4">
                    <nav className="-mb-px flex space-x-8">
                      <button
                        onClick={() => setValidationResult?.isValid}
                        className={`
                          py-4 px-1 border-b-2 font-medium text-sm
                        `}
                      >
                        编辑模式
                      </button>
                      <button
                        className="border-transparent text-gray-500 hover:text-gray-700 border-b-2 py-4 px-1 font-medium text-sm"
                      >
                        预览模式
                      </button>
                    </nav>
                  </div>

                  {/* 内容区域 */}
                  <textarea
                    value={generatedRecord.content}
                    onChange={(e) => handleContentChange(e.target.value)}
                    className="w-full h-96 p-4 border border-gray-300 rounded-lg font-mono text-sm focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
              </>
            )}
          </>
        )}
      </main>

      {/* 底部 */}
      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-center text-sm text-gray-500">
            病历Ghost Writer v0.1.0 | AI辅助病历生成系统
          </p>
        </div>
      </footer>
    </div>
  );
}
