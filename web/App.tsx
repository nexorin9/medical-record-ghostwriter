import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileText, Save, Download, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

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
  code: string;
  message: string;
  severity: 'warning' | 'error' | 'info';
  field: string;
}

// 主组件
export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [generatedRecord, setGeneratedRecord] = useState<GeneratedRecord | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [template, setTemplate] = useState<string>('default');
  const [validationIssues, setValidationIssues] = useState<ValidationIssue[]>([]);
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');

  // 模拟文件上传处理
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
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
      recordType: template,
      content: generateMockContent(patientData, template),
      timestamp: new Date().toISOString(),
      metadata: {
        version: '0.1.0',
        generator: 'simulator'
      }
    };

    setGeneratedRecord(mockRecord);
    setValidationIssues([
      { code: 'DIA001', message: '诊断与症状匹配度良好', severity: 'info', field: 'diagnosis' },
      { code: 'TL001', message: '时间线逻辑合理', severity: 'info', field: 'timeline' },
      { code: 'MED001', message: '未发现明显药物相互作用', severity: 'info', field: 'medication' }
    ]);

    setIsGenerating(false);
  };

  // 生成模拟病历内容
  const generateMockContent = (data: PatientData, templateName: string): string => {
    const currentDate = new Date().toLocaleDateString('zh-CN');
    return `患者姓名：${data.patientName}
年龄：${data.age}岁
性别：${data.gender}
住院号：${data.patientId}
记录时间：${currentDate}

[${templateName === 'default' ? '入院记录' : templateName === 'followup' ? '病程记录' : '出院记录'}]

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
    setValidationIssues([]);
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
    "blood_test": "白细胞升高",
    "chest_xray": "右肺下叶阴影"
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
                  <div className="text-sm text-gray-600">
                    {file ? `已上传: ${file.name}` : '未选择文件'}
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
                        onClick={() => setActiveTab('edit')}
                        className={`${
                          activeTab === 'edit'
                            ? 'border-primary-500 text-primary-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700'
                        } py-4 px-1 border-b-2 font-medium text-sm`}
                      >
                        编辑模式
                      </button>
                      <button
                        onClick={() => setActiveTab('preview')}
                        className={`${
                          activeTab === 'preview'
                            ? 'border-primary-500 text-primary-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700'
                        } py-4 px-1 border-b-2 font-medium text-sm`}
                      >
                        预览模式
                      </button>
                    </nav>
                  </div>

                  {/* 校验结果 */}
                  {validationIssues.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-sm font-medium text-gray-700 mb-2">校验结果</h3>
                      <div className="grid gap-2">
                        {validationIssues.map((issue, index) => (
                          <div
                            key={index}
                            className={`flex items-center p-3 rounded-lg ${
                              issue.severity === 'error'
                                ? 'bg-red-50 border border-red-200'
                                : issue.severity === 'warning'
                                ? 'bg-yellow-50 border border-yellow-200'
                                : 'bg-blue-50 border border-blue-200'
                            }`}
                          >
                            {issue.severity === 'error' ? (
                              <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
                            ) : issue.severity === 'warning' ? (
                              <AlertCircle className="h-5 w-5 text-yellow-600 mr-3" />
                            ) : (
                              <CheckCircle className="h-5 w-5 text-blue-600 mr-3" />
                            )}
                            <div className="flex-1">
                              <p className="text-sm font-medium">{issue.message}</p>
                              <p className="text-xs text-gray-500 mt-1">
                                规则代码: {issue.code} | 字段: {issue.field}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 内容区域 */}
                  {activeTab === 'edit' ? (
                    <textarea
                      value={generatedRecord.content}
                      onChange={(e) => handleContentChange(e.target.value)}
                      className="w-full h-96 p-4 border border-gray-300 rounded-lg font-mono text-sm focus:ring-primary-500 focus:border-primary-500"
                    />
                  ) : (
                    <div className="w-full h-96 p-6 border border-gray-300 rounded-lg overflow-auto bg-white">
                      <pre className="whitespace-pre-wrap font-sans text-sm text-gray-800">
                        {generatedRecord.content}
                      </pre>
                    </div>
                  )}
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
