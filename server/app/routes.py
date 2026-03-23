"""
routes package - API route handlers
病历Ghost Writer - API 路由处理器
"""

import uuid
import asyncio
from datetime import datetime
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse

from .models import (
    GenerateRequest,
    GenerateResponse,
    GenerationResult,
    TaskStatus,
    RecordType,
    BatchGenerateRequest,
    BatchGenerateResponse,
    ValidationError
)

# 创建路由
router = APIRouter(prefix="/api", tags=["generate"])

# 任务存储（实际应用中应使用数据库）
task_store: Dict[str, GenerationResult] = {}
task_queue: asyncio.Queue = asyncio.Queue()


def simulate_llm_generation(request: GenerateRequest) -> tuple[str, Optional[List[ValidationError]]]:
    """
    模拟LLM生成病历内容（实际应用中调用真实LLM API）
    """
    # 这里使用规则模拟生成，实际应调用LLM
    department = request.department or "内科"
    record_type = request.record_type

    content = f"""# {record_type.value.upper()}

## 患者信息
- 姓名：{request.patient_name or "患者"}
- 年龄：{request.age or "未知"}
- 性别：{request.gender or "未知"}

## 主诉
{request.chief_complaint}

## 现病史
{request.present_illness}

## 既往史
{request.past_history or "无特殊记录"}

## 体格检查
{request.physical_exam or "体检未见明显异常"}

## 辅助检查
{request.auxiliary_exams or "检查结果见附件"}

## 初步诊断
{request.diagnosis or "待查"}

## 诊疗计划
1. 进一步完善相关检查
2. 对症支持治疗
3. 密切观察病情变化
4. 根据检查结果调整诊疗方案

---
*本记录由AI辅助生成，仅供参考*
*生成时间：{datetime.now().strftime("%Y-%m-%d %H:%M:%S")}*"""

    # 简单模拟校验结果
    validations = []
    if not request.diagnosis:
        validations.append(ValidationError(
            code="DIA001",
            message="缺少初步诊断信息",
            severity="warning",
            section="诊断部分"
        ))

    return content, validations


async def process_generation_task(task_id: str, request: GenerateRequest):
    """
    异步处理生成任务
    """
    try:
        # 更新任务状态为处理中
        task_store[task_id].status = TaskStatus.PROCESSING
        task_store[task_id].completed_at = datetime.now()

        # 模拟LLM生成
        content, validations = simulate_llm_generation(request)

        # 更新任务状态为完成
        task_store[task_id].status = TaskStatus.COMPLETED
        task_store[task_id].generated_content = content
        task_store[task_id].validation_results = (
            [v.model_dump() for v in validations] if validations else None
        )
        task_store[task_id].has_issues = len(validations or []) > 0
        task_store[task_id].model_used = request.model_name or "simulated"
        task_store[task_id].tokens_used = len(content) // 3  # 粗略估计

    except Exception as e:
        task_store[task_id].status = TaskStatus.FAILED
        task_store[task_id].message = str(e)
        task_store[task_id].completed_at = datetime.now()


@router.post("/generate", response_model=GenerateResponse)
async def generate_record(
    request: GenerateRequest,
    background_tasks: BackgroundTasks
):
    """
    病历生成端点
    接收检查结果，生成符合医学逻辑的病程记录
    """
    # 生成任务ID
    task_id = str(uuid.uuid4())

    # 创建任务记录
    task = GenerationResult(
        task_id=task_id,
        status=TaskStatus.PENDING,
        created_at=datetime.now()
    )
    task_store[task_id] = task

    # 异步处理任务
    background_tasks.add_task(process_generation_task, task_id, request)

    # 返回任务信息
    return GenerateResponse(
        task_id=task_id,
        status=TaskStatus.PENDING,
        created_at=task.created_at
    )


@router.post("/generate/batch", response_model=BatchGenerateResponse)
async def generate_batch(
    request: BatchGenerateRequest,
    background_tasks: BackgroundTasks
):
    """
    批量病历生成端点
    支持批量输入，批量生成病历
    """
    job_id = str(uuid.uuid4())
    tasks = []

    for req in request.items:
        task_id = str(uuid.uuid4())
        task = GenerationResult(
            task_id=task_id,
            status=TaskStatus.PENDING,
            created_at=datetime.now()
        )
        task_store[task_id] = task

        # 异步处理每个任务
        background_tasks.add_task(process_generation_task, task_id, req)

        tasks.append(GenerateResponse(
            task_id=task_id,
            status=TaskStatus.PENDING,
            created_at=task.created_at
        ))

    return BatchGenerateResponse(
        job_id=job_id,
        total_count=len(request.items),
        accepted_count=len(request.items),
        tasks=tasks
    )


@router.get("/generate/{task_id}", response_model=GenerationResult)
async def get_generation_result(task_id: str):
    """
    查询生成结果端点
    根据任务ID查询生成状态和结果
    """
    if task_id not in task_store:
        raise HTTPException(
            status_code=404,
            detail=f"任务 {task_id} 不存在"
        )

    return task_store[task_id]


@router.get("/generate/{task_id}/content")
async def get_generation_content(task_id: str):
    """
    获取生成内容端点
    返回生成的病历原文
    """
    if task_id not in task_store:
        raise HTTPException(
            status_code=404,
            detail=f"任务 {task_id} 不存在"
        )

    task = task_store[task_id]
    if task.status != TaskStatus.COMPLETED:
        raise HTTPException(
            status_code=400,
            detail=f"任务状态为 {task.status.value}，无法获取内容"
        )

    if not task.generated_content:
        raise HTTPException(
            status_code=404,
            detail="未生成内容"
        )

    return {
        "task_id": task_id,
        "status": task.status.value,
        "content": task.generated_content,
        "validation_results": task.validation_results
    }


@router.get("/tasks", response_model=List[GenerateResponse])
async def list_tasks(
    status: Optional[str] = None,
    limit: int = 10,
    offset: int = 0
):
    """
    任务列表端点
    查询所有任务或按状态过滤
    """
    tasks = list(task_store.values())

    if status:
        tasks = [t for t in tasks if t.status.value == status]

    # 分页
    total = len(tasks)
    tasks = tasks[offset:offset + limit]

    return [
        GenerateResponse(
            task_id=t.task_id,
            status=t.status,
            created_at=t.created_at
        )
        for t in tasks
    ]


@router.get("/stats")
async def get_stats():
    """
    统计信息端点
    返回任务统计信息
    """
    pending = sum(1 for t in task_store.values() if t.status == TaskStatus.PENDING)
    processing = sum(1 for t in task_store.values() if t.status == TaskStatus.PROCESSING)
    completed = sum(1 for t in task_store.values() if t.status == TaskStatus.COMPLETED)
    failed = sum(1 for t in task_store.values() if t.status == TaskStatus.FAILED)

    return {
        "total_tasks": len(task_store),
        "pending": pending,
        "processing": processing,
        "completed": completed,
        "failed": failed,
        "timestamp": datetime.now().isoformat()
    }


# 清理过期任务（可选）
@router.delete("/generate/{task_id}")
async def delete_task(task_id: str):
    """
    删除任务记录端点
    """
    if task_id not in task_store:
        raise HTTPException(
            status_code=404,
            detail=f"任务 {task_id} 不存在"
        )

    del task_store[task_id]
    return {"message": f"任务 {task_id} 已删除"}
