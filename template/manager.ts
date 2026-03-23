/**
 * 模板加载和管理模块
 * 提供模板的加载、缓存、选择和管理功能
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

import { TemplateEngine, templates as rawTemplates } from '../template/engine.js';
import {
  ALL_DEPARTMENT_TEMPLATES,
  getTemplateList,
  getTemplatesByDepartment,
  MedicalRecord,
  ValidationReminder,
} from '../types/medical-records.js';
import { MedicalRecordGenerationRequest, ValidationReminder } from '../types/medical-records.js';

// 获取当前模块的目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 模板类型定义
export interface TemplateMetadata {
  id: string;
  name: string;
  department: string;
  category: string;
  description?: string;
  tags: string[];
}

// 模板管理器类
export class TemplateManager {
  private templateEngine: TemplateEngine;
  private cachedTemplates: Map<string, MedicalRecord | string> = new Map();
  private templateCacheDir: string;

  constructor(cacheDir: string = 'tmp') {
    this.templateEngine = new TemplateEngine();
    this.templateCacheDir = path.resolve(__dirname, '..', cacheDir);
  }

  /**
   * 初始化模板管理器
   */
  async initialize(): Promise<void> {
    // 确保缓存目录存在
    if (!fs.existsSync(this.templateCacheDir)) {
      fs.mkdirSync(this.templateCacheDir, { recursive: true });
    }
  }

  /**
   * 从内置模板获取模板
   */
  getBuiltinTemplate(templateId: string): MedicalRecord | undefined {
    const templates = getTemplateList();
    const template = templates.find(t => t.name === templateId);
    return template?.template;
  }

  /**
   * 获取所有内置模板元数据
   */
  getBuiltinTemplateMetadata(): TemplateMetadata[] {
    return getTemplateList().map((t, index) => ({
      id: `builtin-${index}`,
      name: t.name,
      department: t.department,
      category: t.category,
      tags: [t.department, t.category, '内置'],
    }));
  }

  /**
   * 从文件加载模板
   */
  loadTemplateFromFile(filePath: string): MedicalRecord | string {
    const absolutePath = path.resolve(filePath);

    if (!fs.existsSync(absolutePath)) {
      throw new Error(`模板文件不存在: ${absolutePath}`);
    }

    const content = fs.readFileSync(absolutePath, 'utf-8');
    const ext = path.extname(absolutePath).toLowerCase();

    if (ext === '.json') {
      return JSON.parse(content) as MedicalRecord;
    } else if (ext === '.md') {
      return this.parseMarkdownTemplate(content);
    } else if (ext === '.txt') {
      return content;
    } else {
      throw new Error(`不支持的模板文件类型: ${ext}`);
    }
  }

  /**
   * 解析Markdown格式的模板
   */
  private parseMarkdownTemplate(content: string): string {
    // 简单的Markdown解析，提取主要部分
    // 实际应用中可以使用markdown-it等库进行更复杂的解析
    return content;
  }

  /**
   * 加载模板（优先从缓存加载，然后从文件，最后使用内置模板）
   */
  loadTemplate(templateId: string): MedicalRecord | string {
    // 先检查缓存
    if (this.cachedTemplates.has(templateId)) {
      return this.cachedTemplates.get(templateId)!;
    }

    let template: MedicalRecord | string | undefined;

    // 尝试从内置模板获取
    template = this.getBuiltinTemplate(templateId);

    // 如果不存在，尝试从文件加载（后续扩展）
    // const filePath = path.join(this.templateCacheDir, `${templateId}.json`);
    // if (!template && fs.existsSync(filePath)) {
    //   template = this.loadTemplateFromFile(filePath);
    // }

    if (template) {
      this.cachedTemplates.set(templateId, template);
      return template;
    }

    throw new Error(`无法找到模板: ${templateId}`);
  }

  /**
   * 根据科室获取模板
   */
  getTemplatesByDepartment(department: string): TemplateMetadata[] {
    const metadata = this.getBuiltinTemplateMetadata();
    return metadata.filter(t => t.department === department);
  }

  /**
   * 获取所有支持的科室
   */
  getAvailableDepartments(): string[] {
    const departments = new Set<string>();
    this.getBuiltinTemplateMetadata().forEach(t => departments.add(t.department));
    return Array.from(departments);
  }

  /**
   * 渲染模板
   */
  renderTemplate(templateId: string, data: Record<string, any>): string {
    const template = this.loadTemplate(templateId);

    if (typeof template === 'string') {
      return this.templateEngine.render(template, data);
    } else {
      // 如果是完整的MedicalRecord对象，使用模板引擎生成
      return this.templateEngine.generateRecord(template);
    }
  }

  /**
   * 保存模板到文件
   */
  saveTemplate(templateId: string, content: MedicalRecord | string): void {
    const filePath = path.join(this.templateCacheDir, `${templateId}.json`);
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf-8');
  }

  /**
   * 删除模板
   */
  deleteTemplate(templateId: string): boolean {
    const filePath = path.join(this.templateCacheDir, `${templateId}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      this.cachedTemplates.delete(templateId);
      return true;
    }
    return false;
  }

  /**
   * 根据患者信息和需求生成病历
   */
  generateMedicalRecord(
    request: MedicalRecordGenerationRequest
  ): {
    record: MedicalRecord;
    reminders: ValidationReminder[];
  } {
    const { patientInfo, chiefComplaint, recordType, targetDepartment, templateStyle = '标准版' } = request;

    // 获取基础模板
    let baseTemplate: MedicalRecord;
    try {
      baseTemplate = this.getBestTemplate(targetDepartment, recordType);
    } catch (error) {
      // 如果找不到匹配的模板，使用默认模板
      baseTemplate = this.getBuiltinTemplate('社区获得性肺炎')!;
    }

    // 创建记录副本并填充数据
    const record = this.fillTemplate(baseTemplate, patientInfo, chiefComplaint, request);

    // 生成校验提醒
    const reminders = this.validateRecord(record);

    return { record, reminders };
  }

  /**
   * 获取最适合的模板
   */
  private getBestTemplate(department: string, recordType: string): MedicalRecord {
    const templates = this.getBuiltinTemplateMetadata();

    // 根据科室和记录类型筛选
    const candidates = templates.filter(
      t => t.department === department && (t.category.includes(recordType) || recordType === '入院记录')
    );

    if (candidates.length > 0) {
      return this.loadTemplate(candidates[0].name) as MedicalRecord;
    }

    // 如果找不到匹配的，返回该科室的第一个模板
    const departmentTemplates = templates.filter(t => t.department === department);
    if (departmentTemplates.length > 0) {
      return this.loadTemplate(departmentTemplates[0].name) as MedicalRecord;
    }

    // 如果还是找不到，返回内科的肺炎模板作为默认
    return this.loadTemplate('社区获得性肺炎') as MedicalRecord;
  }

  /**
   * 填充模板数据
   */
  private fillTemplate(
    template: MedicalRecord,
    patientInfo: any,
    chiefComplaint: string,
    request: any
  ): MedicalRecord {
    const record = { ...template };

    // 更新患者信息
    if (record.patientInfo) {
      record.patientInfo = {
        ...record.patientInfo,
        ...patientInfo,
      };
    }

    // 更新主诉
    if (record.chiefComplaint) {
      record.chiefComplaint = chiefComplaint;
    }

    // 更新记录ID和时间
    record.recordId = this.generateRecordId();
    record.recordDateTime = new Date().toISOString();

    return record;
  }

  /**
   * 生成记录ID
   */
  private generateRecordId(): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `REC-${timestamp}-${random}`;
  }

  /**
   * 验证生成的病历记录
   */
  private validateRecord(record: MedicalRecord): ValidationReminder[] {
    const reminders: ValidationReminder[] = [];
    const now = new Date();

    // 时间线验证
    if (record.visitInfo?.admissionDate) {
      const admissionDate = new Date(record.visitInfo.admissionDate);
      if (admissionDate > now) {
        reminders.push({
          type: 'warning',
          category: '时间线',
          message: '入院日期在未来',
          location: 'visitInfo.admissionDate',
        });
      }
    }

    // 格式验证
    if (record.recordType && !['入院记录', '病程记录', '出院记录', '手术记录', '会诊记录'].includes(record.recordType)) {
      reminders.push({
        type: 'error',
        category: '格式',
        message: `不支持的病历类型: ${record.recordType}`,
        location: 'recordType',
      });
    }

    // 主诉验证
    if (!record.chiefComplaint || record.chiefComplaint.length < 5) {
      reminders.push({
        type: 'warning',
        category: '格式',
        message: '主诉过短或为空',
        location: 'chiefComplaint',
        suggestedFix: '请补充详细的主诉描述（症状+持续时间）',
      });
    }

    return reminders;
  }

  /**
   * 清除缓存
   */
  clearCache(): void {
    this.cachedTemplates.clear();
  }

  /**
   * 获取缓存统计信息
   */
  getCacheInfo(): {
    size: number;
    templates: string[];
  } {
    return {
      size: this.cachedTemplates.size,
      templates: Array.from(this.cachedTemplates.keys()),
    };
  }
}

// 创建全局模板管理器实例
export const templateManager = new TemplateManager();

// 导出常用函数
export function loadTemplate(templateId: string): MedicalRecord | string {
  return templateManager.loadTemplate(templateId);
}

export function getTemplatesByDepartment(department: string): TemplateMetadata[] {
  return templateManager.getTemplatesByDepartment(department);
}

export function getAvailableDepartments(): string[] {
  return templateManager.getAvailableDepartments();
}

export function renderTemplate(templateId: string, data: Record<string, any>): string {
  return templateManager.renderTemplate(templateId, data);
}

export function generateMedicalRecord(request: MedicalRecordGenerationRequest): {
  record: MedicalRecord;
  reminders: ValidationReminder[];
} {
  return templateManager.generateMedicalRecord(request);
}

// 导出内置模板引用供其他模块使用
export const builtinTemplates = ALL_DEPARTMENT_TEMPLATES;
