"""
Medical Record GhostWriter - FastAPI Application
病历Ghost Writer - Web 服务

从检查结果自动生成符合医学逻辑的病程演化路径
"""

__version__ = "0.1.0"
__author__ = "ChaosForge"

import os
import sys
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse

# 添加项目目录到路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import __version__, __author__
from app.routes import router as generate_router

# 创建 FastAPI 应用
app = FastAPI(
    title="Medical Record GhostWriter API",
    description="从检查结果自动生成符合医学逻辑的病程演化路径",
    version=__version__,
    docs_url="/docs",
    redoc_url="/redoc"
)

# 配置 CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 允许所有来源，生产环境应限制
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    """健康检查端点"""
    return {
        "status": "healthy",
        "service": "Medical Record GhostWriter",
        "version": __version__,
        "author": __author__
    }


@app.get("/")
async def root():
    """根端点"""
    return {
        "service": "Medical Record GhostWriter",
        "version": __version__,
        "description": "从检查结果自动生成符合医学逻辑的病程演化路径",
        "docs": "/docs",
        "health": "/health"
    }


@app.get("/api/status")
async def api_status():
    """API 状态端点"""
    return {
        "status": "running",
        "version": __version__,
        "timestamp": "2026-03-24T00:00:00Z"
    }


# 注册路由
app.include_router(generate_router)


def main():
    """启动 FastAPI 服务"""
    print(f"Medical Record GhostWriter v{__version__}")
    print(f"Author: {__author__}")
    print("Starting server...")

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=False
    )


if __name__ == "__main__":
    main()
