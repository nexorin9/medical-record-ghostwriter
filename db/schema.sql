-- 病历 Ghost Writer 数据库 Schema
-- SQLite 数据库结构定义

-- 1. 患者信息表
CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id TEXT UNIQUE NOT NULL,          -- 医院患者ID
    patient_name TEXT,                        -- 患者姓名
    age INTEGER,                              -- 年龄
    gender TEXT CHECK(gender IN ('男', '女')), -- 性别
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, -- 创建时间
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP  -- 更新时间
);

-- 2. 病历记录表
CREATE TABLE IF NOT EXISTS medical_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    record_id TEXT UNIQUE NOT NULL,           -- 记录唯一ID
    patient_id TEXT NOT NULL,                 -- 关联患者ID
    record_type TEXT NOT NULL DEFAULT '病程记录', -- 记录类型：入院记录、病程记录、出院记录等
    chief_complaint TEXT,                     -- 主诉
    history_of_present_illness TEXT,          -- 现病史
    check_results TEXT,                       -- 检查结果(JSON存储)
    generated_content TEXT,                   -- 生成的病历内容
    diagnosis_analysis TEXT,                  -- 诊断分析
    disease_progression TEXT,                 -- 病程演化
    advice TEXT,                              -- 医嘱建议
    metadata TEXT,                            -- 元数据(JSON存储)
    status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'reviewed', 'final')), -- 状态
    created_at TEXT DEFAULT CURRENT_TIMESTAMP, -- 创建时间
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP, -- 更新时间
    FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
);

-- 3. 病历版本历史表
CREATE TABLE IF NOT EXISTS record_versions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    record_id TEXT NOT NULL,                  -- 关联的记录ID
    version INTEGER NOT NULL,                 -- 版本号
    content TEXT NOT NULL,                    -- 版本内容
    changed_by TEXT DEFAULT 'system',         -- 变更者
    changed_at TEXT DEFAULT CURRENT_TIMESTAMP, -- 变更时间
    FOREIGN KEY (record_id) REFERENCES medical_records(record_id)
);

-- 4. 操作日志表
CREATE TABLE IF NOT EXISTS operation_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    operation_type TEXT NOT NULL,             -- 操作类型：generate, update, delete等
    target_type TEXT,                         -- 目标类型：patient, record等
    target_id TEXT,                           -- 目标ID
    details TEXT,                             -- 详细信息(JSON)
    user_id TEXT DEFAULT 'system',            -- 操作用户
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 5. 导出记录表
CREATE TABLE IF NOT EXISTS export_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    record_id TEXT NOT NULL,                  -- 关联的病历记录ID
    export_format TEXT NOT NULL,              -- 导出格式：json, md, txt等
    export_path TEXT,                         -- 导出路径
    exported_at TEXT DEFAULT CURRENT_TIMESTAMP, -- 导出时间
    user_id TEXT DEFAULT 'system',            -- 导出用户
    FOREIGN KEY (record_id) REFERENCES medical_records(record_id)
);

-- 索引优化
CREATE INDEX IF NOT EXISTS idx_patients_patient_id ON patients(patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_record_id ON medical_records(record_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_patient_id ON medical_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_record_versions_record_id ON record_versions(record_id);
CREATE INDEX IF NOT EXISTS idx_operation_logs_created_at ON operation_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_export_records_record_id ON export_records(record_id);
