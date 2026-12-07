# CodeQuality Analyzer

A professional MERN-stack platform for automated code quality analysis of student GitHub projects using SonarQube, Ollama (llama3.2), and MongoDB.

## 🏗 Architecture

| Service    | Container         | Port  |
|------------|-------------------|-------|
| Frontend   | codeq_frontend    | 3000  |
| Backend    | codeq_backend     | 5000  |
| MongoDB    | codeq_mongo       | 27017 |
| SonarQube  | codeq_sonar       | 9000  |
| Ollama     | codeq_ollama      | 11434 |

## 🚀 Quick Start

### Prerequisites
- Docker Desktop running
- Ollama container with `llama3.2` model pulled

### 1. Pull the Ollama model (first time only)
```bash
docker exec -it codeq_ollama ollama pull llama3.2
```

### 2. Configure environment
The `.env` file is pre-configured with:
- SonarQube: `admin / Sonar@ict123`
- Faculty seed account: `faculty@college.edu / Faculty@123`

Edit `.env` to change any credentials.

### 3. Start all services
```bash
cd d:\CodeQuality
docker-compose up --build
```

### 4. Access the application
- **Student/Faculty App**: http://localhost:3000
- **SonarQube Dashboard**: http://localhost:9000

### 5. First-time SonarQube setup
1. Open http://localhost:9000
2. Login: `admin / Sonar@ict123`
3. Change the default password when prompted (update `.env` too)

## 👥 User Accounts

### Faculty (pre-seeded)
| Email | Password |
|---|---|
| faculty@college.edu | Faculty@123 |

### Students
Students self-register at http://localhost:3000/register

## 📁 Local Git Server

To use a local Git server (Gitea/GitLab), set in `.env`:
```env
GIT_LOCAL_ENABLED=true
GIT_LOCAL_HOST=http://your-git-server:3000
GIT_LOCAL_USER=admin
GIT_LOCAL_TOKEN=your_access_token
```

## 📊 Features

### Student
- Submit GitHub (public/private) or local Git projects
- Real-time 4-stage analysis progress stepper
- Personal dashboard with KPIs + 4 charts
- Per-project report with AI-explained issues
- PDF report download

### Faculty
- Class-wide analytics dashboard (5 KPIs + 4 charts)
- Top 5 / Bottom 5 student rankings
- All students list with live search
- Per-student report history with quality trend chart
- CSV export of all student data
- PDF download of any student report

## 🔧 Development (without Docker)

```bash
# Backend
cd backend
npm install
npm run dev   # http://localhost:5000

# Frontend
cd frontend
npm install
npm run dev   # http://localhost:5173
```

> Update `SONAR_HOST`, `OLLAMA_HOST`, `MONGO_URI` in `.env` to use `localhost` instead of container names.

## 📄 Report Storage
- Raw JSON reports: `backend/sonarReport/{reportId}_raw.json`
- PDF reports:      `backend/sonarReport/{studentId}_{project}_{timestamp}.pdf`
