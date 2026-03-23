#!/usr/bin/env node

/**
 * medical-record-ghostwriter - CLI 入口
 * 病历Ghost Writer - 从检查结果自动生成符合医学逻辑的病程演化路径
 */

import { Command } from 'commander';
import { generateCommand } from './generate.js';
import { validateCommand } from './validate.js';
import { templateCommand } from './template.js';
import { dbCommand } from './database.js';

const program = new Command();

program
  .name('med-ghost')
  .description('病历Ghost Writer - 从检查结果自动生成符合医学逻辑的病程演化路径')
  .version('0.1.0');

// 全局选项
program
  .option('-d, --debug', '启用调试模式，输出详细日志')
  .option('-q, --quiet', '静默模式，仅输出错误');

// 添加子命令
program.addCommand(generateCommand());
program.addCommand(validateCommand());
program.addCommand(templateCommand());
program.addCommand(dbCommand());

// 检测是否在测试环境中
const isTest = typeof process.env.VITEST === 'string';

// 错误处理：在解析后捕获未捕获的错误
program.hook('postAction', async (actionCommand: any) => {
  const debug = actionCommand.opts()?.debug;
  const quiet = actionCommand.opts()?.quiet;

  if (debug) {
    console.log('[DEBUG] 命令执行完成:', actionCommand.name());
  }
});

// 捕获未处理的异常
process.on('uncaughtException', (error: Error) => {
  console.error('[未捕获错误]', error.message);
  if (process.argv.includes('--debug') || process.argv.includes('-d')) {
    console.error('详细信息:', error);
  }
  process.exit(1);
});

process.on('unhandledRejection', (reason: any) => {
  console.error('[未处理的Promise拒绝]', reason);
  process.exit(1);
});

// 在测试环境中，不自动执行 parse
// 测试代码会手动调用命令函数
if (!isTest) {
  program.parse(process.argv);
}

// 导出 program 供测试使用
export { program };
