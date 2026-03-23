import { Command } from 'commander';
import { dbManager } from '../db/database.js';

/**
 * 数据库管理命令
 */
export function dbCommand(): Command {
  const cmd = new Command('db')
    .description('数据库管理命令')
    .addCommand(listCommand())
    .addCommand(searchCommand())
    .addCommand(exportCommand())
    .addCommand(importCommand())
    .addCommand(statsCommand());

  return cmd;
}

/**
 * 列出记录命令
 */
function listCommand(): Command {
  const cmd = new Command('list')
    .description('列出病历记录')
    .option('-p, --patient <id>', '按患者ID筛选')
    .option('-l, --limit <number>', '限制输出数量', '20')
    .option('-o, --offset <number>', '偏移量', '0')
    .option('-j, --json', '以JSON格式输出')
    .action(async (options: any) => {
      try {
        const result = await dbManager.listMedicalRecords(
          options.patient,
          parseInt(options.limit),
          parseInt(options.offset)
        );

        const records: any[] = result.records || [];
        const total: number = result.total || 0;

        if (options.json) {
          console.log(JSON.stringify(records, null, 2));
        } else {
          console.log(`\n共 ${total} 条记录\n`);
          console.table(records.map((r: any) => ({
            recordId: r.record_id,
            patientId: r.patient_id,
            type: r.record_type,
            status: r.status,
            created: r.created_at
          })));
        }
      } catch (error: any) {
        console.error(`[错误] ${error.message}`);
        process.exit(1);
      }
    });

  return cmd;
}

/**
 * 搜索记录命令
 */
function searchCommand(): Command {
  const cmd = new Command('search')
    .description('搜索病历记录')
    .argument('<keyword>', '搜索关键词')
    .option('-p, --patient', '按患者信息搜索')
    .option('-r, --record', '按记录内容搜索')
    .option('-j, --json', '以JSON格式输出')
    .action(async (keyword: string, options: any) => {
      try {
        const db = await dbManager.getDatabase();

        let sql = `
          SELECT * FROM medical_records
          WHERE record_id LIKE ? OR patient_id LIKE ?
        `;
        const params = [`%${keyword}%`, `%${keyword}%`];

        if (options.patient) {
          sql = `
            SELECT r.* FROM medical_records r
            JOIN patients p ON r.patient_id = p.patient_id
            WHERE p.patient_name LIKE ?
            GROUP BY r.record_id
          `;
        }

        sql += ' ORDER BY updated_at DESC LIMIT 50';

        const records = await db.all(sql, params);

        // 解析 JSON 字段
        for (const record of records) {
          if (record.check_results) {
            record.check_results = JSON.parse(record.check_results);
          }
          if (record.metadata) {
            record.metadata = JSON.parse(record.metadata);
          }
        }

        if (options.json) {
          console.log(JSON.stringify(records, null, 2));
        } else {
          console.log(`\n搜索结果: ${records.length} 条记录\n`);
          console.table(records.map((r: any) => ({
            recordId: r.record_id,
            patientId: r.patient_id,
            type: r.record_type,
            status: r.status
          })));
        }
      } catch (error: any) {
        console.error(`[错误] ${error.message}`);
        process.exit(1);
      }
    });

  return cmd;
}

/**
 * 导出数据命令
 */
function exportCommand(): Command {
  const cmd = new Command('export')
    .description('导出数据库为JSON')
    .argument('[output]', '输出文件路径')
    .action(async (output: string | undefined) => {
      try {
        const data = await dbManager.exportAllData();
        const json = JSON.stringify(data, null, 2);

        if (output) {
          const fs = (await import('fs')).default;
          const dir = (await import('path')).dirname(output);
          if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
          }
          fs.writeFileSync(output, json);
          console.log(`数据已导出到: ${output}`);
        } else {
          console.log(json);
        }
      } catch (error: any) {
        console.error(`[错误] ${error.message}`);
        process.exit(1);
      }
    });

  return cmd;
}

/**
 * 导入数据命令
 */
function importCommand(): Command {
  const cmd = new Command('import')
    .description('从JSON文件导入数据')
    .argument('<input>', '输入文件路径')
    .action(async (input: string) => {
      try {
        const fs = (await import('fs')).default;
        if (!fs.existsSync(input)) {
          console.error(`错误: 文件不存在: ${input}`);
          process.exit(1);
        }

        const data = JSON.parse(fs.readFileSync(input, 'utf-8'));
        const imported = await dbManager.importFromJson(data);

        console.log(`成功导入 ${imported} 条记录`);
      } catch (error: any) {
        console.error(`[错误] ${error.message}`);
        process.exit(1);
      }
    });

  return cmd;
}

/**
 * 统计信息命令
 */
function statsCommand(): Command {
  const cmd = new Command('stats')
    .description('显示数据库统计信息')
    .action(async () => {
      try {
        const db = await dbManager.getDatabase();

        const patientCount = await db.get('SELECT COUNT(*) as count FROM patients');
        const recordCount = await db.get('SELECT COUNT(*) as count FROM medical_records');
        const versionCount = await db.get('SELECT COUNT(*) as count FROM record_versions');
        const logCount = await db.get('SELECT COUNT(*) as count FROM operation_logs');

        console.log('\n=== 数据库统计 ===\n');
        console.log(`患者总数: ${patientCount.count || 0}`);
        console.log(`病历记录: ${recordCount.count || 0}`);
        console.log(`版本历史: ${versionCount.count || 0}`);
        console.log(`操作日志: ${logCount.count || 0}`);
        console.log('');
      } catch (error: any) {
        console.error(`[错误] ${error.message}`);
        process.exit(1);
      }
    });

  return cmd;
}
