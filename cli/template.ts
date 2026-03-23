/**
 * 科室模板管理命令
 * Medical Record GhostWriter
 */

import { Command } from 'commander';
import { getTemplateManager } from '../templates/manager.js';
import { DepartmentType } from '../types/templates.js';

/**
 * 列出模板命令
 */
export function templateListCommand(): Command {
  const cmd = new Command('list')
    .description('列出所有可用的病历模板')
    .option('-d, --department <dept>', '筛选指定科室')
    .option('-j, --json', '以JSON格式输出')
    .action(async (options: any) => {
      try {
        const manager = getTemplateManager();

        // 初始化模板管理器（加载内置模板）
        await manager.initialize();

        let templates = manager.getAllTemplates();

        // 如果指定了科室，进行筛选
        if (options.department) {
          const deptEnum = Object.values(DepartmentType).find(
            d => d === options.department || d === options.department.toLowerCase()
          );
          if (deptEnum) {
            templates = manager.getTemplatesByDepartment(deptEnum);
          }
        }

        if (options.json) {
          // JSON格式输出
          const output = templates.map(t => ({
            id: t.recordId,
            type: t.recordType,
            department: t.visitInfo?.admissionDepartment || '未知科室',
            diagnosis: t.visitInfo?.admissionDiagnosis || '未知诊断',
            patientCount: 1 // 模板是示例，固定为1
          }));
          console.log(JSON.stringify(output, null, 2));
        } else {
          // 格式化输出
          console.log('\n=== 可用病历模板 ===\n');

          // 按科室分组
          const byDepartment: Record<string, typeof templates> = {};
          for (const template of templates) {
            const dept = template.visitInfo?.admissionDepartment || '未知科室';
            if (!byDepartment[dept]) {
              byDepartment[dept] = [];
            }
            byDepartment[dept].push(template);
          }

          // 输出每个科室的模板
          for (const [dept, deptTemplates] of Object.entries(byDepartment)) {
            console.log(`【${dept}】 (${deptTemplates.length} 个模板)\n`);

            for (let i = 0; i < deptTemplates.length; i++) {
              const t = deptTemplates[i];
              console.log(`  ${i + 1}. [${t.recordType}] ${t.visitInfo?.admissionDiagnosis || '未知诊断'}`);
              console.log(`     ID: ${t.recordId}`);
              if (t.visitInfo?.admissionDate) {
                console.log(`     日期: ${t.visitInfo.admissionDate}`);
              }
              console.log('');
            }
          }

          console.log(`共计: ${templates.length} 个模板\n`);
        }
      } catch (error: any) {
        console.error(`[Error] ${error.message}`);
        if (process.argv.includes('--debug')) {
          console.error('详细错误:', error);
        }
        process.exit(1);
      }
    });

  return cmd;
}

/**
 * 显示模板详情命令
 */
export function templateShowCommand(): Command {
  const cmd = new Command('show')
    .description('显示指定模板的详细信息')
    .argument('<template-id>', '模板ID')
    .option('-j, --json', '以JSON格式输出完整模板')
    .action(async (templateId: string, options: any) => {
      try {
        const manager = getTemplateManager();
        await manager.reloadAllTemplates();

        const template = manager.getTemplate(templateId);

        if (!template) {
          console.error(`错误: 未找到模板 ${templateId}`);
          console.log('\n可用模板列表:');
          const allTemplates = manager.getAllTemplates();
          for (const t of allTemplates) {
            console.log(`  - ${t.recordId}: ${t.visitInfo?.admissionDiagnosis}`);
          }
          process.exit(1);
        }

        if (options.json) {
          console.log(JSON.stringify(template, null, 2));
        } else {
          console.log('\n=== 模板详情 ===\n');
          console.log(`ID: ${template.recordId}`);
          console.log(`类型: ${template.recordType}`);
          console.log(`科室: ${template.visitInfo?.admissionDepartment}`);
          console.log(`诊断: ${template.visitInfo?.admissionDiagnosis}`);
          console.log(`患者: ${template.patientInfo.name} (${template.patientInfo.gender}, ${template.patientInfo.age}岁)`);
          console.log(`主诉: ${template.chiefComplaint}`);
          console.log(`记录医生: ${template.recordProvider}`);
          console.log(`记录时间: ${template.recordDateTime}`);
          console.log(`\n现病史:\n${template.historyOfPresentIllness.symptomDescription}`);
          console.log(`\n体格检查:\n${template.physicalExam.generalCondition}`);
          console.log(`\n辅助检查: ${template.assistantExams?.length || 0} 项`);
          console.log(`\n诊断: ${template.diagnoses.primaryDiagnosis.name}`);
          console.log(`\n入院医嘱: ${template.admissionOrders?.length || 0} 条\n`);
        }
      } catch (error: any) {
        console.error(`[Error] ${error.message}`);
        if (process.argv.includes('--debug')) {
          console.error('详细错误:', error);
        }
        process.exit(1);
      }
    });

  return cmd;
}

/**
 * 科室模板管理命令入口
 */
export function templateCommand(): Command {
  const cmd = new Command('template')
    .description('病历模板管理命令')
    .addCommand(templateListCommand())
    .addCommand(templateShowCommand());

  return cmd;
}
