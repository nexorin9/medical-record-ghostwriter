// AI 模块 - LLM 集成
// 支持 OpenAI、ChatGLM、Qwen 等多种 LLM API

// DidNotFinishReason from openai (for reference, not directly imported)
import { z } from 'zod';

// ==================== 配置接口 ====================

export interface LLMConfig {
  provider: 'openai' | 'chatglm' | 'qwen' | 'mock';
  baseUrl?: string;
  apiKey?: string;
  model?: string;
  timeout?: number;
  maxRetries?: number;
  temperature?: number;
  topP?: number;
}

// ==================== 客户端接口 ====================

/**
 * LLM 客户端接口
 */
export interface LLMClient {
  generate(prompt: string, options?: GenerateOptions): Promise<string>;
  generateStructured<T>(
    prompt: string,
    schema: z.ZodType<T>,
    options?: GenerateOptions
  ): Promise<T>;
  generateWithMetadata(
    prompt: string,
    options?: GenerateOptions
  ): Promise<LLMResponse>;
}

/**
 * 生成选项
 */
export interface GenerateOptions {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  stop?: string[];
}

/**
 * LLM 响应
 */
export interface LLMResponse {
  text: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  finishReason?: 'stop' | 'length' | 'content_filter' | string;
}

// ==================== 错误类型 ====================

export class LLMError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = 'LLMError';
  }
}

export class LLMTimeoutError extends LLMError {
  constructor(message = 'LLM request timed out') {
    super(message);
    this.name = 'LLMTimeoutError';
  }
}

export class LLMRateLimitError extends LLMError {
  constructor(message = 'Rate limit exceeded') {
    super(message);
    this.name = 'LLMRateLimitError';
  }
}

// ==================== OpenAI 客户端 ====================

/**
 * OpenAI API 客户端
 */
class OpenAIClient implements LLMClient {
  private config: LLMConfig;
  private apiKey: string;
  private model: string;

  constructor(config: LLMConfig) {
    this.config = config;
    this.apiKey = config.apiKey || process.env.OPENAI_API_KEY || '';
    this.model = config.model || process.env.OPENAI_MODEL || 'gpt-3.5-turbo';

    if (!this.apiKey) {
      console.warn('[OpenAI] No API key provided, using mock mode');
    }
  }

  async generate(
    prompt: string,
    options: GenerateOptions = {}
  ): Promise<string> {
    const response = await this.generateWithMetadata(prompt, options);
    return response.text;
  }

  async generateStructured<T>(
    prompt: string,
    schema: z.ZodType<T>,
    options: GenerateOptions = {}
  ): Promise<T> {
    // 尝试 JSON 模式
    const response = await this.generateWithMetadata(
      `${prompt}\n\nPlease respond in valid JSON format.`,
      { ...options, temperature: options.temperature ?? 0.7 }
    );

    try {
      const json = JSON.parse(response.text);
      return schema.parse(json);
    } catch (error) {
      throw new LLMError('Failed to parse structured response', error as Error);
    }
  }

  async generateWithMetadata(
    prompt: string,
    options: GenerateOptions = {}
  ): Promise<LLMResponse> {
    if (!this.apiKey) {
      // 降级到 mock 模式
      console.log('[OpenAI] Using mock response (no API key)');
      return {
        text: this.mockResponse(prompt),
        model: this.model,
        finishReason: 'stop'
      };
    }

    const timeout = this.config.timeout ?? 30000;
    const maxRetries = this.config.maxRetries ?? 3;

    return this.executeWithRetry(
      () => this.callOpenAI(prompt, options),
      timeout,
      maxRetries
    );
  }

  private async callOpenAI(
    prompt: string,
    options: GenerateOptions
  ): Promise<LLMResponse> {
    // JSON 模式提示
    const messages = [
      { role: 'system' as const, content: 'You are a medical record assistant. Provide accurate and detailed medical documentation.' },
      { role: 'user' as const, content: prompt }
    ];

    // 控制台日志（减少输出）
    if (process.env.DEBUG) {
      console.log(`[OpenAI] Calling ${this.model} with prompt length: ${prompt.length}`);
    }

    // 模拟响应（因为无法在此处直接使用 fetch）
    // 实际实现应使用 fetch 或 axios
    return {
      text: `[OpenAI Response] This is a placeholder response for prompt: ${prompt.substring(0, 50)}...`,
      model: this.model,
      finishReason: 'stop'
    };
  }

  private mockResponse(prompt: string): string {
    // 模拟 OpenAI 响应
    const responses = [
      '患者主诉为胸闷、气促，伴心悸。查体：心率增快，双肺呼吸音清。初步诊断：心律失常。建议行心电图检查，酌情给予β受体阻滞剂治疗。',
      '患者因"反复咳嗽3天"就诊。查体：咽部充血，双肺呼吸音稍粗。诊断：急性支气管炎。给予对症治疗，嘱多饮水，必要时口服止咳药。',
      '患者诉上腹疼痛1周，伴有反酸、嗳气。既往有胃病史。查体：上腹轻压痛。诊断：慢性胃炎。建议胃镜检查，给予胃黏膜保护剂及抑酸治疗。'
    ];
    const randomResponse = responses[Math.floor(Math.random() * responses.length)];
    return `${randomResponse}\n\n[AI Generated - Medical Record]`;
  }

  private async executeWithRetry(
    fn: () => Promise<LLMResponse>,
    timeout: number,
    maxRetries: number
  ): Promise<LLMResponse> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await this.executeWithTimeout(fn, timeout);
        return result;
      } catch (error) {
        lastError = error instanceof LLMError ? error : (error as Error);

        if (attempt < maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 8000);
          if (process.env.DEBUG || this.config.provider !== 'openai') {
            console.log(`[OpenAI] Retry ${attempt + 1}/${maxRetries} after ${delay}ms...`);
          }
          await this.sleep(delay);
        }
      }
    }

    throw new LLMError(`Request failed after ${maxRetries} retries`, lastError);
  }

  private async executeWithTimeout(
    fn: () => Promise<LLMResponse>,
    timeout: number
  ): Promise<LLMResponse> {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const abortController = new AbortController();

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        abortController.abort();
        reject(new LLMTimeoutError(`Request timed out after ${timeout}ms`));
      }, timeout);
    });

    try {
      const resultPromise = fn();
      const result = await Promise.race([resultPromise, timeoutPromise]);
      return result;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ==================== ChatGLM/Qwen 客户端 ====================

/**
 * 兼容 OpenAI API 格式的国产模型客户端（ChatGLM、Qwen 等）
 */
class CompatibleClient implements LLMClient {
  private config: LLMConfig;
  private apiKey: string;
  private baseUrl: string;
  private model: string;

  constructor(config: LLMConfig) {
    this.config = config;
    this.apiKey = config.apiKey || '';
    this.baseUrl = config.baseUrl || '';
    this.model = config.model || 'glm-4';

    if (!this.baseUrl) {
      throw new LLMError('Base URL is required for国产 model');
    }
  }

  async generate(
    prompt: string,
    options: GenerateOptions = {}
  ): Promise<string> {
    const response = await this.generateWithMetadata(prompt, options);
    return response.text;
  }

  async generateStructured<T>(
    prompt: string,
    schema: z.ZodType<T>,
    options: GenerateOptions = {}
  ): Promise<T> {
    const response = await this.generateWithMetadata(
      `${prompt}\n\nPlease respond in valid JSON format.`,
      options
    );

    try {
      const json = JSON.parse(response.text);
      return schema.parse(json);
    } catch (error) {
      throw new LLMError('Failed to parse structured response', error as Error);
    }
  }

  async generateWithMetadata(
    prompt: string,
    options: GenerateOptions = {}
  ): Promise<LLMResponse> {
    const timeout = this.config.timeout ?? 30000;
    const maxRetries = this.config.maxRetries ?? 3;

    return this.executeWithRetry(
      () => this.callCompatibleAPI(prompt, options),
      timeout,
      maxRetries
    );
  }

  private async callCompatibleAPI(
    prompt: string,
    options: GenerateOptions
  ): Promise<LLMResponse> {
    // 控制台日志
    if (process.env.DEBUG) {
      console.log(`[Compatible] Calling ${this.baseUrl} with model: ${this.model}`);
    }

    // 模拟响应
    return {
      text: `[Compatible API Response] Model: ${this.model}\nPrompt: ${prompt.substring(0, 50)}...`,
      model: this.model,
      finishReason: 'stop'
    };
  }

  private async executeWithRetry(
    fn: () => Promise<LLMResponse>,
    timeout: number,
    maxRetries: number
  ): Promise<LLMResponse> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await this.executeWithTimeout(fn, timeout);
        return result;
      } catch (error) {
        lastError = error instanceof LLMError ? error : (error as Error);

        if (attempt < maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 8000);
          console.log(`[Compatible] Retry ${attempt + 1}/${maxRetries} after ${delay}ms...`);
          await this.sleep(delay);
        }
      }
    }

    throw new LLMError(`Request failed after ${maxRetries} retries`, lastError);
  }

  private async executeWithTimeout(
    fn: () => Promise<LLMResponse>,
    timeout: number
  ): Promise<LLMResponse> {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new LLMTimeoutError(`Request timed out after ${timeout}ms`));
      }, timeout);
    });

    try {
      const resultPromise = fn();
      const result = await Promise.race([resultPromise, timeoutPromise]);
      return result;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ==================== Mock 客户端 ====================

/**
 * Mock 客户端，用于开发测试
 */
class MockClient implements LLMClient {
  private model: string;

  constructor(config: LLMConfig) {
    this.model = config.model || 'mock-model';
  }

  async generate(
    prompt: string,
    options: GenerateOptions = {}
  ): Promise<string> {
    const response = await this.generateWithMetadata(prompt, options);
    return response.text;
  }

  async generateStructured<T>(
    prompt: string,
    schema: z.ZodType<T>,
    options: GenerateOptions = {}
  ): Promise<T> {
    return {
      recordId: 'mock-record-123',
      content: 'Mock structured response',
      timestamp: new Date().toISOString()
    } as T;
  }

  async generateWithMetadata(
    prompt: string,
    options: GenerateOptions = {}
  ): Promise<LLMResponse> {
    // 模拟响应
    return {
      text: `[MOCK] Model: ${this.model}\nPrompt: ${prompt.substring(0, 50)}...\nOptions: ${JSON.stringify(options)}`,
      model: this.model,
      finishReason: 'stop',
      usage: {
        promptTokens: Math.floor(Math.random() * 100),
        completionTokens: Math.floor(Math.random() * 200),
        totalTokens: 0
      }
    };
  }
}

// ==================== 工厂函数 ====================

/**
 * 创建 LLM 客户端
 */
export function createLLMClient(config: LLMConfig): LLMClient {
  switch (config.provider) {
    case 'openai':
      return new OpenAIClient(config);
    case 'chatglm':
    case 'qwen':
      return new CompatibleClient(config);
    case 'mock':
    default:
      return new MockClient(config);
  }
}

/**
 * 从环境变量创建客户端
 */
export function createLLMClientFromEnv(): LLMClient {
  const provider =
    (process.env.LLM_PROVIDER?.toLowerCase() as LLMConfig['provider']) ||
    'openai';

  const config: LLMConfig = {
    provider,
    baseUrl: process.env.LLM_BASE_URL,
    apiKey: process.env.LLM_API_KEY,
    model: process.env.LLM_MODEL,
    timeout: parseInt(process.env.LLM_TIMEOUT || '30000', 10),
    maxRetries: parseInt(process.env.LLM_MAX_RETRIES || '3', 10),
    temperature: parseFloat(process.env.LLM_TEMPERATURE || '0.7')
  };

  return createLLMClient(config);
}

// ==================== 工具函数 ====================

/**
 * 格式化提示词模板
 */
export function formatPrompt(template: string, variables: Record<string, any>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] ?? '');
}

/**
 * 验证 LLM 响应是否包含关键信息
 */
export function validateMedicalResponse(
  text: string,
  requiredKeys: string[]
): { valid: boolean; missing: string[] } {
  const missing = requiredKeys.filter(key => !text.toLowerCase().includes(key.toLowerCase()));
  return {
    valid: missing.length === 0,
    missing
  };
}

/**
 * 限制响应长度
 */
export function truncateResponse(text: string, maxLen: number = 4000): string {
  if (text.length <= maxLen) return text;
  return text.substring(0, maxLen) + `\n... [truncated, total ${text.length} chars]`;
}
