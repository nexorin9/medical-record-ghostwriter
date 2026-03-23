// Test utilities and mock data
import { describe, it, expect, vi } from 'vitest';

/**
 * 测试工具函数和模拟数据
 */

// 模拟文件系统
export const mockFileSystem = {
  files: {} as Record<string, string>,

  writeFileSync(path: string, content: string) {
    this.files[path] = content;
  },

  readFileSync(path: string): string {
    return this.files[path] || '';
  },

  existsSync(path: string): boolean {
    return !!this.files[path];
  },

  unlinkSync(path: string) {
    delete this.files[path];
  },

  clear() {
    this.files = {};
  }
};

// 模拟数据库
export class MockDatabase {
  private records: Record<string, any> = {};
  private patients: Record<string, any> = {};

  async saveRecord(record: any): Promise<number> {
    const id = record.recordId || `REC_${Date.now()}`;
    this.records[id] = record;
    return id.length;
  }

  async getRecord(id: string): Promise<any | null> {
    return this.records[id] || null;
  }

  async savePatient(patient: any): Promise<number> {
    const id = patient.patientId || `PAT_${Date.now()}`;
    this.patients[id] = patient;
    return id.length;
  }

  async getPatient(id: string): Promise<any | null> {
    return this.patients[id] || null;
  }

  clear() {
    this.records = {};
    this.patients = {};
  }
}

// 测试数据生成器
export class TestDataGenerator {
  static generatePatient(id: string, options: Partial<{
    name: string;
    age: number;
    gender: '男' | '女';
    chiefComplaint: string;
    history: string;
    checkResults: Record<string, any>;
  }> = {}) {
    return {
      patientId: id,
      patientName: options.name || `患者${id}`,
      age: options.age || Math.floor(Math.random() * 50) + 20,
      gender: options.gender || (Math.random() > 0.5 ? '男' : '女'),
      chiefComplaint: options.chiefComplaint || '不适',
      historyOfPresentIllness: options.history || '无特殊',
      checkResults: options.checkResults || {}
    };
  }

  static generateCheckResults(): Record<string, any> {
    return {
      '体温': (36 + Math.random() * 2).toFixed(1),
      '心率': Math.floor(60 + Math.random() * 40),
      '呼吸': Math.floor(16 + Math.random() * 6),
      '收缩压': Math.floor(110 + Math.random() * 40),
      '舒张压': Math.floor(70 + Math.random() * 20),
      '血氧': Math.floor(95 + Math.random() * 5),
      '白细胞计数': (4 + Math.random() * 4).toFixed(1),
      '血糖': (3 + Math.random() * 4).toFixed(1)
    };
  }

  static generateLargeDataset(count: number): any[] {
    return Array.from({ length: count }, (_, i) =>
      this.generatePatient(`PAT${i + 1}`)
    );
  }
}

// 异步测试辅助
export async function asyncExpect<T>(
  fn: () => Promise<T>,
  assertion: (result: T) => void
) {
  const result = await fn();
  assertion(result);
}

// 性能计时器
export class PerformanceTimer {
  private start: number = 0;
  private end: number = 0;

  startTimer() {
    this.start = performance.now();
  }

  stopTimer() {
    this.end = performance.now();
  }

  getDuration() {
    return this.end - this.start;
  }

  getDurationFormatted() {
    return `${(this.getDuration()).toFixed(2)}ms`;
  }
}
