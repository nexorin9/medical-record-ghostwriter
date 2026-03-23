"""
models package - Data models and schemas
病历Ghost Writer - 数据模型
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


class TaskStatus(str, Enum):
    """任务状态枚举"""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class RecordType(str, Enum):
    """病历文书类型"""
    ADMISSION = "admission"          # 入院记录
    PROGRESS_NOTE = "progress_note"  # 病程记录
    DISCHARGE_RECORD = "discharge_record"  # 出院记录
    EMERGENCY_RECORD = "emergency_record"    # 急诊记录


class GenerateRequest(BaseModel):
    """病历生成请求模型"""
    # 基本信息
    patient_id: Optional[str] = Field(None, description="患者ID")
    patient_name: Optional[str] = Field(None, description="患者姓名")
    age: Optional[int] = Field(None, description="年龄")
    gender: Optional[str] = Field(None, description="性别")

    # 检查结果信息
    chief_complaint: str = Field(..., description="主诉")
    present_illness: str = Field(..., description="现病史")
    past_history: Optional[str] = Field(None, description="既往史")
    physical_exam: Optional[str] = Field(None, description="体格检查")
    auxiliary_exams: Optional[str] = Field(None, description="辅助检查")

    # 生成配置
    record_type: RecordType = Field(default=RecordType.PROGRESS_NOTE, description="病历文书类型")
    department: Optional[str] = Field(None, description="科室（内科、外科、急诊科等）")
    diagnosis: Optional[str] = Field(None, description="初步诊断")

    # AI配置
    model_name: Optional[str] = Field(None, description="使用的AI模型名称")
    temperature: Optional[float] = Field(default=0.7, ge=0.0, le=1.0, description="生成温度")
    max_tokens: Optional[int] = Field(default=2000, description="最大生成token数")

    # 其他选项
    preserve_section: Optional[str] = Field(None, description="需要保留的原文内容")


class GenerateResponse(BaseModel):
    """病历生成响应模型"""
    task_id: str = Field(..., description="任务ID")
    status: TaskStatus = Field(..., description="任务状态")
    created_at: datetime = Field(..., description="创建时间")
    completed_at: Optional[datetime] = Field(None, description="完成时间")


class GenerationResult(BaseModel):
    """生成结果模型"""
    task_id: str = Field(..., description="任务ID")
    status: TaskStatus = Field(..., description="任务状态")
    message: Optional[str] = Field(None, description="消息（失败时）")
    created_at: datetime = Field(..., description="创建时间")
    completed_at: Optional[datetime] = Field(None, description="完成时间")

    # 生成内容
    generated_content: Optional[str] = Field(None, description="生成的病历内容")
    record_type: RecordType = Field(..., description="病历文书类型")
    department: Optional[str] = Field(None, description="科室")

    # 校验结果
    validation_results: Optional[List[Dict[str, Any]]] = Field(
        None, description="校验结果列表"
    )
    has_issues: bool = Field(False, description="是否有潜在问题")

    # 元数据
    model_used: Optional[str] = Field(None, description="使用的模型")
    tokens_used: Optional[int] = Field(None, description="使用的token数")


class ValidationError(BaseModel):
    """校验错误模型"""
    code: str = Field(..., description="错误代码")
    message: str = Field(..., description="错误消息")
    severity: str = Field(..., description="严重程度：info/warning/error")
    section: Optional[str] = Field(None, description="问题所在章节")


class BatchGenerateRequest(BaseModel):
    """批量生成请求模型"""
    items: List[GenerateRequest] = Field(..., description="生成任务列表")
    on_complete: Optional[str] = Field(None, description="完成时的回调URL")


class BatchGenerateResponse(BaseModel):
    """批量生成响应模型"""
    job_id: str = Field(..., description="批量任务ID")
    total_count: int = Field(..., description="总任务数")
    accepted_count: int = Field(..., description="已接受任务数")
    tasks: List[GenerateResponse] = Field(..., description="任务响应列表")


class HealthCheckResponse(BaseModel):
    """健康检查响应模型"""
    status: str = Field(..., description="状态")
    service: str = Field(..., description="服务名称")
    version: str = Field(..., description="版本")
    timestamp: datetime = Field(..., description="时间戳")


class APITokenRequest(BaseModel):
    """API令牌请求模型"""
    api_key: str = Field(..., description="API密钥")


class APITokenResponse(BaseModel):
    """API令牌响应模型"""
    token: str = Field(..., description="访问令牌")
    expires_in: int = Field(..., description="过期时间（秒）")
