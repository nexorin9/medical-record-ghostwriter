// UUID工具模块

/**
 * 生成UUID v4
 */
export function generateUUID(): string {
  // 简单的UUID v4实现
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * 基于时间戳的唯一ID生成器
 */
export class TimestampUUIDGenerator {
  private counter: number = 0;

  public generate(prefix: string = ''): string {
    const timestamp = Date.now().toString(36);
    const randomPart = Math.random().toString(36).substring(2, 8);
    this.counter = (this.counter + 1) % 1000;
    return `${prefix}${timestamp}${randomPart}${this.counter.toString().padStart(3, '0')}`;
  }
}

/**
 * 简单的随机字符串生成器
 */
export class RandomStringGenerator {
  private chars: string = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

  constructor(private prefix: string = '', private length: number = 8) {}

  public generate(): string {
    let result = this.prefix;
    for (let i = 0; i < this.length; i++) {
      result += this.chars.charAt(Math.floor(Math.random() * this.chars.length));
    }
    return result;
  }
}

/**
 * 患者ID生成器
 */
export class PatientIdGenerator {
  private prefix: string;

  constructor(prefix: string = 'PAT') {
    this.prefix = prefix;
  }

  public generate(): string {
    const timestamp = Date.now().toString(36);
    const randomPart = Math.random().toString(36).substring(2, 6);
    return `${this.prefix}${timestamp}${randomPart}`;
  }
}
