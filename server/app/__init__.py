"""
app package - Core application logic
病历Ghost Writer - Web 服务核心逻辑
"""

__version__ = "0.1.0"
__author__ = "ChaosForge"

from . import routes
from . import models

__all__ = ['routes', 'models', '__version__', '__author__']
