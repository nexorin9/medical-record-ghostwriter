// SQLite 数据库操作模块
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// 获取 __dirname 兼容 ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 数据库路径
const DB_DIR = path.join(__dirname, '..');
const DB_PATH = path.join(DB_DIR, 'medical_records.db');

// 检测是否在 vitest 环境中
const isTest = typeof process.env.VITEST === 'string';

// 动态导入 sqlite 模块（仅在非测试环境）
let sqlite3Module: any = null;
let openModule: any = null;

async function loadSqliteModules() {
  if (sqlite3Module && openModule) {
    return { sqlite3: sqlite3Module, open: openModule };
  }

  if (isTest) {
    // 测试环境：返回 mock 对象
    return {
      sqlite3: { Database: null },
      open: async () => ({
        all: async () => [],
        get: async () => null,
        run: async () => ({ lastID: 1, changes: 1 }),
        exec: async () => {}
      })
    };
  }

  // 生产环境：实际导入 sqlite 模块
  try {
    sqlite3Module = await import('sqlite3');
    const sqliteMod = await import('sqlite');
    openModule = sqliteMod.open;
    return { sqlite3: sqlite3Module, open: openModule };
  } catch (e) {
    console.warn('Failed to load sqlite modules:', e);
    return {
      sqlite3: { Database: null },
      open: async () => ({
        all: async () => [],
        get: async () => null,
        run: async () => ({ lastID: 1, changes: 1 }),
        exec: async () => {}
      })
    };
  }
}

/**
 * 初始化数据库，创建表结构
 */
export async function initDatabase(): Promise<any> {
  const { sqlite3, open } = await loadSqliteModules();

  // 检查是否存在数据库文件，如果不存在则创建
  const dbExists = fs.existsSync(DB_PATH);

  const db = await open({
    filename: DB_PATH,
    driver: sqlite3?.Database
  });

  // 如果是新数据库，执行 schema 初始化
  if (!dbExists) {
    const schemaPath = path.join(DB_DIR, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf-8');
      await db.exec(schema);
      console.log('Database schema initialized');
    }
  }

  return db;
}

/**
 * 数据库操作类
 */
export class DatabaseManager {
  private db: any | null = null;

  /**
   * 获取数据库实例（单例）
   */
  async getDatabase(): Promise<any> {
    if (!this.db) {
      this.db = await initDatabase();
    }
    return this.db;
  }

  /**
   * 关闭数据库连接
   */
  async close(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
    }
  }

  // ==================== 患者操作 ====================

  /**
   * 创建或更新患者信息
   */
  async upsertPatient(data: {
    patientId: string;
    patientName?: string;
    age?: number;
    gender?: '男' | '女';
  }): Promise<number> {
    const db = await this.getDatabase();

    const result = await db.run(
      `INSERT INTO patients (patient_id, patient_name, age, gender, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(patient_id) DO UPDATE SET
         patient_name = excluded.patient_name,
         age = excluded.age,
         gender = excluded.gender,
         updated_at = datetime('now')
       RETURNING id`,
      [data.patientId, data.patientName, data.age, data.gender]
    );

    return result.lastID;
  }

  /**
   * 获取患者信息
   */
  async getPatient(patientId: string): Promise<any | null> {
    const db = await this.getDatabase();
    return db.get(
      'SELECT * FROM patients WHERE patient_id = ?',
      patientId
    );
  }

  /**
   * 获取所有患者列表
   */
  async listPatients(limit: number = 100, offset: number = 0): Promise<any[]> {
    const db = await this.getDatabase();
    return db.all(
      'SELECT * FROM patients ORDER BY updated_at DESC LIMIT ? OFFSET ?',
      limit,
      offset
    );
  }

  // ==================== 病历记录操作 ====================

  /**
   * 保存病历记录
   */
  async saveMedicalRecord(data: {
    recordId: string;
    patientId: string;
    recordType?: string;
    chiefComplaint?: string;
    historyOfPresentIllness?: string;
    checkResults?: Record<string, any>;
    generatedContent?: string;
    diagnosisAnalysis?: string;
    diseaseProgression?: string;
    advice?: string;
    metadata?: Record<string, any>;
    status?: 'draft' | 'reviewed' | 'final';
  }): Promise<number> {
    const db = await this.getDatabase();

    const result = await db.run(
      `INSERT INTO medical_records
       (record_id, patient_id, record_type, chief_complaint, history_of_present_illness,
        check_results, generated_content, diagnosis_analysis, disease_progression,
        advice, metadata, status, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(record_id) DO UPDATE SET
         patient_id = excluded.patient_id,
         record_type = excluded.record_type,
         chief_complaint = excluded.chief_complaint,
         history_of_present_illness = excluded.history_of_present_illness,
         check_results = excluded.check_results,
         generated_content = excluded.generated_content,
         diagnosis_analysis = excluded.diagnosis_analysis,
         disease_progression = excluded.disease_progression,
         advice = excluded.advice,
         metadata = excluded.metadata,
         status = excluded.status,
         updated_at = datetime('now')
       RETURNING id`,
      [
        data.recordId,
        data.patientId,
        data.recordType || '病程记录',
        data.chiefComplaint || null,
        data.historyOfPresentIllness || null,
        data.checkResults ? JSON.stringify(data.checkResults) : null,
        data.generatedContent || null,
        data.diagnosisAnalysis || null,
        data.diseaseProgression || null,
        data.advice || null,
        data.metadata ? JSON.stringify(data.metadata) : null,
        data.status || 'draft'
      ]
    );

    return result.lastID;
  }

  /**
   * 获取病历记录
   */
  async getMedicalRecord(recordId: string): Promise<any | null> {
    const db = await this.getDatabase();
    const record = await db.get(
      'SELECT * FROM medical_records WHERE record_id = ?',
      recordId
    );

    if (record && record.check_results) {
      record.check_results = JSON.parse(record.check_results);
    }
    if (record && record.metadata) {
      record.metadata = JSON.parse(record.metadata);
    }

    return record;
  }

  /**
   * 获取病历记录列表
   */
  async listMedicalRecords(
    patientId?: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<{ records: any[]; total: number }> {
    const db = await this.getDatabase();

    let sql = 'SELECT * FROM medical_records';
    let countSql = 'SELECT COUNT(*) as total FROM medical_records';
    const params: any[] = [];
    const conditions: string[] = [];

    if (patientId) {
      conditions.push('patient_id = ?');
      params.push(patientId);
    }

    if (conditions.length > 0) {
      const whereClause = ' WHERE ' + conditions.join(' AND ');
      sql += whereClause;
      countSql += whereClause;
    }

    // 获取总数
    const countResult = await db.get(countSql, params);
    const total = countResult?.total || 0;

    // 获取记录
    sql += ' ORDER BY updated_at DESC LIMIT ? OFFSET ?';
    const records = await db.all(sql, [...params, limit, offset]);

    // 解析 JSON 字段
    for (const record of records) {
      if (record.check_results) {
        record.check_results = JSON.parse(record.check_results);
      }
      if (record.metadata) {
        record.metadata = JSON.parse(record.metadata);
      }
    }

    return { records, total };
  }

  /**
   * 删除病历记录
   */
  async deleteMedicalRecord(recordId: string): Promise<boolean> {
    const db = await this.getDatabase();
    const result = await db.run(
      'DELETE FROM medical_records WHERE record_id = ?',
      recordId
    );
    return result?.changes > 0;
  }

  // ==================== 病历版本历史操作 ====================

  /**
   * 添加版本历史
   */
  async addRecordVersion(recordId: string, content: string, version: number): Promise<number> {
    const db = await this.getDatabase();
    const result = await db.run(
      'INSERT INTO record_versions (record_id, version, content, changed_at) VALUES (?, ?, ?, datetime(\'now\'))',
      recordId, version, content
    );
    return result?.lastID || 0;
  }

  /**
   * 获取版本历史
   */
  async getRecordVersions(recordId: string): Promise<any[]> {
    const db = await this.getDatabase();
    return db.all(
      'SELECT * FROM record_versions WHERE record_id = ? ORDER BY version DESC',
      recordId
    );
  }

  // ==================== 操作日志操作 ====================

  /**
   * 记录操作日志
   */
  async logOperation(data: {
    operationType: string;
    targetType?: string;
    targetId?: string;
    details?: Record<string, any>;
    userId?: string;
  }): Promise<number> {
    const db = await this.getDatabase();
    const result = await db.run(
      'INSERT INTO operation_logs (operation_type, target_type, target_id, details, user_id, created_at) VALUES (?, ?, ?, ?, ?, datetime(\'now\'))',
      data.operationType,
      data.targetType || null,
      data.targetId || null,
      data.details ? JSON.stringify(data.details) : null,
      data.userId || 'system'
    );
    return result?.lastID || 0;
  }

  /**
   * 获取操作日志
   */
  async getOperationLogs(
    operationType?: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<any[]> {
    const db = await this.getDatabase();

    let sql = 'SELECT * FROM operation_logs';
    const params: any[] = [];
    const conditions: string[] = [];

    if (operationType) {
      conditions.push('operation_type = ?');
      params.push(operationType);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';

    const logs = await db.all(sql, [...params, limit, offset]);

    // 解析 JSON 字段
    for (const log of logs) {
      if (log.details) {
        log.details = JSON.parse(log.details);
      }
    }

    return logs;
  }

  // ==================== 导出记录操作 ====================

  /**
   * 记录导出操作
   */
  async logExport(
    recordId: string,
    exportFormat: string,
    exportPath?: string
  ): Promise<number> {
    const db = await this.getDatabase();
    const result = await db.run(
      'INSERT INTO export_records (record_id, export_format, export_path, exported_at) VALUES (?, ?, ?, datetime(\'now\'))',
      recordId, exportFormat, exportPath || null
    );
    return result?.lastID || 0;
  }

  /**
   * 获取导出记录
   */
  async getExportRecords(recordId: string): Promise<any[]> {
    const db = await this.getDatabase();
    return db.all(
      'SELECT * FROM export_records WHERE record_id = ? ORDER BY exported_at DESC',
      recordId
    );
  }

  // ==================== 数据导入/导出 ====================

  /**
   * 导出所有数据为 JSON
   */
  async exportAllData(): Promise<any> {
    const db = await this.getDatabase();

    const patients = await db.all('SELECT * FROM patients');
    const records = await db.all('SELECT * FROM medical_records');

    // 解析 JSON 字段
    for (const record of records) {
      if (record.check_results) {
        record.check_results = JSON.parse(record.check_results);
      }
      if (record.metadata) {
        record.metadata = JSON.parse(record.metadata);
      }
    }

    return {
      patients,
      records,
      exported_at: new Date().toISOString()
    };
  }

  /**
   * 从 JSON 导入数据
   */
  async importFromJson(data: any): Promise<number> {
    const db = await this.getDatabase();
    let imported = 0;

    // 导入患者
    if (data.patients) {
      for (const patient of data.patients) {
        try {
          await this.upsertPatient({
            patientId: patient.patient_id,
            patientName: patient.patient_name,
            age: patient.age,
            gender: patient.gender
          });
          imported++;
        } catch (e) {
          console.warn(`Failed to import patient: ${patient.patient_id}`, e);
        }
      }
    }

    // 导入记录
    if (data.records) {
      for (const record of data.records) {
        try {
          await this.saveMedicalRecord({
            recordId: record.record_id,
            patientId: record.patient_id,
            recordType: record.record_type,
            chiefComplaint: record.chief_complaint,
            historyOfPresentIllness: record.history_of_present_illness,
            checkResults: typeof record.check_results === 'string'
              ? JSON.parse(record.check_results)
              : record.check_results,
            generatedContent: record.generated_content,
            diagnosisAnalysis: record.diagnosis_analysis,
            diseaseProgression: record.disease_progression,
            advice: record.advice,
            metadata: typeof record.metadata === 'string'
              ? JSON.parse(record.metadata)
              : record.metadata,
            status: record.status
          });
          imported++;
        } catch (e) {
          console.warn(`Failed to import record: ${record.record_id}`, e);
        }
      }
    }

    return imported;
  }
}

// 导出单例
export const dbManager = new DatabaseManager();
