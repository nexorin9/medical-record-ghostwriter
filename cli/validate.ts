import { Command } from 'commander';
import { validateRecord, ValidationResult } from '../validate/index.js';
import fs from 'fs';
import path from 'path';

/**
 * 校验病历记录的命令
 */
export function validateCommand(): Command {
  const cmd = new Command('validate')
    .description('校验病历记录的合规性和逻辑性')
    .argument('[input]', '输入文件路径')
    .option('-r, --rules <dir>', '自定义规则目录', './rules')
    .option('-f, --format <type>', '输出格式: json|text', 'text');

  cmd.action(async (input: string | undefined, options: any) => {
    try {
      if (!input) {
        console.error('错误: 需要指定输入文件');
        cmd.help();
        return;
      }

      // 检查文件是否存在
      if (!fs.existsSync(input)) {
        console.error(`错误: 文件不存在: ${input}`);
        process.exit(1);
      }

      const verbose = process.argv.includes('--debug') || process.argv.includes('-d');

      if (verbose) {
        console.log(`[DEBUG] 开始校验文件: ${input}`);
        console.log(`[DEBUG] 规则目录: ${options.rules}`);
        console.log(`[DEBUG] 输出格式: ${options.format}`);
      }

      console.log(`校验文件: ${input}`);

      // 读取并校验记录
      const result: ValidationResult = await validateRecord(input, {
        rulesDir: options.rules,
      });

      if (options.format === 'json') {
        console.log(JSON.stringify(result, null, 2));
      } else {
        console.log(`\n校验结果:`);
        console.log(`  有效性: ${result.isValid ? '通过' : '未通过'}`);
        console.log(`  得分: ${result.score}/100`);
        console.log(`  问题数: ${result.issues.length}`);
        console.log(`  通过检查: ${result.passedChecks}`);
        console.log(`  失败检查: ${result.failedChecks}`);

        if (result.issues.length > 0) {
          console.log(`\n发现的问题:`);
          result.issues.forEach((issue: any, index: number) => {
            // 兼容 ValidationError 类型（使用 type 而非 severity）
            const severity = issue.type || issue.severity;
            const severityIcon =
              severity === 'error' ? '[错误]' : severity === 'warning' ? '[警告]' : '[提示]';
            console.log(`  ${index + 1}. ${severityIcon} ${issue.message}`);
            if (issue.location) {
              console.log(`     位置: ${issue.location}`);
            }
            if (issue.suggestedFix) {
              console.log(`     建议: ${issue.suggestedFix}`);
            }
          });
        }
      }

      // 输出总结
      console.log(`\n校验完成: ${result.isValid ? '通过' : '未通过'}`);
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
