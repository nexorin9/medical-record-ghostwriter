/**
 * 科室模板管理器
 * Medical Record GhostWriter
 * 负责加载、管理、选择和渲染病历模板
 */

import { readFile, readdir, writeFile, unlink } from 'fs/promises';
import { join, resolve } from 'path';
import { fileURLToPath } from 'url';

import { MedicalRecord, AdmissionRecord } from '../types/medical-records.js';
import {
  DepartmentType,
  RecordType,
  TemplateMeta,
  DepartmentTemplate,
  Section,
  TemplateRepository,
  TemplateRecord
} from '../types/templates.js';
import {
  INTERNAL_MEDICINE_TEMPLATES,
  SURGERY_TEMPLATES,
  EMERGENCY_TEMPLATES
} from '../types/templates-data.js';

// 获取当前模块目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, '..');

/**
 * 内置模板仓库
 */
class BuiltInTemplateRepository implements TemplateRepository {
  private templates: Map<string, TemplateRecord>;

  constructor() {
    this.templates = new Map();
  }

  loadTemplate(template: MedicalRecord): boolean {
    if (!template.recordId) {
      return false;
    }
    this.templates.set(template.recordId, template);
    return true;
  }

  loadTemplates(templates: MedicalRecord[]): boolean {
    let success = true;
    for (const template of templates) {
      if (!this.loadTemplate(template)) {
        success = false;
      }
    }
    return success;
  }

  getTemplate(id: string): MedicalRecord | undefined {
    return this.templates.get(id);
  }

  getTemplatesByDepartment(department: DepartmentType): MedicalRecord[] {
    const results: MedicalRecord[] = [];
    for (const template of this.templates.values()) {
      const dept = this.getDepartmentFromRecord(template);
      if (dept === department) {
        results.push(template);
      }
    }
    return results;
  }

  getAllTemplates(): MedicalRecord[] {
    return Array.from(this.templates.values());
  }

  addTemplate(template: MedicalRecord): boolean {
    return this.loadTemplate(template);
  }

  removeTemplate(id: string): boolean {
    return this.templates.delete(id);
  }

  updateTemplate(template: MedicalRecord): boolean {
    if (!template.recordId) {
      return false;
    }
    if (!this.templates.has(template.recordId)) {
      return false;
    }
    this.templates.set(template.recordId, template);
    return true;
  }

  private getDepartmentFromRecord(record: MedicalRecord): DepartmentType {
    const dept = record.visitInfo?.admissionDepartment || '';
    if (dept.includes('内科') || dept.includes('心血管') || dept.includes('呼吸')) {
      return DepartmentType.INTERNAL;
    } else if (dept.includes('外科') || dept.includes('骨科') || dept.includes('神经外科')) {
      return DepartmentType.SURGERY;
    } else if (dept.includes('急诊') || dept.includes('ICU')) {
      return DepartmentType.EMERGENCY;
    } else if (dept.includes('儿科')) {
      return DepartmentType.PEDIATRICS;
    } else if (dept.includes('妇产') || dept.includes('产科') || dept.includes('妇科')) {
      return DepartmentType.OBSTETRICS;
    } else if (dept.includes('耳鼻喉') || dept.includes('_ORL')) {
      return DepartmentType.ORL;
    } else if (dept.includes('眼科')) {
      return DepartmentType.OPTHALMOLOGY;
    } else if (dept.includes('皮肤') || dept.includes('皮科')) {
      return DepartmentType.DERMATOLOGY;
    }
    return DepartmentType.INTERNAL;
  }
}

/**
 * 文件系统模板仓库
 */
class FileSystemTemplateRepository implements TemplateRepository {
  private templates: Map<string, TemplateRecord>;
  private templatesDir: string;

  constructor(templatesDir: string) {
    this.templates = new Map();
    this.templatesDir = resolve(templatesDir);
  }

  async loadAllTemplates(): Promise<number> {
    let loaded = 0;
    try {
      const files = await readdir(this.templatesDir);
      for (const file of files) {
        if (file.endsWith('.json')) {
          try {
            const fullPath = join(this.templatesDir, file);
            const content = await readFile(fullPath, 'utf-8');
            const template = JSON.parse(content) as TemplateRecord;
            if (template.recordId) {
              this.templates.set(template.recordId, template);
              loaded++;
            }
          } catch (error) {
            console.error(`Failed to load template ${file}:`, error);
          }
        }
      }
    } catch (error) {
      console.error(`Failed to read templates directory: ${this.templatesDir}`, error);
    }
    return loaded;
  }

  async reloadTemplates(): Promise<number> {
    this.templates.clear();
    return this.loadAllTemplates();
  }

  getTemplate(id: string): MedicalRecord | undefined {
    return this.templates.get(id);
  }

  getTemplatesByDepartment(department: DepartmentType): MedicalRecord[] {
    const results: MedicalRecord[] = [];
    for (const template of this.templates.values()) {
      const dept = this.getDepartmentFromRecord(template);
      if (dept === department) {
        results.push(template);
      }
    }
    return results;
  }

  getAllTemplates(): MedicalRecord[] {
    return Array.from(this.templates.values());
  }

  async addTemplate(template: MedicalRecord): Promise<boolean> {
    if (!template.recordId) {
      return false;
    }
    try {
      const filePath = join(this.templatesDir, `${template.recordId}.json`);
      await writeFile(filePath, JSON.stringify(template, null, 2));
      this.templates.set(template.recordId, template);
      return true;
    } catch (error) {
      console.error('Failed to add template:', error);
      return false;
    }
  }

  async removeTemplate(id: string): Promise<boolean> {
    try {
      const filePath = join(this.templatesDir, `${id}.json`);
      await unlink(filePath);
      this.templates.delete(id);
      return true;
    } catch (error) {
      console.error('Failed to remove template:', error);
      return false;
    }
  }

  async updateTemplate(template: TemplateRecord): Promise<boolean> {
    if (!template.recordId) {
      return false;
    }
    if (!this.templates.has(template.recordId)) {
      return false;
    }
    try {
      const filePath = join(this.templatesDir, `${template.recordId}.json`);
      await writeFile(filePath, JSON.stringify(template, null, 2));
      this.templates.set(template.recordId, template);
      return true;
    } catch (error) {
      console.error('Failed to update template:', error);
      return false;
    }
  }

  private getDepartmentFromRecord(record: TemplateRecord): DepartmentType {
    const dept = record.visitInfo?.admissionDepartment || '';
    if (dept.includes('内科') || dept.includes('心血管') || dept.includes('呼吸')) {
      return DepartmentType.INTERNAL;
    } else if (dept.includes('外科') || dept.includes('骨科') || dept.includes('神经外科')) {
      return DepartmentType.SURGERY;
    } else if (dept.includes('急诊') || dept.includes('ICU')) {
      return DepartmentType.EMERGENCY;
    } else if (dept.includes('儿科')) {
      return DepartmentType.PEDIATRICS;
    } else if (dept.includes('妇产') || dept.includes('产科') || dept.includes('妇科')) {
      return DepartmentType.OBSTETRICS;
    } else if (dept.includes('耳鼻喉') || dept.includes('_ORL')) {
      return DepartmentType.ORL;
    } else if (dept.includes('眼科')) {
      return DepartmentType.OPTHALMOLOGY;
    } else if (dept.includes('皮肤') || dept.includes('皮科')) {
      return DepartmentType.DERMATOLOGY;
    }
    return DepartmentType.INTERNAL;
  }
}

/**
 * 科室模板管理器
 */
export class TemplateManager {
  private internalRepo: BuiltInTemplateRepository;
  private fileRepo: FileSystemTemplateRepository;
  private customTemplatesDir: string;

  constructor(customTemplatesDir?: string) {
    this.internalRepo = new BuiltInTemplateRepository();
    this.customTemplatesDir = customTemplatesDir || join(__dirname, '..', 'templates');
    this.fileRepo = new FileSystemTemplateRepository(this.customTemplatesDir);
  }

  /**
   * 初始化模板管理器，加载内置和自定义模板
   */
  async initialize(): Promise<void> {
    // 加载内置模板
    await this.loadBuiltInTemplates();

    // 加载自定义模板目录
    try {
      const loaded = await this.fileRepo.loadAllTemplates();
      console.log(`Loaded ${loaded} custom templates from ${this.customTemplatesDir}`);
    } catch (error) {
      console.warn(`Failed to load custom templates directory: ${this.customTemplatesDir}`, error);
    }
  }

  /**
   * 加载内置模板
   */
  private async loadBuiltInTemplates(): Promise<void> {
    try {
      const allTemplates = [
        ...Object.values(INTERNAL_MEDICINE_TEMPLATES),
        ...Object.values(SURGERY_TEMPLATES),
        ...Object.values(EMERGENCY_TEMPLATES)
      ];

      this.internalRepo.loadTemplates(allTemplates);
      console.log(`Loaded ${allTemplates.length} built-in templates`);
    } catch (error) {
      console.warn('Failed to load built-in templates:', error);
    }
  }

  /**
   * 重新加载所有模板
   */
  async reloadAllTemplates(): Promise<void> {
    await this.fileRepo.reloadTemplates();
  }

  /**
   * 获取所有模板
   */
  getAllTemplates(): TemplateRecord[] {
    const internal = this.internalRepo.getAllTemplates();
    const custom = this.fileRepo.getAllTemplates();

    // 合并去重
    const merged = new Map<string, TemplateRecord>();
    for (const t of internal) merged.set(t.recordId, t);
    for (const t of custom) merged.set(t.recordId, t);

    return Array.from(merged.values());
  }

  /**
   * 根据ID获取模板
   */
  getTemplate(id: string): TemplateRecord | undefined {
    // 先查自定义
    const custom = this.fileRepo.getTemplate(id);
    if (custom) return custom;
    // 再查内置
    return this.internalRepo.getTemplate(id);
  }

  /**
   * 根据科室获取模板
   */
  getTemplatesByDepartment(department: DepartmentType): TemplateRecord[] {
    const internal = this.internalRepo.getTemplatesByDepartment(department);
    const custom = this.fileRepo.getTemplatesByDepartment(department);
    return [...internal, ...custom];
  }

  /**
   * 获取所有科室
   */
  getAvailableDepartments(): DepartmentType[] {
    return Object.values(DepartmentType);
  }

  /**
   * 获取科室显示名称
   */
  getDepartmentName(department: DepartmentType): string {
    const names: Record<DepartmentType, string> = {
      [DepartmentType.INTERNAL]: '内科',
      [DepartmentType.SURGERY]: '外科',
      [DepartmentType.EMERGENCY]: '急诊科',
      [DepartmentType.PEDIATRICS]: '儿科',
      [DepartmentType.OBSTETRICS]: '妇产科',
      [DepartmentType.ORL]: '耳鼻喉科',
      [DepartmentType.OPTHALMOLOGY]: '眼科',
      [DepartmentType.DERMATOLOGY]: '皮肤科'
    };
    return names[department] || department;
  }

  /**
   * 创建新模板
   */
  async createTemplate(template: TemplateRecord): Promise<boolean> {
    // 先检查是否存在
    if (this.getTemplate(template.recordId)) {
      console.warn(`Template ${template.recordId} already exists`);
      return false;
    }
    return this.fileRepo.addTemplate(template);
  }

  /**
   * 更新模板
   */
  async updateTemplate(template: TemplateRecord): Promise<boolean> {
    return this.fileRepo.updateTemplate(template);
  }

  /**
   * 删除模板
   */
  async deleteTemplate(id: string): Promise<boolean> {
    return this.fileRepo.removeTemplate(id);
  }

  /**
   * 获取科室模板元数据列表
   */
  getTemplateMetadataList(): { id: string; name: string; department: DepartmentType; recordType: string }[] {
    const templates = this.getAllTemplates();
    return templates.map(t => ({
      id: t.recordId,
      name: `${t.visitInfo?.admissionDiagnosis || '未知诊断'} (${t.visitInfo?.admissionDepartment || '未知科室'})`,
      department: this.internalRepo.getDepartmentFromRecord(t),
      recordType: t.recordType
    }));
  }
}

// 单例实例
let templateManagerInstance: TemplateManager | null = null;

/**
 * 获取模板管理器单例
 */
export function getTemplateManager(customTemplatesDir?: string): TemplateManager {
  if (!templateManagerInstance) {
    templateManagerInstance = new TemplateManager(customTemplatesDir);
  }
  return templateManagerInstance;
}
