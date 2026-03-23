import { Command } from 'commander';
import { generateMedicalRecord } from '../generate/core.js';
import { readInputFile, PatientData } from '../data/processor.js';
import { dbManager } from '../db/database.js';
import fs from 'fs';
import path from 'path';

/**
 * 批量生成选项接口
 */
interface BatchGenerateOptions {
  outputDir: string;
  templateName: string;
  dryRun: boolean;
  verbose: boolean;
  inputFormat?: 'json' | 'csv';
}

/**
 * 保存患者信息到数据库
 */
async function savePatientToDb(patient: PatientData): Promise<void> {
  try {
    await dbManager.upsertPatient({
      patientId: patient.patientId,
      patientName: patient.patientName,
      age: patient.age,
      gender: patient.gender
    });
  } catch (error: any) {
    console.warn(`[警告] 保存患者信息失败: ${patient.patientId}`, error.message);
  }
}

/**
 * 保存病历记录到数据库
 */
async function saveRecordToDb(result: any, input: PatientData): Promise<void> {
  try {
    await dbManager.saveMedicalRecord({
      recordId: result.recordId,
      patientId: input.patientId,
      recordType: result.recordType,
      chiefComplaint: input.chiefComplaint,
      historyOfPresentIllness: input.historyOfPresentIllness,
      checkResults: input.checkResults || {},
      generatedContent: result.content,
      metadata: result.metadata,
      status: 'final'
    });
  } catch (error: any) {
    console.warn(`[警告] 保存记录到数据库失败: ${result.recordId}`, error.message);
  }
}

/**
 * 生成单个病历记录
 */
async function generateSingleRecord(
  input: PatientData,
  options: BatchGenerateOptions
): Promise<any> {
  try {
    if (options.verbose) {
      console.log(`[INFO] 开始处理患者: ${input.patientId}`);
    }

    if (options.dryRun) {
      // 模拟生成模式
      return {
        success: true,
        patientId: input.patientId,
        simulated: true,
        recordType: options.templateName,
        outputPreview: `[模拟模式] 将为患者 ${input.patientId} 生成 ${options.templateName} 模板的病历记录`
      };
    }

    // 保存患者信息到数据库
    await savePatientToDb(input);

    // 调用核心生成逻辑
    const result = await generateMedicalRecord({
      patientId: input.patientId,
      patientName: input.patientName,
      age: input.age,
      gender: input.gender,
      checkResults: input.checkResults || {},
      chiefComplaint: input.chiefComplaint,
      historyOfPresentIllness: input.historyOfPresentIllness
    });

    // 保存记录到数据库
    await saveRecordToDb(result, input);

    return {
      success: true,
      patientId: input.patientId,
      recordId: result.recordId,
      recordType: result.recordType,
      timestamp: result.timestamp,
      contentPath: result.contentPath
    };
  } catch (error: any) {
    return {
      success: false,
      patientId: input.patientId,
      error: error.message
    };
  }
}

/**
 * 保存生成的病历记录
 */
function saveRecord(outputDir: string, record: any): string {
  const fileName = `record_${record.patientId}_${Date.now()}.json`;
  const filePath = path.join(outputDir, fileName);

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(filePath, JSON.stringify(record, null, 2));
  return filePath;
}

/**
 * 生成病历记录的命令
 */
export function generateCommand(): Command {
  const cmd = new Command('generate')
    .description('从检查结果生成病程记录')
    .argument('[input]', '输入文件路径（JSON 或 CSV）')
    .option('-o, --output <dir>', '输出目录', './output')
    .option('-t, --template <name>', '使用的模板名称', 'default')
    .option('--dry-run', '模拟运行，不调用 LLM')
    .option('-v, --verbose', '输出详细日志');

  cmd.action(async (input: string | undefined, options: any) => {
    try {
      const verbose = options.verbose;
      const outputDir = options.output;
      const dryRun = options.dryRun;

      if (verbose) {
        console.log('开始生成病历记录...');
        console.log(`输出目录: ${outputDir}`);
        console.log(`模板: ${options.template}`);
        console.log(`Dry Run: ${dryRun}`);
      }

      if (dryRun) {
        console.log('[ Dry Run 模式 ] 将使用模拟生成，不调用真实 API');
      }

      // 确保输出目录存在
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
        if (verbose) {
          console.log(`已创建输出目录: ${outputDir}`);
        }
      }

      if (input) {
        // 读取输入文件
        const records = readInputFile(input);

        if (verbose) {
          console.log(`读取到 ${records.length} 条记录`);
        }

        // 批量处理
        const results: any[] = [];
        for (let i = 0; i < records.length; i++) {
          const record = records[i];
          if (verbose) {
            console.log(`[${i + 1}/${records.length}] 处理患者: ${record.patientId}`);
          }

          const result = await generateSingleRecord(record, options);
          results.push(result);

          // 保存结果
          const savedPath = saveRecord(outputDir, result);
          if (verbose) {
            console.log(`结果已保存: ${savedPath}`);
          }
        }

        // 输出Summary
        const successCount = results.filter(r => r.success).length;
        console.log(`\n生成完成: ${successCount}/${records.length} 成功`);

        if (results.some(r => !r.success)) {
          console.log('\n失败记录:');
          results.filter(r => !r.success).forEach(r => {
            console.log(`  - ${r.patientId}: ${r.error}`);
          });
        }
      } else {
        // 无输入参数时，显示帮助和示例
        console.log('用法: med-ghost generate <input> [options]');
        console.log('\n示例:');
        console.log('  med-ghost generate ./data/patients.json -o ./output');
        console.log('  med-ghost generate ./data/patients.csv --dry-run -v');
        console.log('\n使用 --help 查看完整选项列表');
      }
    } catch (error: any) {
      console.error(`[错误] ${error.message}`);
      if (process.argv.includes('--debug') || process.argv.includes('-d')) {
        console.error('详细错误:', error);
      }
      process.exit(1);
    }
  });

  return cmd;
}
