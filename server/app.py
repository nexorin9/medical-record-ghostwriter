"""
Medical Record GhostWriter - FastAPI Application
病历Ghost Writer - Web 服务

从检查结果自动生成符合医学逻辑的病程演化路径
"""

__version__ = "0.1.0"
__author__ = "ChaosForge"

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, Enum
from typing import Optional, List, Dict, Any
from enum import Enum as PyEnum
import os
import json
from datetime import datetime
import uuid

# 创建 FastAPI 应用
app = FastAPI(
    title="Medical Record GhostWriter API",
    description="病历Ghost Writer - 从检查结果自动生成符合医学逻辑的病程演化路径",
    version=__version__
)

# 配置 CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 静态文件服务
@app.get("/")
async def read_root():
    """根路径 - 重定向到静态页面"""
    return {"message": "Medical Record GhostWriter API", "version": __version__}

@app.get("/health")
async def health_check():
    """健康检查端点"""
    return {
        "status": "healthy",
        "version": __version__,
        "timestamp": datetime.now().isoformat()
    }

# ==================== 数据模型 ====================

# 科室枚举
class DepartmentType(str, PyEnum):
    INTERNAL = "internal"
    SURGERY = "surgery"
    EMERGENCY = "emergency"
    PEDIATRICS = "pediatrics"
    OBSTETRICS = "obstetrics"
    ORL = "orl"
    OPTHALMOLOGY = "ophthalmology"
    DERMATOLOGY = "dermatology"

# 病历文书类型枚举
class RecordType(str, PyEnum):
    ADMISSION_NOTE = "admission_note"
    PROGRESS_NOTE = "progress_note"
    DISCHARGE_NOTE = "discharge_note"
    OPERATIVE_NOTE = "operative_note"
    EMERGENCY_NOTE = "emergency_note"
    TRANSFER_NOTE = "transfer_note"
    DEATH_NOTE = "death_note"

# 患者信息
class PatientInfo(BaseModel):
    patientId: str
    name: str
    gender: str
    age: int
    ageDetail: Optional[str] = None
    birthDate: Optional[str] = None
    marriageStatus: str
    occupation: str
    address: str
    phoneNumber: str

# 就诊信息
class VisitInfo(BaseModel):
    admissionDate: str
    admissionPath: str
    admissionDepartment: str
    admissionDiagnosis: str

# 辅助检查
class AssistantExam(BaseModel):
    examType: str
    examDate: str
    examResult: str
    examDepartment: str

# 诊断信息
class Diagnosis(BaseModel):
    code: str
    name: str
    certainty: str
    admissionDate: str

class Diagnoses(BaseModel):
    primaryDiagnosis: Diagnosis
    secondaryDiagnoses: List[Diagnosis] = []

# 病历记录基类
class MedicalRecord(BaseModel):
    recordType: str
    recordId: str
    recordDateTime: str
    recordProvider: str
    patientInfo: PatientInfo
    visitInfo: VisitInfo
    chiefComplaint: str
    historyOfPresentIllness: Dict[str, Any]
    pastHistory: Dict[str, Any]
    systemicReview: Dict[str, Any]
    physicalExam: Dict[str, Any]
    assistantExams: List[AssistantExam] = []
    diagnoses: Diagnoses
    admissionOrders: List[str] = []

# 模板元信息
class TemplateMeta(BaseModel):
    id: str
    name: str
    department: DepartmentType
    recordType: RecordType
    description: str
    version: str
    author: Optional[str] = None
    updatedAt: str

# 科室模板信息
class DepartmentTemplateInfo(BaseModel):
    meta: TemplateMeta
    sections: List[Dict[str, Any]] = []

# API 响应模型
class ApiResponse(BaseModel):
    success: bool
    data: Optional[Any] = None
    error: Optional[str] = None

class TemplateListResponse(BaseModel):
    success: bool
    templates: List[Dict[str, Any]]
    total: int
    departments: List[str]

class TemplateDetailResponse(BaseModel):
    success: bool
    template: Optional[Dict[str, Any]]
    error: Optional[str] = None

# ==================== 模板管理 API ====================

# 内置模板数据（示例）
BUILTIN_TEMPLATES: List[Dict[str, Any]] = []

def load_builtin_templates():
    """加载内置模板"""
    # 内科 - 呼吸系统
    BUILTIN_TEMPLATES.append({
        "id": "IR-20260324-001",
        "name": "社区获得性肺炎",
        "department": "internal",
        "recordType": "admission_note",
        "recordId": "IR-20260324-001",
        "recordDateTime": "2026-03-24T09:00:00",
        "recordProvider": "张医生",
        "patientInfo": {
            "patientId": "IP20260324001",
            "name": "李明",
            "gender": "男",
            "age": 45,
            "marriageStatus": "已婚",
            "occupation": "教师",
            "address": "XX市XX区XX街道",
            "phoneNumber": "138****1234"
        },
        "visitInfo": {
            "admissionDate": "2026-03-24",
            "admissionPath": "门诊入院",
            "admissionDepartment": "呼吸内科",
            "admissionDiagnosis": "社区获得性肺炎"
        },
        "chiefComplaint": "咳嗽、咳痰伴发热3天",
        "historyOfPresentIllness": {
            "onsetTrigger": "受凉后",
            "onsetTime": "3天前",
            "symptomDescription": "咳嗽，咳白色泡沫样痰，伴发热，最高体温39.2℃，伴有少量胸闷。",
            "symptomProgression": "自服退热药物后体温可暂时下降，但反复升高，咳嗽症状未见明显缓解。",
            "diagnosisAndTreatment": "在外院就诊，查胸片提示右下肺感染，给予头孢类抗生素静滴，症状稍有加重。",
            "otherRelevantHistory": "无明显诱因情况下出现上述症状，病来精神食欲尚可，大小便正常。"
        },
        "pastHistory": {
            "pastIllness": "高血压病史5年，平时服用降压药物，血压控制尚可。无糖尿病、冠心病史。",
            "surgeryHistory": "无重大手术史。",
            "injuryHistory": "无外伤史。",
            "bloodTransfusionHistory": "无输血史。",
            "vaccineHistory": "预防接种史不详。",
            "allergyHistory": "无药物及食物过敏史。",
            "habits": "偶有饮酒，已戒烟10年。"
        },
        "systemicReview": {
            "respiratory": "否认慢性咳嗽、咳痰、呼吸困难史。",
            "cardiovascular": "否认心悸、胸痛、下肢水肿史。",
            "digestive": "否认呕血、黑便、腹泻史。",
            "urinary": "否认尿频、尿急、尿痛史。",
            "hematologic": "否认皮肤粘膜出血、贫血史。",
            "endocrine": "否认多饮、多食、多尿、体重明显减轻史。",
            "musculoskeletal": "否认关节肿痛、肌肉萎缩史。",
            "nervous": "否认头痛、眩晕、意识障碍、肢体偏瘫史。",
            "sexuallyTransmitted": "否认不洁性生活史。"
        },
        "physicalExam": {
            "vitalSigns": {
                "temperature": "38.5℃",
                "pulse": "88次/分",
                "respiratoryRate": "20次/分",
                "bloodPressure": "135/85mmHg",
                "weight": "70kg",
                "height": "172cm",
                "bmi": "23.7"
            },
            "generalCondition": "神志清，精神可，自动体位。皮肤黏膜无黄染、无出血点，浅表淋巴结未触及肿大。",
            "skin_andAppendages": "皮肤黏膜无黄染、无出血点，浅表淋巴结未触及肿大。",
            "head_andOrgans": "头颅无畸形，眼耳鼻无异常，咽部充血，双肺呼吸音粗。",
            "neck": "颈软，气管居中，甲状腺未触及肿大。",
            "chest": "胸廓对称，双肺呼吸音粗，右下肺可闻及湿啰音。",
            "abdomen": "腹平软，无压痛、反跳痛，肝脾未触及，肠鸣音正常。",
            "spine_andLimbs": "脊柱生理弯曲存在，四肢活动自如，双下肢无水肿。",
            "nervousSystem": "Mind: 正常；Cranial nerves: 正常；Motor: 正常；Sensory: 正常；Reflexes: 正常；Gait: 正常"
        },
        "assistantExams": [
            {
                "examType": "胸部X线",
                "examDate": "2026-03-23",
                "examResult": "右下肺可见斑片状阴影，边缘模糊，考虑社区获得性肺炎。",
                "examDepartment": "放射科"
            },
            {
                "examType": "血常规",
                "examDate": "2026-03-23",
                "examResult": "WBC 12.5×10^9/L，N 85%，Hb 135g/L，PLT 280×10^9/L。",
                "examDepartment": "检验科"
            }
        ],
        "diagnoses": {
            "primaryDiagnosis": {
                "code": "J18.900",
                "name": "社区获得性肺炎",
                "certainty": "临床诊断",
                "admissionDate": "2026-03-24"
            },
            "secondaryDiagnoses": []
        },
        "admissionOrders": [
            "呼吸内科护理常规",
            "一级护理",
            "低盐低脂饮食",
            "青霉素皮试",
            "头孢曲松 2.0g 静脉滴注 bid",
            "氨溴索 30mg 口服 tid"
        ]
    })

# 加载内置模板
load_builtin_templates()

@app.get("/api/templates", response_model=TemplateListResponse)
async def list_templates(
    department: Optional[str] = None,
    record_type: Optional[str] = None
):
    """
    列出所有可用的病历模板
    """
    templates = BUILTIN_TEMPLATES.copy()

    # 按科室筛选
    if department:
        templates = [t for t in templates if t.get("department") == department]

    # 按文书类型筛选
    if record_type:
        templates = [t for t in templates if t.get("recordType") == record_type]

    # 提取唯一科室
    departments = list(set(t.get("department", "unknown") for t in templates))

    return TemplateListResponse(
        success=True,
        templates=templates,
        total=len(templates),
        departments=departments
    )

@app.get("/api/templates/{template_id}", response_model=TemplateDetailResponse)
async def get_template(template_id: str):
    """
    获取指定模板的详细信息
    """
    for template in BUILTIN_TEMPLATES:
        if template.get("recordId") == template_id or template.get("id") == template_id:
            return TemplateDetailResponse(success=True, template=template)

    raise HTTPException(status_code=404, detail=f"Template {template_id} not found")

@app.get("/api/templates/departments")
async def list_departments():
    """
    列出所有科室
    """
    departments = [
        {"id": "internal", "name": "内科", "description": "内科系统疾病诊疗"},
        {"id": "surgery", "name": "外科", "description": "外科系统疾病诊疗"},
        {"id": "emergency", "name": "急诊科", "description": "急危重症抢救"},
        {"id": "pediatrics", "name": "儿科", "description": "儿童疾病诊疗"},
        {"id": "obstetrics", "name": "妇产科", "description": "妇产科疾病诊疗"},
        {"id": "orl", "name": "耳鼻喉科", "description": "耳鼻咽喉科疾病诊疗"},
        {"id": "ophthalmology", "name": "眼科", "description": "眼科疾病诊疗"},
        {"id": "dermatology", "name": "皮肤科", "description": "皮肤科疾病诊疗"}
    ]
    return {"success": True, "departments": departments}

@app.get("/api/templates/department/{department_id}")
async def get_department_templates(department_id: str):
    """
    获取指定科室的所有模板
    """
    templates = [t for t in BUILTIN_TEMPLATES if t.get("department") == department_id]
    return {
        "success": True,
        "department": department_id,
        "templates": templates,
        "total": len(templates)
    }

@app.post("/api/templates", response_model=ApiResponse)
async def create_template(template: Dict[str, Any], background_tasks: BackgroundTasks):
    """
    创建新模板（后台保存到文件）
    """
    try:
        template_id = template.get("recordId") or template.get("id")
        if not template_id:
            raise ValueError("Template must have an ID")

        # 后台保存到文件
        background_tasks.add_task(save_template_to_file, template)

        return ApiResponse(success=True, data={"id": template_id}, error=None)
    except Exception as e:
        return ApiResponse(success=False, error=str(e))

async def save_template_to_file(template: Dict[str, Any]):
    """
    保存模板到文件（后台任务）
    """
    templates_dir = os.environ.get("TEMPLATES_DIR", "./templates/custom")
    os.makedirs(templates_dir, exist_ok=True)

    template_id = template.get("recordId") or template.get("id")
    file_path = os.path.join(templates_dir, f"{template_id}.json")

    with open(file_path, "w", encoding="utf-8") as f:
        json.dump(template, f, ensure_ascii=False, indent=2)

@app.delete("/api/templates/{template_id}", response_model=ApiResponse)
async def delete_template(template_id: str, background_tasks: BackgroundTasks):
    """
    删除模板
    """
    try:
        background_tasks.add_task(delete_template_from_file, template_id)
        return ApiResponse(success=True, data={"id": template_id}, error=None)
    except Exception as e:
        return ApiResponse(success=False, error=str(e))

async def delete_template_from_file(template_id: str):
    """
    删除模板文件（后台任务）
    """
    templates_dir = os.environ.get("TEMPLATES_DIR", "./templates/custom")
    file_path = os.path.join(templates_dir, f"{template_id}.json")

    if os.path.exists(file_path):
        os.remove(file_path)

@app.get("/api/templates/stats")
async def get_template_stats():
    """
    获取模板统计信息
    """
    stats = {
        "total": len(BUILTIN_TEMPLATES),
        "by_department": {},
        "by_record_type": {}
    }

    for template in BUILTIN_TEMPLATES:
        dept = template.get("department", "unknown")
        record_type = template.get("recordType", "unknown")

        stats["by_department"][dept] = stats["by_department"].get(dept, 0) + 1
        stats["by_record_type"][record_type] = stats["by_record_type"].get(record_type, 0) + 1

    return {"success": True, "stats": stats}
