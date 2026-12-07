# Local Git Server Setup Guide (Gitea on Docker)

> **Gitea** is a lightweight, self-hosted Git service — like a local GitHub. It runs in Docker, works on Windows, and is perfect for a classroom/lab environment.

---

## ✅ Ollama Status (Confirmed)

| Container | Image | Status | Port |
|---|---|---|---|
| `ollama` | `ollama/ollama:latest` | ✅ **Up** | `11434` |

**Models available:**
| Model | Size |
|---|---|
| `llama3.2:latest` | 2.0 GB |
| `qwen2.5:0.5b` | 397 MB |

> `.env` updated: `OLLAMA_MODEL=llama3.2:latest` ✓

---

## Step 1 — Add Gitea to Docker Compose

Add the Gitea service to `d:\CodeQuality\docker-compose.yml`:

```yaml
  gitea:
    image: gitea/gitea:latest
    restart: unless-stopped
    container_name: codeq_gitea
    ports:
      - "3001:3000"     # Web UI  → http://localhost:3001
      - "2222:22"       # SSH Git (optional)
    environment:
      - USER_UID=1000
      - USER_GID=1000
      - GITEA__database__DB_TYPE=sqlite3
      - GITEA__server__ROOT_URL=http://localhost:3001
      - GITEA__server__HTTP_PORT=3000
    volumes:
      - gitea_data:/data
    networks:
      - codeq_net
```

Also add `gitea_data:` under the `volumes:` section at the bottom.

---

## Step 2 — Start Gitea

```powershell
cd d:\CodeQuality
docker-compose up -d gitea
```

Wait about 30 seconds for Gitea to initialize.

---

## Step 3 — First-Run Setup (Web UI)

1. Open your browser → **http://localhost:3001**
2. You will see the **Gitea Installation Page** (first time only)
3. Fill in these settings:

| Setting | Value |
|---|---|
| **Database Type** | SQLite3 (already selected) |
| **Server Domain** | `localhost` |
| **Gitea Base URL** | `http://localhost:3001/` |
| **Log Path** | leave default |

4. Scroll down to **Administrator Account Settings**:

| Field | Value |
|---|---|
| **Admin Username** | `gitadmin` |
| **Admin Password** | `Admin@123` |
| **Admin Email** | `admin@college.edu` |

5. Click **"Install Gitea"** → Wait 10–15 seconds → You'll be redirected to the dashboard.

---

## Step 4 — Create an Organisation (Optional but Recommended)

> Organisations let you group all student repos under one namespace, e.g., `college-cs-2024`.

1. Click your avatar (top right) → **"+ New Organization"**
2. Organisation Name: `college-cs-2024`
3. Click **"Create Organization"**

---

## Step 5 — Create a Student User Account

### Option A — Admin creates accounts
1. Go to **Site Administration** (top-right avatar → Site Administration)
2. Click **Users** → **"Create User Account"**
3. Fill in:
   - Username: `student001`
   - Email: `student001@college.edu`
   - Password: `Student@123`
   - ☑ Uncheck "Send Register Notification Email"
4. Click **"Create User"**

### Option B — Students self-register
1. In Site Administration → **Settings** → enable **"Allow User Registration"**
2. Share the URL **http://localhost:3001/user/sign_up** with students

---

## Step 6 — Student Creates / Pushes a Repository

### Student logs in to Gitea:
1. Open **http://localhost:3001**
2. Login with their username/password
3. Click **"+ New Repository"**
4. Fill in:
   - Owner: (select their username)
   - Repository Name: `my-project`
   - Visibility: **Private** or **Public**
5. Click **"Create Repository"**

### Push existing code:
```bash
# On student's local machine — initialize git if not already
git init
git add .
git commit -m "Initial commit"

# Add the Gitea remote
git remote add origin http://localhost:3001/student001/my-project.git

# Push
git push -u origin main
```

---

## Step 7 — Generate an Access Token (for CodeQuality Analyzer)

The CodeQuality backend needs a token to clone **private** repos from Gitea.

### Create an Admin token (recommended for backend):
1. Log in as `gitadmin`
2. Click avatar → **Settings** → **Applications** tab
3. Under **"Generate New Token"**:
   - Token Name: `codeq-backend`
   - ☑ Check `read:repository`
4. Click **"Generate Token"**
5. **Copy the token immediately** — it won't be shown again!

---

## Step 8 — Update `.env` in CodeQuality

Open `d:\CodeQuality\.env` and update the Local Git section:

```env
# ── Local Git Server ──────────────────────────────────────────
GIT_LOCAL_ENABLED=true
GIT_LOCAL_HOST=http://localhost:3001
GIT_LOCAL_USER=gitadmin
GIT_LOCAL_TOKEN=<paste-your-token-here>
```

> **If backend runs inside Docker**, use the container name instead of `localhost`:
> ```env
> GIT_LOCAL_HOST=http://codeq_gitea:3000
> ```
> (Internal Docker port is `3000`, not `3001`)

---

## Step 9 — Test the Connection

```powershell
# Test cloning a public repo from Gitea
git clone http://localhost:3001/student001/my-project.git

# Test cloning with token (private repo)
git clone http://gitadmin:<YOUR_TOKEN>@localhost:3001/student001/my-project.git
```

---

## Step 10 — Student Submission Form

When students fill in the **CodeQuality Analyzer** web form, they select:

```
Repository Type: ○ GitHub Public  ○ GitHub Private  ● Local Git Server
Git Account Name: student001
Project Name:    my-project
```

> The backend will construct:
> `http://gitadmin:<TOKEN>@codeq_gitea:3000/student001/my-project.git`

---

## Full Updated docker-compose.yml (with Gitea)

```yaml
version: '3.9'

services:
  mongo:
    image: mongo:7
    restart: unless-stopped
    container_name: codeq_mongo
    ports: ["27017:27017"]
    volumes: [mongo_data:/data/db]
    networks: [codeq_net]

  sonarqube:
    image: sonarqube:community
    restart: unless-stopped
    container_name: codeq_sonar
    ports: ["9000:9000"]
    environment:
      SONAR_ES_BOOTSTRAP_CHECKS_DISABLE: "true"
    volumes:
      - sonar_data:/opt/sonarqube/data
      - sonar_logs:/opt/sonarqube/logs
      - sonar_extensions:/opt/sonarqube/extensions
    ulimits:
      nofile: { soft: 65536, hard: 65536 }
    networks: [codeq_net]

  ollama:
    image: ollama/ollama
    restart: unless-stopped
    container_name: codeq_ollama
    ports: ["11434:11434"]
    volumes: [ollama_data:/root/.ollama]
    networks: [codeq_net]

  gitea:
    image: gitea/gitea:latest
    restart: unless-stopped
    container_name: codeq_gitea
    ports:
      - "3001:3000"
      - "2222:22"
    environment:
      - USER_UID=1000
      - USER_GID=1000
      - GITEA__database__DB_TYPE=sqlite3
      - GITEA__server__ROOT_URL=http://localhost:3001
      - GITEA__server__HTTP_PORT=3000
    volumes: [gitea_data:/data]
    networks: [codeq_net]

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    restart: unless-stopped
    container_name: codeq_backend
    ports: ["5000:5000"]
    env_file: .env
    volumes:
      - ./backend/sonarReport:/app/sonarReport
      - /tmp/codeq_repos:/tmp/codeq_repos
    depends_on: [mongo, sonarqube, ollama, gitea]
    networks: [codeq_net]

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    restart: unless-stopped
    container_name: codeq_frontend
    ports: ["3000:3000"]
    depends_on: [backend]
    networks: [codeq_net]

networks:
  codeq_net:
    driver: bridge

volumes:
  mongo_data:
  sonar_data:
  sonar_logs:
  sonar_extensions:
  ollama_data:
  gitea_data:
```

---

## Port Summary (All Services)

| Service | URL | Purpose |
|---|---|---|
| **Frontend** | http://localhost:3000 | Student/Faculty App |
| **Gitea** | http://localhost:3001 | Local Git Dashboard |
| **SonarQube** | http://localhost:9000 | Code Analysis UI |
| **Backend API** | http://localhost:5000 | REST API |
| **Ollama** | http://localhost:11434 | AI (llama3.2) |
| **MongoDB** | localhost:27017 | Database |

---

## Troubleshooting

| Problem | Solution |
|---|---|
| Gitea page blank after install | Wait 30s, hard refresh (Ctrl+Shift+R) |
| Can't push — "repository not found" | Check the remote URL includes the correct username |
| Clone fails in backend | Use `codeq_gitea:3000` (not `localhost:3001`) as `GIT_LOCAL_HOST` |
| Token expired or lost | Generate a new token in Gitea Settings → Applications |
| SSH clone not working | Use HTTP clone with token instead for simplicity |

---

## Student Workflow Summary

```
Student opens Gitea (localhost:3001)
       ↓
Creates or pushes repository
       ↓
Opens CodeQuality App (localhost:3000)
       ↓
Fills form: Student ID, Name, Email, Git Account, Project Name
Selects: ● Local Git Server
       ↓
Clicks "Start Analysis"
       ↓
Backend clones from Gitea → Runs SonarQube → AI explains issues → PDF generated
       ↓
Student views dashboard + downloads PDF report
```
