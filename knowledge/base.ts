// 知识库模块

import fs from 'fs';
import path from 'path';

/**
 * 知识库入口类
 */
export class KnowledgeBase {
  private knowledgeDir: string;
  private diagnosisRules: any;
  private medicationGuide: any;
  private commonPatterns: any;

  constructor(knowledgeDir: string) {
    this.knowledgeDir = knowledgeDir;
    this.diagnosisRules = this.loadJsonFile('diagnosis-rules.json');
    this.medicationGuide = this.loadJsonFile('medication-guide.json');
    this.commonPatterns = this.loadJsonFile('common-patterns.json');
  }

  /**
   * 加载 JSON 文件
   */
  private loadJsonFile(filename: string): any {
    const filePath = path.join(this.knowledgeDir, filename);
    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf-8');
        return JSON.parse(content);
      }
    } catch (error) {
      console.warn(`[KnowledgeBase] Failed to load ${filename}:`, error);
    }
    return { description: '未加载', version: '1.0.0', items: [] };
  }

  /**
   * 获取诊断规则
   */
  public getDiagnosisRules(): any[] {
    return this.diagnosisRules.rules || [];
  }

  /**
   * 获取药物指南
   */
  public getMedicationGuide(): any[] {
    return this.medicationGuide.medications || [];
  }

  /**
   * 获取常见病程模式
   */
  public getCommonPatterns(): any[] {
    return this.commonPatterns.patterns || [];
  }

  /**
   * 根据疾病名称查询诊断规则
   */
  public findDiagnosisRule(diseaseName: string): any | null {
    const rules = this.getDiagnosisRules();
    return rules.find((rule: any) =>
      rule.disease?.toLowerCase() === diseaseName.toLowerCase()
    ) || null;
  }

  /**
   * 根据药物名称查询药物信息
   */
  public findMedication(drugName: string): any | null {
    const medications = this.getMedicationGuide();
    return medications.find((med: any) =>
      med.name?.toLowerCase() === drugName.toLowerCase() ||
      med.aliases?.some((alias: string) =>
        alias.toLowerCase() === drugName.toLowerCase()
      )
    ) || null;
  }

  /**
   * 根据症状 查询可能的疾病
   */
  public findPossibleDiseases(symptom: string): any[] {
    const rules = this.getDiagnosisRules();
    return rules.filter((rule: any) =>
      rule.symptoms?.some((s: string) =>
        s.toLowerCase().includes(symptom.toLowerCase())
      )
    );
  }
}
