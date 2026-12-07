# CodeQuality Analyzer — Full Implementation Plan (v2)

## Overview

A professional **MERN-stack** platform where:

1. **Students** submit their GitHub (or local Git) project via a web form
2. The system **auto-clones** the repo, runs **SonarQube** static analysis, and stores results in **MongoDB**
3. **Ollama (llama3.2)** generates a plain-language, student-friendly **PDF report** saved to `sonarReport/`
4. A **Student Dashboard** shows individual quality KPIs, charts, and issue breakdowns with AI explanations
5. A **Faculty Dashboard** gives lecturers a class-wide analytics view: rankings, aggregated metrics, per-student drilldowns, and exportable tables

---

## System Architecture

```mermaid
flowchart TD
    subgraph Student Flow
        A[Submission Form] -->|POST /api/submit| B
    end

    subgraph Faculty Flow
        FA[Faculty Login] --> FB[Faculty Dashboard]
        FB -->|GET /api/faculty/reports| B
    end

    B[Express API Server] -->|Clone| C[Git Clone\nGitHub / Local Git]
    C -->|sonar-scanner CLI| D[SonarQube :9000]
    D -->|metrics + issues| B
    B --> E[(MongoDB)]
    B --> F[sonarReport/ Folder\nJSON + PDF]
    B -->|per-issue prompts| G[Ollama :11434\nllama3.2]
    G -->|explanations| B
    B -->|PDFKit| F

    E -->|GET /api/student/:id/reports| SD[Student Dashboard\nCharts + KPIs]
    E -->|GET /api/faculty/dashboard| FD[Faculty Dashboard\nClass Analytics]
```

---

## Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18 + Vite, React Router v6 |
| **UI / Charts** | Recharts (bar, radar, pie, area), Framer Motion |
| **Forms** | React Hook Form + Zod validation |
| **HTTP Client** | Axios with interceptors |
| **Notifications** | React Hot Toast |
| **Backend** | Node.js 20 + Express 5 |
| **Database** | MongoDB 7 + Mongoose |
| **Static Analysis** | SonarQube Community Edition (Docker :9000) |
| **Scanner** | sonar-scanner CLI (child_process spawn) |
| **AI / LLM** | Ollama Docker :11434 — llama3.2 |
| **PDF** | PDFKit |
| **Auth** | JWT (student token + faculty token, role-based) |
| **Containerization** | Docker Compose v3.9 |

---

## User Review Required

> [!IMPORTANT]
> **Private GitHub Repos** — Credentials are injected ephemerally into the clone URL (`https://user:pass@github.com/...`) and **never persisted**. This is the recommended approach for a local lab environment. Confirm or request SSH key injection instead.

> [!IMPORTANT]
> **Local Git Server** — If students push to a local Gitea/GitLab/Gogs instance, set `GIT_LOCAL_HOST`, `GIT_LOCAL_USER`, `GIT_LOCAL_TOKEN` in `.env`. The system will auto-detect whether to use GitHub or local Git based on the form radio selection.

> [!WARNING]
> **SonarQube Admin Token** — Must be generated manually once in the SonarQube UI (`http://localhost:9000`) and placed in `.env` as `SONAR_TOKEN`. We will include a first-run setup guide.

> [!NOTE]
> **Faculty Authentication** — Plan assumes faculty accounts are pre-seeded by an admin (no self-registration). Confirm if an Admin panel to create faculty accounts is also needed.

---

## Open Questions

> [!NOTE]
> 1. **PDF delivery** — Download from browser, or also emailed to student email?
> 2. **Languages** — Which programming languages do students use? (Java, Python, JavaScript, C#…) — affects SonarQube plugin selection.
> 3. **Failed scans** — Should a failed scan (bad password, repo not found) still save a MongoDB record with `status: "failed"`?
> 4. **sonarReport/ location** — Host folder mounted as volume, or Docker-internal only?
> 5. **Ollama model name** — `llama3.2`, `llama3.2:3b`, or `llama3.2:latest`?
> 6. **Student login** — Do students log in with their Student ID + a password, or is the dashboard accessed via a unique report link (no login)?
> 7. **Faculty features** — Should faculty be able to **add comments** on a student report, or view-only?

---

## Project Folder Structure

```
d:\CodeQuality\
├── docker-compose.yml
├── .env                          ← all credentials & config
├── .env.example
│
├── backend\
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js
│   ├── config\
│   │   └── db.js
│   ├── middleware\
│   │   ├── authMiddleware.js      ← JWT verify, role guard
│   │   └── errorHandler.js
│   ├── models\
│   │   ├── User.js               ← student + faculty accounts
│   │   └── Report.js             ← full analysis result
│   ├── routes\
│   │   ├── auth.js
│   │   ├── submission.js
│   │   ├── student.js
│   │   └── faculty.js
│   ├── controllers\
│   │   ├── authController.js
│   │   ├── submissionController.js
│   │   ├── studentController.js
│   │   └── facultyController.js
│   ├── services\
│   │   ├── gitService.js
│   │   ├── sonarService.js
│   │   ├── ollamaService.js
│   │   └── pdfService.js
│   └── sonarReport\              ← JSON + PDF outputs
│
└── frontend\
    ├── Dockerfile
    ├── vite.config.js
    ├── index.html
    └── src\
        ├── main.jsx
        ├── App.jsx
        ├── styles\
        │   └── index.css          ← design system tokens
        ├── api\
        │   └── axios.js
        ├── context\
        │   └── AuthContext.jsx
        ├── components\
        │   ├── Navbar.jsx
        │   ├── Sidebar.jsx
        │   ├── StatusStepper.jsx
        │   ├── KPICard.jsx
        │   ├── IssueAccordion.jsx
        │   ├── QualityGateBadge.jsx
        │   └── charts\
        │       ├── BugTrendChart.jsx
        │       ├── MetricsRadarChart.jsx
        │       ├── IssuePieChart.jsx
        │       └── CoverageAreaChart.jsx
        └── pages\
            ├── Landing.jsx
            ├── Login.jsx
            ├── SubmissionForm.jsx
            ├── student\
            │   ├── StudentDashboard.jsx
            │   ├── ProjectReport.jsx
            │   └── ReportHistory.jsx
            └── faculty\
                ├── FacultyDashboard.jsx
                ├── StudentList.jsx
                └── StudentReportDetail.jsx
```

---

## Environment Variables

### [NEW] .env

```env
# ── App ──────────────────────────────────────────
PORT=5000
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRES_IN=7d

# ── MongoDB ───────────────────────────────────────
MONGO_URI=mongodb://mongo:27017/codequalitydb

# ── SonarQube ─────────────────────────────────────
SONAR_HOST=http://sonarqube:9000
SONAR_TOKEN=<paste-sonarqube-admin-token-here>

# ── Ollama ────────────────────────────────────────
OLLAMA_HOST=http://ollama:11434
OLLAMA_MODEL=llama3.2

# ── Report Storage ────────────────────────────────
REPORT_DIR=/app/sonarReport

# ── GitHub (public / private repos) ──────────────
GITHUB_BASE_URL=https://github.com

# ── Local Git Server (optional) ───────────────────
# Set these if students push to a local Gitea/GitLab instance
GIT_LOCAL_ENABLED=false
GIT_LOCAL_HOST=http://192.168.1.100:3000   # e.g. local Gitea
GIT_LOCAL_USER=admin
GIT_LOCAL_TOKEN=your_local_git_token_here

# ── Faculty Seed Account (first-run) ──────────────
FACULTY_SEED_EMAIL=faculty@college.edu
FACULTY_SEED_PASSWORD=Faculty@123
```

---

## MongoDB Data Models

### [NEW] backend/models/User.js

```js
{
  role:       { type: String, enum: ['student', 'faculty'], required: true },
  studentId:  String,   // only for students
  name:       String,
  email:      { type: String, unique: true },
  password:   String,   // bcrypt hashed
  createdAt:  Date
}
```

### [NEW] backend/models/Report.js

```js
{
  student:     { type: ObjectId, ref: 'User' },
  studentId:   String,
  name:        String,
  email:       String,
  gitAccount:  String,
  projectName: String,
  repoType:    { type: String, enum: ['public', 'private', 'local'] },
  repoUrl:     String,
  sonarProjectKey: String,
  status: {
    type: String,
    enum: ['pending','cloning','scanning','ai_generating','pdf_ready','done','failed']
  },
  errorMessage: String,
  sonarMetrics: {
    bugs:            Number,
    vulnerabilities: Number,
    codeSmells:      Number,
    coverage:        Number,     // %
    duplications:    Number,     // %
    ncloc:           Number,     // lines of code
    complexity:      Number,
    qualityGate:     String      // 'OK' | 'ERROR'
  },
  issues: [{
    rule:      String,
    severity:  String,  // BLOCKER | CRITICAL | MAJOR | MINOR | INFO
    component: String,
    line:      Number,
    message:   String,
    type:      String,  // BUG | VULNERABILITY | CODE_SMELL
    aiExplanation: {
      whatIsIt:      String,
      whyImportant:  String,
      userImpact:    String,
      howToImprove:  String,
      sampleFix:     String
    }
  }],
  rawReportPath: String,
  pdfPath:       String,
  createdAt:     Date,
  completedAt:   Date
}
```

---

## Backend API Routes

### Auth Routes

| Method | Route | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Student self-registration |
| `POST` | `/api/auth/login` | Public | Student or Faculty login |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |

### Submission Routes

| Method | Route | Access | Description |
|---|---|---|---|
| `POST` | `/api/submit` | Student | Submit project for analysis |
| `GET` | `/api/status/:reportId` | Student | Poll analysis status (SSE or polling) |

### Student Routes

| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/student/dashboard` | Student | Own KPIs + all own reports summary |
| `GET` | `/api/student/reports` | Student | List all own reports |
| `GET` | `/api/student/reports/:id` | Student | Single report full detail |
| `GET` | `/api/student/reports/:id/pdf` | Student | Download PDF |

### Faculty Routes

| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/faculty/dashboard` | Faculty | Class-wide KPIs + aggregated stats |
| `GET` | `/api/faculty/students` | Faculty | All students list with latest report status |
| `GET` | `/api/faculty/students/:studentId/reports` | Faculty | All reports for one student |
| `GET` | `/api/faculty/reports/:id` | Faculty | Full report detail |
| `GET` | `/api/faculty/reports/:id/pdf` | Faculty | Download PDF |
| `GET` | `/api/faculty/export` | Faculty | Export all data as CSV |

---

## Backend Services

### gitService.js
- Detect repo type: `GitHub public`, `GitHub private`, or `Local Git`
- For **GitHub private**: clone using `https://{user}:{password}@github.com/{account}/{project}.git`
- For **Local Git**: clone using `http://{GIT_LOCAL_USER}:{GIT_LOCAL_TOKEN}@{GIT_LOCAL_HOST}/{account}/{project}.git`
- Use `simple-git` npm package
- Clean up temp clone directory after scan completes

### sonarService.js
```
1. Create project  →  POST /api/projects/create  { name, project }
2. Write sonar-project.properties into cloned path
3. Spawn sonar-scanner process (from PATH inside container)
4. Poll GET /api/qualitygates/project_status?projectKey= every 5s
5. On completion, fetch:
   - GET /api/measures/component?metricKeys=bugs,vulnerabilities,code_smells,
         coverage,duplicated_lines_density,ncloc,complexity
   - GET /api/issues/search?componentKeys=&ps=500
6. Return { metrics, issues }
```

### ollamaService.js
- Batch issues in groups of 5 (to avoid context overflow)
- Per-issue prompt (streamed, then joined):
  ```
  You are a code quality mentor explaining to a university student.
  
  Issue Type: {type}  |  Severity: {severity}
  Rule: {rule}
  File: {component}   |  Line: {line}
  Problem: {message}
  
  Respond in exactly 5 numbered sections using simple language:
  1. What is this issue?
  2. Why is it important to fix?
  3. How does it affect the end user?
  4. How can the student improve their code quality?
  5. How to fix it? (show a BEFORE and AFTER code example)
  ```
- Parse response into structured `aiExplanation` object

### pdfService.js — Report Sections

| Section | Details |
|---|---|
| **Cover Page** | College logo placeholder, student name, ID, project name, date, quality gate badge (PASS green / FAIL red) |
| **Executive Summary** | Overall score summary paragraph in plain English |
| **KPI Metrics Table** | Bugs, Vulnerabilities, Code Smells, Coverage %, Duplication %, Lines of Code, Complexity |
| **Issue Breakdown** | Pie chart image embedded (generated with Chart.js node renderer) |
| **Per-Issue Pages** | What / Why / User Impact / How to Improve / Before-After Code Block |
| **Top 5 Recommendations** | Prioritized action list generated by Ollama |
| **Closing** | Encouraging message, next steps, page numbers |

---

## Frontend Pages & UI Design

### Design System

```css
/* Dark professional theme */
--color-bg-primary:    #0d1117;   /* deep navy-black */
--color-bg-surface:    #161b22;   /* card surface */
--color-bg-elevated:   #21262d;   /* elevated panels */
--color-accent:        #58a6ff;   /* electric blue */
--color-success:       #3fb950;   /* green — PASS */
--color-danger:        #f85149;   /* red — FAIL / blocker */
--color-warning:       #d29922;   /* amber — major */
--color-text-primary:  #e6edf3;
--color-text-muted:    #8b949e;
--font-sans: 'Inter', sans-serif;
--font-mono: 'JetBrains Mono', monospace;
```

---

### Page: Landing / Login (`/`)
- Animated hero section with the app name and tagline
- Two login cards: **Student** | **Faculty**
- Student self-registration link

---

### Page: Submission Form (`/submit`)

```
┌─────────────────────────────────────────────────┐
│  🎓 Submit Your Project for Code Analysis        │
├─────────────┬───────────────────────────────────┤
│ Student ID  │ Full Name                          │
│ Email       │                                    │
├─────────────┴───────────────────────────────────┤
│ Git Account Name    │ Project Name               │
├─────────────────────────────────────────────────┤
│ Repository Type:  ○ GitHub Public                │
│                   ○ GitHub Private               │
│                   ○ Local Git Server             │
├─────────────────────────────────────────────────┤
│ [Conditional] Username  │  Password / Token      │
│              (hidden if Public)                  │
├─────────────────────────────────────────────────┤
│         [ 🚀 Start Analysis ]                    │
└─────────────────────────────────────────────────┘
```

**Progress Stepper** (shows after submit, polling `/api/status/:id`):
```
● Cloning Repository  →  ● SonarQube Scan  →  ● AI Generation  →  ● PDF Ready
```

---

### Page: Student Dashboard (`/student/dashboard`)

```
┌── Header: "My Code Quality Dashboard"  ──────────────────────────────┐
│  [+ Submit New Project]                              Student: John Doe│
├──────────────┬──────────────┬──────────────┬──────────────┬──────────┤
│  KPI Card    │  KPI Card    │  KPI Card    │  KPI Card    │  KPI Card│
│  Total       │  Quality     │  Avg Bugs    │  Avg         │  Total   │
│  Projects    │  Gate Pass % │  per project │  Coverage    │  Issues  │
├──────────────┴──────────────────────────┬────────────────────────────┤
│  📊 Bug Trend (Area Chart)             │  🕷 Issue Distribution      │
│  x-axis: project submissions           │  (Pie: Bug/Vuln/CodeSmell) │
│  y-axis: bug count                     │                            │
├─────────────────────────────────────────┴────────────────────────────┤
│  🔰 Metrics Radar Chart (latest project)                             │
│  Axes: Bugs | Vulnerabilities | CodeSmells | Coverage | Complexity   │
├──────────────────────────────────────────────────────────────────────┤
│  📁 Project History Table                                            │
│  Project Name | Date | Bugs | Vuln | Quality Gate | Status | [View] │
└──────────────────────────────────────────────────────────────────────┘
```

---

### Page: Project Report (`/student/reports/:id`)

```
┌── "MyWebApp — Analysis Report"  ──────────────────────────────────────┐
│  Quality Gate: [PASSED ✅]         Date: 12 May 2026   [Download PDF] │
├───────────────┬───────────────┬───────────────┬───────────────────────┤
│  🐛 Bugs: 3  │ 🔒 Vuln: 1   │ 🌫 Smells: 12 │ 📊 Coverage: 67%     │
├───────────────┴───────────────┴───────────────┴───────────────────────┤
│  CRITICAL  │  MAJOR  │  MINOR     (severity filter tabs)              │
├──────────────────────────────────────────────────────────────────────┤
│  ▼ [CRITICAL] Null Pointer Dereference — UserService.js Line 42       │
│    📖 What is it?   AI explanation here...                            │
│    ⚠️ Why important? AI explanation here...                           │
│    👤 User Impact?  AI explanation here...                            │
│    🔧 How to fix?                                                     │
│    BEFORE:  const user = getUser();  user.name;                       │
│    AFTER:   const user = getUser();  user?.name;                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

### Page: Faculty Dashboard (`/faculty/dashboard`)

```
┌── "Faculty Code Quality Dashboard" ──────────────────────────────────┐
│  Batch: 2024-25   Subject: Web Development   [Export CSV]            │
├─────────────┬─────────────┬─────────────┬─────────────┬─────────────┤
│ Total       │ Passed      │ Failed      │ Avg Coverage│ Avg Bugs    │
│ Submissions │ Quality Gate│ Quality Gate│ Across Class│ per Student │
├─────────────┴─────────────────────────┬──────────────────────────────┤
│  📊 Class Bug Distribution (Bar Chart) │ 🏆 Top 5 Best Quality        │
│  x-axis: students                      │    Ranked students           │
│  y-axis: bug count                     │                              │
├────────────────────────────────────────┤ ⚠️ Bottom 5 Need Attention   │
│  📈 Quality Gate Pass Rate (Pie Chart) │    Ranked students           │
│  PASS vs FAIL percentage               │                              │
├────────────────────────────────────────┴──────────────────────────────┤
│  🔰 Class Metrics Radar (avg of all students)                         │
│  Bugs | Vulnerabilities | CodeSmells | Coverage | Complexity          │
├──────────────────────────────────────────────────────────────────────┤
│  📋 All Student Reports Table                                         │
│  [Search] [Filter: Status ▼] [Filter: Quality Gate ▼] [Date Range]  │
│  ──────────────────────────────────────────────────────────────────── │
│  # │ Student ID │ Name │ Project │ Bugs │ QGate │ Date │ [View][PDF] │
└──────────────────────────────────────────────────────────────────────┘
```

---

### Page: Student Detail (`/faculty/students/:studentId`)

- All reports for one student (chronological)
- Trend chart: quality improvement over submissions
- Side-by-side project comparison
- Direct PDF download per report

---

## Docker Compose

```yaml
version: '3.9'

services:
  mongo:
    image: mongo:7
    restart: unless-stopped
    ports: ["27017:27017"]
    volumes: [mongo_data:/data/db]

  sonarqube:
    image: sonarqube:community
    restart: unless-stopped
    ports: ["9000:9000"]
    environment:
      SONAR_ES_BOOTSTRAP_CHECKS_DISABLE: "true"
    volumes:
      - sonar_data:/opt/sonarqube/data
      - sonar_logs:/opt/sonarqube/logs
      - sonar_extensions:/opt/sonarqube/extensions
    ulimits:
      nofile: { soft: 65536, hard: 65536 }

  ollama:
    image: ollama/ollama
    restart: unless-stopped
    ports: ["11434:11434"]
    volumes: [ollama_data:/root/.ollama]

  backend:
    build: ./backend
    restart: unless-stopped
    ports: ["5000:5000"]
    env_file: .env
    volumes:
      - ./backend/sonarReport:/app/sonarReport
    depends_on: [mongo, sonarqube, ollama]

  frontend:
    build: ./frontend
    restart: unless-stopped
    ports: ["3000:3000"]
    depends_on: [backend]

volumes:
  mongo_data:
  sonar_data:
  sonar_logs:
  sonar_extensions:
  ollama_data:
```

---

## Async Analysis Pipeline

```
POST /api/submit
  │
  ├─ Validate form (Zod schema)
  ├─ Create Report doc  { status: "pending" }
  ├─ Return 202  { reportId }            ← frontend starts polling /api/status/:id
  │
  └─ BACKGROUND WORKER (async, non-blocking):
       ├─ status → "cloning"
       ├─ gitService.clone(repoUrl, credentials)
       │     ├─ Public GitHub:  https://github.com/{account}/{project}.git
       │     ├─ Private GitHub: https://{user}:{password}@github.com/...
       │     └─ Local Git:      http://{GIT_LOCAL_USER}:{GIT_LOCAL_TOKEN}@{GIT_LOCAL_HOST}/...
       │
       ├─ status → "scanning"
       ├─ sonarService.createProject(key, name)
       ├─ sonarService.runScanner(clonedPath, projectKey)
       ├─ sonarService.waitForAnalysis(projectKey)   ← poll every 5s
       ├─ { metrics, issues } = sonarService.fetchResults(projectKey)
       ├─ Save raw JSON → sonarReport/{reportId}_raw.json
       │
       ├─ status → "ai_generating"
       ├─ ollamaService.explainIssues(issues)        ← batched prompts
       ├─ Merge explanations into issues array
       │
       ├─ status → "pdf_ready"
       ├─ pdfService.generate(report + explanations)
       ├─ Save PDF → sonarReport/{reportId}_report.pdf
       │
       ├─ Update Report doc (metrics, issues, pdfPath, status: "done")
       └─ Cleanup temp clone directory
```

---

## Charts Breakdown (Recharts)

| Chart | Component | Data Source |
|---|---|---|
| Bug Trend over submissions | `AreaChart` | Student's report history |
| Issue type distribution | `PieChart` | bugs / vulnerabilities / code smells counts |
| Metrics overview | `RadarChart` | bugs, vuln, smells, coverage, complexity (normalized) |
| Coverage over time | `AreaChart` | coverage% per submission |
| Class bug distribution | `BarChart` | all students, bug count per student |
| Quality gate pass/fail | `PieChart` | count of PASS vs FAIL across class |
| Top/Bottom performers | `HorizontalBarChart` | sorted by quality score |
| Class metrics radar | `RadarChart` | class average for all metrics |

---

## Verification Plan

### Automated Checks
```bash
# Backend starts and connects to MongoDB
docker-compose up -d && curl http://localhost:5000/health

# Submit a public GitHub repo
curl -X POST http://localhost:5000/api/submit \
  -H "Content-Type: application/json" \
  -d '{"studentId":"S001","name":"Test","email":"t@t.com",
       "gitAccount":"octocat","projectName":"Hello-World",
       "repoType":"public"}'

# Poll status
curl http://localhost:5000/api/status/<reportId>

# Verify PDF created
ls backend/sonarReport/
```

### Manual Verification
1. `docker-compose up` — all 5 containers start healthy
2. Open `http://localhost:3000` — landing page loads with animations
3. Register as student, log in
4. Submit a known public GitHub repo — stepper animates through 4 stages
5. Student Dashboard shows KPI cards + charts populated
6. Click a report — issue accordion shows AI explanations + code examples
7. Download PDF — verify all sections present, readable, professionally formatted
8. Log in as faculty — class dashboard shows all submissions, charts, ranked tables
9. Test local Git submission with `.env` credentials
10. Test private GitHub repo with correct / incorrect credentials

---

## Phased Delivery Milestones

| Phase | Scope | Est. Time |
|---|---|---|
| **Phase 1** | Docker Compose + MongoDB + Express scaffold + Auth (JWT) | 2 hrs |
| **Phase 2** | Submission form UI + Git clone service + SonarQube scan + raw report save | 3 hrs |
| **Phase 3** | Ollama per-issue explanation service | 2 hrs |
| **Phase 4** | PDFKit professional report generation | 2 hrs |
| **Phase 5** | Student Dashboard — KPI cards + all charts + report history table | 3 hrs |
| **Phase 6** | Project Report page — issue accordion with AI explanations + PDF download | 2 hrs |
| **Phase 7** | Faculty Dashboard — class-wide analytics, ranked tables, export CSV | 3 hrs |
| **Phase 8** | Polish: animations, responsive layout, error handling, loading skeletons | 2 hrs |
| **Total** | | **~19 hrs** |
