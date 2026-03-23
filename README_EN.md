# Medical Record Ghost Writer

Generate medically consistent disease progression pathways from examination results, turning "medical record documentation" into "AI-generated scripts"

## Project Overview

Medical Record Ghost Writer is an intelligent medical record generation tool that analyzes examination result data to automatically generate medically consistent disease progression pathways. It can:

- **Intelligent Analysis of Examination Results**: Automatically extract key medical indicators and abnormal values
- **Disease Progression Inference**: Infer symptom progression pathways based on medical knowledge base
- **Rule Validation**: Built-in validation rules for timeline reasonableness, drug interactions, and diagnosis-symptom matching
- **Multi-format Output**: Supports both CLI command-line and Web service usage
- **Multi-department Templates**: Provides medical record templates for internal medicine, surgery, emergency department, etc.
- **Database Storage**: Supports SQLite persistent storage and history management

## Project Structure

```
medical-record-ghostwriter/
├── cli/              # CLI command-line tool
│   ├── index.ts      # CLI entry point
│   ├── generate.ts   # Medical record generation functionality
│   ├── validate.ts   # Rule validation functionality
│   ├── template.ts   # Template management functionality
│   └── database.ts   # Database management functionality
├── server/           # Python FastAPI Web service
├── data/             # Data files and examples
│   └── sample/       # Sample dataset
├── templates/        # Medical record templates
├── knowledge/        # Medical knowledge base
├── db/               # Database files
├── src/              # Node.js source code
├── tests/            # Test files
├── README.md         # Project documentation
└── package.json      # Node.js project configuration
```

## Quick Start

### Installing Dependencies

```bash
cd medical-record-ghostwriter
npm install
```

### CLI Usage

```bash
# View help
npx med-ghost --help

# Generate a single medical record
npx med-ghost generate input.json

# Batch generation
npx med-ghost generate batch.json --dry-run -v

# Validate medical record
npx med-ghost validate output.json

# View template list
npx med-ghost template list

# Database management
npx med-ghost db list
```

### Web Service

```bash
cd server
pip install -r requirements.txt
uvicorn main:app --reload
```

Access `http://localhost:8000` to use the web interface.

---

## CLI Detailed Usage Documentation

### 1. Environment Configuration (Optional)

If you need to use LLM generation capabilities, configure the following environment variables:

```bash
# OpenAI API (default uses mock mode, no configuration required)
export OPENAI_API_KEY=your-api-key-here
export OPENAI_BASE_URL=https://api.openai.com/v1

# Chinese models (compatible with OpenAI format)
export LLM_BASE_URL=https://your-model-api.com/v1
export LLM_API_KEY=your-api-key-here
export LLM_MODEL_NAME=qwen-max
```

If API keys are not configured, the system will automatically use **simulation mode** for local rule-based generation.

---

### 2. Core Commands

#### 2.1 generate - Medical Record Generation Command

Generate complete medical records from examination result data.

```bash
npx med-ghost generate <input> [options]
```

**Parameter Description:**

| Parameter | Description | Type |
|-----------|-------------|------|
| input | Input file path (JSON or CSV) | Required |

**Option Description:**

| Option | Description | Default |
|--------|-------------|---------|
| `-o, --output <dir>` | Output directory | `./output` |
| `-t, --template <name>` | Template name to use | `default` |
| `--dry-run` | Simulation run, no LLM calls | `false` |
| `-v, --verbose` | Verbose output | `false` |
| `-d, --debug` | Enable debug mode | `false` |
| `-q, --quiet` | Quiet mode, only output errors | `false` |

**Input File Format:**

**JSON format (single patient):**
```json
{
  "patientId": "P001",
  "patientName": "Zhang San",
  "age": 45,
  "gender": "Male",
  "chiefComplaint": "Chest pain for 3 hours",
  "historyOfPresentIllness": "Patient suddenly experienced chest pain 3 hours ago...",
  "checkResults": {
    "Blood Pressure": "160/95 mmHg",
    "Heart Rate": "98 bpm",
    "ECG": "ST-segment elevation"
  }
}
```

**JSON format (batch):**
```json
[
  {
    "patientId": "P001",
    "patientName": "Zhang San",
    "age": 45,
    "gender": "Male",
    "chiefComplaint": "Chest pain for 3 hours",
    "historyOfPresentIllness": "..."
  },
  {
    "patientId": "P002",
    "patientName": "Li Si",
    "age": 32,
    "gender": "Female",
    "chiefComplaint": "Fever for 1 day",
    "historyOfPresentIllness": "..."
  }
]
```

**CSV format:**
```csv
patientId,patientName,age,gender,chiefComplaint,historyOfPresentIllness,checkResults
P001,Zhang San,45,Male,Chest pain for 3 hours, Patient suddenly experienced chest pain 3 hours ago...,{"Blood Pressure":"160/95 mmHg"}
P002,Li Si,32,Female,Fever for 1 day, Patient started fever 1 hour ago...,{"Temperature":"38.5"}
```

**Usage Examples:**

```bash
# Generate a single medical record (from file)
npx med-ghost generate ./data/patients.json

# Batch generation (simulation mode, for testing)
npx med-ghost generate ./data/batch.json --dry-run -v

# Specify output directory
npx med-ghost generate ./data/input.json -o ./results

# Use verbose mode to see detailed process
npx med-ghost generate ./data/patients.json -v
```

**Output Description:**

- Generated medical records are saved as JSON files: `record_{patientId}_{timestamp}.json`
- Patient information is also saved to SQLite database (`db/medical_records.db`)
- Output directory is automatically created

---

#### 2.2 validate - Rule Validation Command

Validate compliance and logic of medical records.

```bash
npx med-ghost validate <input> [options]
```

**Parameter Description:**

| Parameter | Description | Type |
|-----------|-------------|------|
| input | Input file path | Required |

**Option Description:**

| Option | Description | Default |
|--------|-------------|---------|
| `-r, --rules <dir>` | Custom rules directory | `./rules` |
| `-f, --format <type>` | Output format: json\|text | `text` |

**Validation Rules:**

| Rule Code | Description |
|-----------|-------------|
| TL001-TL004 | Timeline reasonableness checks (dates, symptom progression) |
| MED001-MED003 | Drug interactions and contraindications checks |
| DIA001-DIA004 | Diagnosis-symptom matching checks |
| LOG001-LOG006 | Logical consistency checks (age/gender/vitals) |

**Usage Examples:**

```bash
# Text format output (default)
npx med-ghost validate ./output/record_P001_*.json

# JSON format output (for automation processing)
npx med-ghost validate ./output/record_P001_*.json -f json

# Use custom rules directory
npx med-ghost validate ./input.json -r ./custom-rules
```

**Output Example:**
```
Validating file: ./output/record.json

Validation Results:
  Validity: PASSED
  Score: 95/100
  Issues: 1

Issues Found:
  1. [Warning] Age >= 65, suggests dosage adjustment
     Location: Medical Record - Medication Recommendations

Validation Complete: PASSED
```

---

#### 2.3 template - Template Management Command

Manage medical record templates, view available built-in templates.

```bash
npx med-ghost template <command>
```

**Subcommands:**

| Command | Description |
|---------|-------------|
| `list` | List all available medical record templates |
| `show <template-id>` | Show detailed information of specified template |

**list Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `-d, --department <dept>` | Filter by department | All |
| `-j, --json` | Output in JSON format | `false` |

**show Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `-j, --json` | Output full template in JSON format | `false` |

**Usage Examples:**

```bash
# List all templates (text format)
npx med-ghost template list

# List internal medicine templates (JSON format)
npx med-ghost template list -d InternalMedicine -j

# Show template details
npx med-ghost template show INTERNAL_MEDICINE_PNEUMONIA

# View full template data (JSON format)
npx med-ghost template show INTERNAL_MEDICINE_PNEUMONIA -j
```

**Supported Departments:**

- Internal Medicine (Internal Medicine, Cardiology, Pulmonology, Gastroenterology, etc.)
- Surgery (General Surgery, Orthopedics, Neurosurgery, etc.)
- Emergency Department
- Pediatrics
- Obstetrics and Gynecology
- Otolaryngology
- Ophthalmology
- Dermatology

---

#### 2.4 db - Database Management Command

Manage SQLite database, view and export medical records.

```bash
npx med-ghost db <command>
```

**Subcommands:**

| Command | Description |
|---------|-------------|
| `list` | List medical records |
| `search <keyword>` | Search medical records |
| `export [output]` | Export database to JSON |
| `import <input>` | Import data from JSON |
| `stats` | Display database statistics |

**list Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `-p, --patient <id>` | Filter by patient ID | All |
| `-l, --limit <num>` | Limit output count | `20` |
| `-o, --offset <num>` | Offset | `0` |
| `-j, --json` | JSON format output | `false` |

**search Options:**

| Option | Description | Default |
|--------|-------------|---------|
| `-p, --patient` | Search by patient information | `false` |
| `-r, --record` | Search by record content | `false` |
| `-j, --json` | JSON format output | `false` |

**Usage Examples:**

```bash
# List all records
npx med-ghost db list

# Filter by patient
npx med-ghost db list -p P001

# Paginated query
npx med-ghost db list -l 10 -o 20

# Search by keyword
npx med-ghost db search "Zhang San"

# Export database
npx med-ghost db export ./backup/medical_records.json

# View statistics
npx med-ghost db stats
```

---

### 3. Common Usage Scenarios

#### 3.1 Quick Test Generation

```bash
# Quick test with sample data
npx med-ghost generate ./data/sample/internal_medicine_cases.json --dry-run -v
```

#### 3.2 Batch Processing HIS Data

```bash
# Export HIS system data as CSV
npx med-ghost generate ./data/his_export.csv -v

# Validate generated results
npx med-ghost validate ./output/record_*.json
```

#### 3.3 Workflow Integration

```bash
# Clear old outputs
rm -rf ./output/*

# Batch generation
npx med-ghost generate ./input/patients.json -o ./output -v

# Validate all generated records
for f in ./output/*.json; do
  npx med-ghost validate "$f" -f json
done
```

#### 3.4 Data Backup

```bash
# Export database
npx med-ghost db export ./backup/$(date +%Y%m%d)_records.json
```

---

### 4. Input File Examples

#### 4.1 Single Patient JSON

```json
{
  "patientId": "IM001",
  "patientName": "Wang Ming",
  "age": 58,
  "gender": "Male",
  "chiefComplaint": "Sudden shortness of breath for 2 hours",
  "historyOfPresentIllness": "Patient suddenly experienced shortness of breath 2 hours ago without obvious cause, accompanied by chest pain and sweating...",
  "pastHistory": "Hypertension for 10 years, coronary heart disease for 5 years",
  "physicalExam": {
    "General Condition": "Acute illness appearance, orthopnea",
    "Vital Signs": "T 36.8, P 110 bpm, R 28 rpm, BP 170/100 mmHg"
  },
  "checkResults": {
    "Complete Blood Count": "WBC 12.5 x 10^9/L, N 85%",
    "ECG": "Sinus tachycardia, ST-segment depression",
    "Echocardiogram": "LVEF 45%, left ventricular enlargement",
    "BNP": "850 pg/mL"
  }
}
```

#### 4.2 Batch Patient CSV

```csv
patientId,patientName,age,gender,chiefComplaint,historyOfPresentIllness,pastHistory
P001,Zhang San,45,Male,Chest pain for 3 hours,Sudden chest pain with sweating,Hypertension for 10 years
P002,Li Si,32,Female,Fever for 1 day,Cough, fever, sore throat,None
P003,Wang Wu,67,Male,Limb weakness for 2 hours,Right limb weakness,Atrial fibrillation for 5 years
```

---

### 5. Troubleshooting

#### 5.1 Common Errors

**Error: File not found**

```
Error: File not found: ./data/input.json
```

**Solution:** Check if the file path is correct, use absolute path or ensure file is in current directory.

---

**Error: JSON parsing failed**

```
[Error] JSON parsing failed: Unexpected token ... in JSON at position 123
```

**Solution:** Check if the input file is valid JSON format, use online JSON validator to verify.

---

**Error: Database is locked**

```
[Error] database is locked
```

**Solution:**

1. Wait for other processes to complete
2. Restart the application
3. If necessary, delete `db/medical_records.db` to restart (will lose historical data)

---

**Error: Template not found**

```
Error: Template DEFAULT_TEMPLATE not found
```

**Solution:** Use `npx med-ghost template list` to view available templates, confirm template ID is correct.

---

#### 5.2 Debugging Tips

**Enable Debug Mode:**
```bash
npx med-ghost generate input.json -d
# or
npx med-ghost --debug generate input.json
```

**Quiet Mode (errors only):**
```bash
npx med-ghost generate input.json -q
```

**Use Simulation Mode (no API):**
```bash
npx med-ghost generate input.json --dry-run -v
```

---

#### 5.3 Performance Optimization

| Scenario | Recommendation |
|----------|----------------|
| Large batch generation | Use `--dry-run` for testing, confirm no errors before running actual generation |
| CSV files | Ensure file encoding is UTF-8, avoid special characters |
| Database performance | Regularly export backups, rebuild database if necessary |

---

### 6. Complete Command Reference

```bash
# Basic commands
npx med-ghost help                    # Show help
npx med-ghost --version              # Show version

# Global options
npx med-ghost -d [command]           # Enable debug mode
npx med-ghost -q [command]           # Quiet mode

# Generation
npx med-ghost generate <input>       # Generate medical record
npx med-ghost generate --dry-run     # Simulated generation

# Validation
npx med-ghost validate <input>       # Validate medical record
npx med-ghost validate -f json       # JSON format output

# Templates
npx med-ghost template list          # List templates
npx med-ghost template show <id>     # Show template details

# Database
npx med-ghost db list                # List records
npx med-ghost db stats               # Statistics
npx med-ghost db export [file]       # Export data
npx med-ghost db search <keyword>    # Search records
```

## Web Service Documentation

### 1. Architecture

The project uses a dual-engine architecture:

```
┌─────────────────────────────────────────────────────────┐
│                    Web Service Layer                     │
│  ┌─────────────────┐  ┌────────────────────────────────┐ │
│  │  FastAPI Service│  │  React Frontend UI             │ │
│  │  (Python)       │  │  (Vite + React + Tailwind)   │ │
│  └─────────────────┘  └────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
                    ↓                              ↓
┌─────────────────────────────────────────────────────────┐
│                    Business Logic Layer                  │
│  ┌─────────────────┐  ┌────────────────────────────────┐ │
│  │  CLI Tool       │  │  Core Medical Record Engine    │ │
│  │  (Node.js)      │  │  LLM Integration/Simulation    │ │
│  └─────────────────┘  └────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
                    ↓                              ↓
┌─────────────────────────────────────────────────────────┐
│                      Data Layer                          │
│  ┌─────────────────┐  ┌────────────────────────────────┐ │
│  │  SQLite DB      │  │  Medical Knowledge Base(JSON)  │ │
│  └─────────────────┘  └────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### 2. Starting the Service

#### 2.1 Environment Preparation

```bash
cd server

# Install dependencies
pip install -r requirements.txt

# (Optional) Configure environment variables
cp .env.example .env
# Edit .env to fill in API keys
```

#### 2.2 Startup Commands

```bash
# Development mode (hot reload)
uvicorn main:app --reload

# Production mode
uvicorn main:app --host 0.0.0.0 --port 8000

# Use gunicorn (recommended for production)
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker
```

Default service runs at `http://localhost:8000`

### 3. API Documentation

After starting the service, visit the following addresses to view API documentation:

| Documentation Type | URL | Description |
|-------------------|-----|-------------|
| Swagger UI | `http://localhost:8000/docs` | Interactive API documentation |
| ReDoc | `http://localhost:8000/redoc` | Concise documentation view |
| JSON Schema | `http://localhost:8000/openapi.json` | OpenAPI specification |

#### 3.1 Core Endpoints

**POST /api/generate** - Single medical record generation

Request body:
```json
{
  "patient_id": "P001",
  "patient_name": "Zhang San",
  "age": 45,
  "gender": "Male",
  "chief_complaint": "Chest pain for 3 hours",
  "present_illness": "Patient suddenly experienced chest pain 3 hours ago...",
  "past_history": "Hypertension for 10 years",
  "record_type": "progress_note",
  "department": "Internal Medicine",
  "diagnosis": "Coronary Heart Disease"
}
```

Response:
```json
{
  "task_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "status": "pending",
  "created_at": "2026-03-24T10:00:00Z"
}
```

**GET /api/generate/{task_id}** - Query generation result

Response:
```json
{
  "task_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "status": "completed",
  "generated_content": "# Medical Record\n...",
  "validation_results": [],
  "has_issues": false,
  "model_used": "simulated",
  "tokens_used": 1250
}
```

**GET /api/generate/{task_id}/content** - Get generated content (plain text)

**GET /api/tasks** - Task list (supports pagination and status filtering)

**GET /api/stats** - Statistics

Response:
```json
{
  "total_tasks": 42,
  "pending": 3,
  "processing": 1,
  "completed": 38,
  "failed": 0,
  "timestamp": "2026-03-24T10:05:00Z"
}
```

**POST /api/generate/batch** - Batch generation

**DELETE /api/generate/{task_id}** - Delete task

### 4. Data Format Requirements

#### 4.1 Request Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| patient_id | string | No | Patient ID |
| patient_name | string | No | Patient name |
| age | integer | No | Age |
| gender | string | No | Gender |
| chief_complaint | string | Yes | Chief complaint |
| present_illness | string | Yes | Present illness |
| past_history | string | No | Past history |
| physical_exam | string | No | Physical examination |
| auxiliary_exams | string | No | Auxiliary examinations |
| record_type | string | No | Record type: admission/progress_note/discharge_record/emergency_record |
| department | string | No | Department |
| diagnosis | string | No | Diagnosis |
| model_name | string | No | AI model to use |
| temperature | float | No | Generation temperature (0-1) |
| max_tokens | integer | No | Maximum tokens |

#### 4.2 Response Fields

| Field | Type | Description |
|-------|------|-------------|
| task_id | string | Task unique identifier |
| status | string | Task status (pending/processing/completed/failed) |
| created_at | datetime | Task creation time |
| completed_at | datetime | Task completion time |
| generated_content | string | Generated medical record content (Markdown format) |
| validation_results | array | Validation results list |
| has_issues | boolean | Whether there are issues |
| model_used | string | Model name used |
| tokens_used | integer | Number of tokens used |

### 5. Deployment Instructions

#### 5.1 Local Deployment

```bash
# Clone or copy project
cd medical-record-ghostwriter/server

# Install dependencies
pip install -r requirements.txt

# Start service
uvicorn main:app --reload
```

#### 5.2 Docker Deployment

Create `Dockerfile`:
```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy code
COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Build and run:
```bash
docker build -t medical-record-ghostwriter .
docker run -p 8000:8000 medical-record-ghostwriter
```

#### 5.3 Production Environment Configuration

**Environment Variables:**

| Variable | Description |
|----------|-------------|
| `LLM_BASE_URL` | LLM API URL |
| `LLM_API_KEY` | LLM API key |
| `LLM_MODEL_NAME` | Model name to use |

**Production startup command:**
```bash
# Use gunicorn (multi-process)
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000

# Or use uvicorn with workers
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
```

**CORS configuration (production):**

Modify CORS allowed origins in `main.py`:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-domain.com"],  # Limit origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

#### 5.4 Cloud Platform Deployment

**Render:**
1. Create Web Service
2. Select Python project
3. Set startup command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

**Railway:**
1. New project
2. Connect code repository
3. Auto-detect Python project
4. Configure port: `8000`

### 6. API Usage Examples

#### 6.1 cURL Example

```bash
# Generate medical record
curl -X POST http://localhost:8000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "patient_name": "Zhang San",
    "age": 45,
    "gender": "Male",
    "chief_complaint": "Chest pain for 3 hours",
    "present_illness": "Patient suddenly experienced chest pain 3 hours ago...",
    "record_type": "progress_note"
  }'

# Query result
curl http://localhost:8000/api/generate/TASK_ID

# Get generated content
curl http://localhost:8000/api/generate/TASK_ID/content
```

#### 6.2 Python Example

```python
import requests
import time

BASE_URL = "http://localhost:8000"

# Generate medical record
response = requests.post(f"{BASE_URL}/api/generate", json={
    "patient_name": "Zhang San",
    "age": 45,
    "gender": "Male",
    "chief_complaint": "Chest pain for 3 hours",
    "present_illness": "Patient suddenly experienced chest pain 3 hours ago...",
    "record_type": "progress_note"
})

task = response.json()
task_id = task["task_id"]
print(f"Task ID: {task_id}")

# Poll for result
while True:
    result = requests.get(f"{BASE_URL}/api/generate/{task_id}").json()
    if result["status"] == "completed":
        print("Generation completed!")
        print(result["generated_content"])
        break
    elif result["status"] == "failed":
        print(f"Generation failed: {result.get('message')}")
        break
    print(f"Current status: {result['status']}")
    time.sleep(1)
```

#### 6.3 JavaScript Example

```javascript
const axios = require('axios');

const BASE_URL = 'http://localhost:8000';

async function generateMedicalRecord() {
  // Generate medical record
  const response = await axios.post(`${BASE_URL}/api/generate`, {
    patient_name: 'Zhang San',
    age: 45,
    gender: 'Male',
    chief_complaint: 'Chest pain for 3 hours',
    present_illness: 'Patient suddenly experienced chest pain 3 hours ago...',
    record_type: 'progress_note'
  });

  const taskId = response.data.task_id;
  console.log('Task ID:', taskId);

  // Poll for result
  while (true) {
    const result = await axios.get(`${BASE_URL}/api/generate/${taskId}`);
    const status = result.data.status;

    if (status === 'completed') {
      console.log('Generation completed!');
      console.log(result.data.generated_content);
      break;
    } else if (status === 'failed') {
      console.log('Generation failed:', result.data.message);
      break;
    }

    console.log('Current status:', status);
    await new Promise(r => setTimeout(r, 1000));
  }
}

generateMedicalRecord();
```

### 7. Web Frontend Interface

The project provides a配套 React frontend interface:

```bash
# Start frontend development server
cd ..
npm run web:dev

# Build frontend
npm run web:build
```

Frontend features:
- File upload (JSON format)
- Patient information display
- Generation settings (template selection, department selection)
- Medical record generation simulation
- Result editing and preview
- Validation results display
- Download functionality

### 8. Troubleshooting

#### 8.1 Common Errors

**Error: Port already in use**
```
OSError: [Errno 98] Address already in use
```

**Solution:**
```bash
# Use a different port
uvicorn main:app --port 8001

# Or stop process using the port
lsof -ti:8000 | xargs kill
```

**Error: Dependency installation failed**
```
ERROR: Could not find a version that satisfies the requirement ...
```

**Solution:**
```bash
# Ensure Python version >= 3.9
python --version

# Upgrade pip
pip install --upgrade pip

# Reinstall
pip install -r requirements.txt
```

**Error: CORS error**
```
Access to CORS policy: No 'Access-Control-Allow-Origin' ...
```

**Solution:** Check CORS configuration in `main.py`, ensure cross-origin requests are allowed.

#### 8.2 Logging and Debugging

```bash
# Enable verbose logging
uvicorn main:app --reload --log-level debug

# View access logs
uvicorn main:app --access-log
```

## Technology Stack

- **CLI Tool**: Node.js + TypeScript + Commander
- **Web Service**: Python + FastAPI + SQLite
- **AI Integration**: OpenAI API + ChatGLM/Qwen and other Chinese models

## Medical Knowledge Base

The project includes a complete medical knowledge base:

- **Diagnostic Rules**: Symptom-diagnosis mapping for common diseases
- **Drug Guidelines**: Drug interactions and contraindications knowledge base
- **Disease Progression Patterns**: Typical disease progression timelines

---

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
