// vitest 配置
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.spec.ts'],
    exclude: ['tests/**/*.e2e.test.ts'],
    // 配置原生模块处理
    server: {
      deps: {
        external: ['sqlite3']
      }
    },
    // Mock sqlite 模块以避免原生模块加载问题
    mockTerms: ['sqlite'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'tests/',
        '**/*.d.ts',
        '**/__tests__/**'
      ]
    }
  },
  resolve: {
    alias: {
      '@': new URL('./', import.meta.url).pathname
    }
  }
});
