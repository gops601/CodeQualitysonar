# CodeQuality Analyzer: Enterprise Deployment & Security Guide

This guide provides technical specifications, architecture diagrams, step-by-step installation instructions, and access details for the CodeQuality Analyzer MERN stack platform.

---

## 1. System Architecture

The platform is designed around a secure, containerized microservices architecture. It isolates static code analysis and local code repositories within a private Docker virtual bridge network (`codeq_net`), exposing only required services via secure gateways.

```mermaid
flowchart TB
    subgraph Host Machine (Public Access Ports)
        ClientUI[Browser: Student/Faculty App\nhttp://localhost:3010]
        ProxyPort[Browser: SonarQube Dashboard\nhttps://localhost:8443]
    end

    subgraph Host Machine (Loopback 127.0.0.1 Only)
        GiteaUI[Gitea Local Git Dashboard\nhttp://localhost:3080]
        BackendAPI[Backend API REST Endpoints\nhttp://localhost:5000]
    end

    subgraph Docker Virtual Network (codeq_net - Private)
        Proxy[Nginx Proxy\ncodeq_sonar_proxy:443]
        Backend[Backend Engine\ncodeq_backend:5000]
        Gitea[Gitea Git Server\ncodeq_gitea:3000]
        SonarQube[SonarQube Scanner\ncodeq_sonarqube:9000]
        
        DB_Postgres[(PostgreSQL DB\ncodeq_sonar_db:5432)]
        DB_Mongo[(MongoDB\ncodeq_mongo:27017)]
    end

    subgraph Host OS Environment
        Ollama[Ollama AI Server\nhttp://host.docker.internal:11434]
    end

    %% Connections
    ClientUI -->|HTTP :3010| ClientUI
    ProxyPort -->|HTTPS :8443| Proxy
    Proxy -->|HTTP :9000| SonarQube
    GiteaUI -->|HTTP :3080| Gitea
    
    Backend -->|HTTP :9000| SonarQube
    Backend -->|Clone HTTP| Gitea
    Backend -->|REST| Ollama
    
    SonarQube -->|JDBC| DB_Postgres
    Backend -->|Mongoose| DB_Mongo
    
    %% Shared Volume Tokens
    Gitea -. -->|Shared token volume| Backend
```

---

## 2. Infrastructure Registry & Ports Reference

The following table documents all deployed images, container names, exposed host ports, internal ports, and their network exposure bounds:

| Service | Docker Image | Container Name | Host Port | Internal Port | Access Bound |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Frontend Client** | `codeq-frontend:latest` | `codeq_frontend` | `3010` | `3000` | Public / Open |
| **Backend API Engine** | `codeq-backend:latest` | `codeq_backend` | `127.0.0.1:5000` | `5000` | Loopback Only |
| **MongoDB Database** | `mongo:7` | `codeq_mongo` | `127.0.0.1:27017` | `27017` | Loopback Only |
| **PostgreSQL Database** | `postgres:15-alpine` | `codeq_sonar_db` | None | `5432` | Internal Network |
| **SonarQube Scanner** | `sonarqube:community` | `codeq_sonarqube` | None | `9000` | Internal Network |
| **SonarQube HTTPS Proxy** | `codeq-sonar-proxy:latest` | `codeq_sonar_proxy` | `8443` | `443` | Public / SSL Terminated |
| **Gitea Local Git** | `docker.gitea.com/gitea:latest` | `codeq_gitea` | `127.0.0.1:3080`<br>`127.0.0.1:2285` | `3000`<br>`22` | Loopback Only |

---

## 3. Installation & Deployment Procedure

### Prerequisites
1. **Docker Desktop** installed and running on the host system.
2. **Ollama AI Server** installed on the host machine with the `llama3.2` model downloaded:
   ```bash
   ollama pull llama3.2
   ```
3. **WSL2 System Memory Allocation** (Windows only):
   SonarQube runs Elasticsearch internally, which requires high virtual memory resources. Ensure WSL2 virtual memory limits are adjusted by running in host terminal:
   ```powershell
   wsl -d docker-desktop sysctl -w vm.max_map_count=262144
   ```

### Execution Steps
1. Navigate to the project root directory:
   ```bash
   cd d:\CodeQuality
   ```
2. Build and launch all services in the background:
   ```bash
   docker-compose up --build -d
   ```
3. Wait approximately 1-2 minutes for databases, Gitea, and SonarQube to perform initialization sequences.

---

## 4. Access & Login Procedures

### I. Student / Faculty Web Application
- **URL**: [http://localhost:3010](http://localhost:3010)
- **Procedure**: Direct connection. Faculty can log in immediately using seed credentials. Students can self-register using the "Register" button.

### II. SonarQube Technical Dashboard (HTTPS)
- **URL**: [https://localhost:8443](https://localhost:8443)
- **Procedure**: 
  1. Navigate to the URL in your browser.
  2. Because the proxy container automatically generates a **Self-Signed SSL/TLS certificate** for local security termination, your browser will display a warning page (e.g., "Your connection is not private" or "Potential Security Risk Ahead").
  3. Click **Advanced** / **More Information** and select **Proceed to localhost (unsafe)** or **Accept the Risk and Continue**.
  4. Log in using the admin credentials.

### III. Gitea Local Git server (HTTP)
- **URL**: [http://localhost:3080](http://localhost:3080)
- **Procedure**: Accessible only on the host machine. You can log in using Gitea admin credentials to manage organizations, student accounts, and repositories.

---

## 5. System Credentials Directory

> [!CAUTION]
> These credentials represent the hardened system state. Do not commit modifications to public version control repositories.

| Resource / Database | Service Username | Password | Purpose / Scope |
| :--- | :--- | :--- | :--- |
| **Faculty Pre-Seed Account** | `faculty@college.edu` | `Faculty@123` | Log in to the Frontend Class Dashboard |
| **MongoDB Database** | `codeq_db_admin_sec_2026` | `p4ss_Mongo_SuperSecured_v987654321_CodeQuality_9988` | Backend storage for users and reports |
| **SonarQube Database (Postgres)** | `sonar_db_usr_sec_2026` | `p4ss_SonarDB_SuperSecured_v765432109_CodeQuality_5544` | SonarQube project schema storage |
| **SonarQube Admin Console** | `admin` | `p4ss_Sonar_SuperSecured_v876543210_CodeQuality_7766` | Administration of Static Analysis metrics |
| **Gitea Git Server Admin** | `codeq_gitea_adm_sec_2026` | `p4ss_Gitea_SuperSecured_v654321098_CodeQuality_3322` | Managing local Git repositories |

---

## 6. Embedded Security Hardening Measures

This deployment implements the following enterprise-grade security hardening principles:

1. **Port Bind Isolation**: Raw database ports (MongoDB, PostgreSQL) and raw server ports (SonarQube HTTP `9000`) are unbound from host interfaces. They can only be reached internally inside the Docker network.
2. **Loopback Constraint**: Local Git access (`3080`/`2285`) and database hooks are explicitly bound to `127.0.0.1`. This blocks external machines on the local LAN from attempting intrusion.
3. **Automated Password Management**: The backend automatically changes SonarQube's default `admin/admin` credentials to the custom hardened password on startup.
4. **Volume Token Exchange**: Gitea auto-generates a secure API token during container setup and writes it to a shared volume. The backend fetches this token securely without exposing git server admin passwords to local scripts.
5. **SSL Termination**: An Nginx proxy terminates incoming SonarQube client connections using high-strength SSL (TLS 1.2/1.3) protocols.

---

## 7. Scanning & Technical Reporting Workflow

When a student submits their code, the platform coordinates analysis across multiple isolated components:

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant Frontend as Web Frontend
    participant Backend as Backend Engine
    participant Gitea as Gitea Git Server
    participant Sonar as SonarQube Scanner
    participant Ollama as Ollama AI (Host)
    
    Student->>Frontend: Submit Project Form (ID, Git URL)
    Frontend->>Backend: POST /api/submit (Pending status)
    Backend-->>Frontend: Return 202 (Start Stepper Polling)
    
    Note over Backend,Gitea: STAGE 1: Repository Cloning
    Backend->>Gitea: Git Clone (Inject local volume token)
    Gitea-->>Backend: Repository Code cloned locally to temp folder
    
    Note over Backend,Sonar: STAGE 2: Static Analysis
    Backend->>Backend: Write exclusions & test patterns to sonar-project.properties
    Backend->>Sonar: Execute sonar-scanner process
    Sonar->>Sonar: Perform static scan (Community Edition)
    Sonar-->>Backend: Scan Complete
    
    Note over Backend,Sonar: STAGE 3: Fetching Metrics & Findings
    Backend->>Sonar: GET /api/measures/component (Bugs, Duplications, Ratings)
    Sonar-->>Backend: Return raw metrics
    Backend->>Sonar: GET /api/issues/search (Open vulnerabilities/smells)
    Sonar-->>Backend: Return findings list and source snippets
    
    Note over Backend,Ollama: STAGE 4: AI Feedback Generation
    Backend->>Ollama: POST /api/chat (Issue details + code context)
    Ollama-->>Backend: Return clear feedback (What is it, sample fix, impact)
    
    Note over Backend: STAGE 5: Report Delivery
    Backend->>Backend: Render Technical Audit report via PDFKit
    Backend->>Backend: Save PDF and JSON outputs to Reports volume
    Backend->>Backend: Save final metrics and issues array to MongoDB (Done status)
    
    Frontend->>Backend: GET /api/status/:reportId (Polling)
    Backend-->>Frontend: Return Status: Done
    Frontend-->>Student: Display audit KPIs & accordion. Show "Download PDF" button.
```
