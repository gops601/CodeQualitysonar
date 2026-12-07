# =============================================================================
# CodeQuality and SonarServer Docker Image Export Script
# Saves running sonarserver container state and codequality Docker stack to tar files
# =============================================================================

$ErrorActionPreference = "Stop"

# -- Configuration -------------------------------------------------------------
$BundleDir    = "D:\DockerImages\CodeQuality"
$ProjectDir   = $PSScriptRoot

# Images to export (name -> output filename)
$Images = @{
    "sonarserver:backup"       = "sonarserver.tar"
    "codeq-backend:latest"     = "codeq-backend.tar"
    "codeq-frontend:latest"    = "codeq-frontend.tar"
    "mongo:7"                  = "mongo-7.tar"
    "gitea/gitea:latest"       = "gitea-latest.tar"
}

# -- Helpers --------------------------------------------------------------------
function Write-Step($msg) {
    Write-Host "`n[>] $msg" -ForegroundColor Cyan
}
function Write-OK($msg) {
    Write-Host "  [+] $msg" -ForegroundColor Green
}
function Write-Info($msg) {
    Write-Host "  [i] $msg" -ForegroundColor DarkGray
}

# -- Step 1: Prepare export directory ------------------------------------------
Write-Step "Preparing export directory..."
New-Item -ItemType Directory -Force -Path $BundleDir | Out-Null
Write-OK "Export directory: $BundleDir"

# -- Step 2: Commit running sonarserver container ------------------------------
Write-Step "Committing running 'sonarserver' container to image 'sonarserver:backup'..."
docker commit sonarserver sonarserver:backup
if ($LASTEXITCODE -ne 0) {
    Write-Host "  [-] Failed to commit sonarserver container" -ForegroundColor Red
    exit 1
}
Write-OK "Committed 'sonarserver' successfully as 'sonarserver:backup'"

# -- Step 3: Save Docker images ------------------------------------------------
Write-Step "Saving Docker images to tar files (this may take a few minutes)..."

foreach ($image in $Images.GetEnumerator()) {
    $outFile = Join-Path $BundleDir $image.Value
    Write-Info "Saving: $($image.Key) -> $($image.Value)"
    docker save -o $outFile $image.Key
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  [-] Failed to save $($image.Key)" -ForegroundColor Red
        exit 1
    }
    $sizeMB = [math]::Round((Get-Item $outFile).Length / 1MB, 1)
    Write-OK "Saved ($sizeMB MB)"
}

# -- Step 4: Copy deployment configuration files -----------------------------
Write-Step "Copying deployment configuration files..."

$filesToCopy = @("docker-compose.yml", ".env")
foreach ($file in $filesToCopy) {
    $src = Join-Path $ProjectDir $file
    if (Test-Path $src) {
        Copy-Item $src -Destination $BundleDir
        Write-OK "Copied: $file"
    } else {
        Write-Host "  [!] Not found, skipping: $file" -ForegroundColor Yellow
    }
}

# -- Step 5: Generate load script for target machine ---------------------------
Write-Step "Generating loader scripts for the target server..."

# load-images.sh (Linux/Mac VPS)
$loadShLines = @(
    "#!/bin/bash",
    "# =============================================================",
    "# CodeQuality and SonarServer - Load Docker Images on Target Server",
    "# Run this script ONCE before running docker compose up",
    "# =============================================================",
    "set -e",
    "",
    'SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"',
    'echo ""',
    'echo "+--------------------------------------+"',
    'echo "|   CodeQuality Docker Image Loader    |"',
    'echo "+--------------------------------------+"',
    "",
    "load_image() {",
    '    echo ""',
    '    echo "  [>] Loading: $1"',
    '    docker load -i "$SCRIPT_DIR/$1"',
    '    echo "  [+] Done: $1"',
    "}",
    "",
    'load_image "sonarserver.tar"',
    'load_image "codeq-backend.tar"',
    'load_image "codeq-frontend.tar"',
    'load_image "mongo-7.tar"',
    'load_image "gitea-latest.tar"',
    "",
    'echo ""',
    'echo "  [SUCCESS] All images loaded successfully!"',
    'echo "  --> Next: Run   docker compose up -d"',
    'echo ""'
)
$loadShLines | Set-Content (Join-Path $BundleDir "load-images.sh") -Encoding UTF8
Write-OK "Created: load-images.sh  (Linux/Mac)"

# load-images.ps1 (Windows Server)
$loadPs1Lines = @(
    "# =============================================================",
    "# CodeQuality and SonarServer - Load Docker Images (Windows)",
    "# Run this script ONCE before running docker compose up",
    "# =============================================================",
    '$ErrorActionPreference = "Stop"',
    '$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path',
    "",
    'function Load-Image($file) {',
    '    Write-Host "`n  [>] Loading: $file" -ForegroundColor Cyan',
    '    docker load -i (Join-Path $ScriptDir $file)',
    '    if ($LASTEXITCODE -ne 0) { throw "Failed to load $file" }',
    '    Write-Host "  [+] Loaded: $file" -ForegroundColor Green',
    '}',
    "",
    'Write-Host "`n+--------------------------------------+" -ForegroundColor Magenta',
    'Write-Host "|   CodeQuality Docker Image Loader    |" -ForegroundColor Magenta',
    'Write-Host "+--------------------------------------+" -ForegroundColor Magenta',
    "",
    'Load-Image "sonarserver.tar"',
    'Load-Image "codeq-backend.tar"',
    'Load-Image "codeq-frontend.tar"',
    'Load-Image "mongo-7.tar"',
    'Load-Image "gitea-latest.tar"',
    "",
    'Write-Host "`n  [SUCCESS] All images loaded successfully!" -ForegroundColor Green',
    'Write-Host "  --> Next: Run   docker compose up -d`n" -ForegroundColor Yellow'
)
$loadPs1Lines | Set-Content (Join-Path $BundleDir "load-images.ps1") -Encoding UTF8
Write-OK "Created: load-images.ps1 (Windows)"

# -- Step 6: Generate DEPLOYMENT_README.md --------------------------------------
Write-Step "Generating DEPLOYMENT_README.md..."

$readmeLines = @(
    "# CodeQuality and SonarServer - Docker Deployment Bundle",
    "Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm')",
    "",
    "## Bundle Contents",
    "",
    "| File                    | Description                              |",
    "|-------------------------|------------------------------------------|",
    "| sonarserver.tar         | SonarQube application image (committed)  |",
    "| codeq-backend.tar       | CodeQuality backend image                |",
    "| codeq-frontend.tar      | CodeQuality frontend image               |",
    "| mongo-7.tar             | MongoDB 7 image                          |",
    "| gitea-latest.tar        | Gitea Git server image                   |",
    "| docker-compose.yml      | Stack orchestration configuration        |",
    "| .env                    | Environment variables config             |",
    "| load-images.sh          | Image loader script (Linux / Mac)        |",
    "| load-images.ps1         | Image loader script (Windows PowerShell) |",
    "",
    "---",
    "",
    "## Deployment Steps (Linux / Mac VPS)",
    "",
    '```bash',
    "# 1. Transfer the entire folder to the target server",
    "scp -r ./CodeQuality user@your-vps-ip:/opt/codequality/",
    "",
    "# 2. SSH into the server",
    "ssh user@your-vps-ip",
    "",
    "# 3. Navigate to the deployment folder",
    "cd /opt/codequality/",
    "",
    "# 4. Load all images into Docker (one-time step)",
    "chmod +x load-images.sh",
    "./load-images.sh",
    "",
    "# 5. Adjust environment configurations if needed",
    "nano .env",
    "",
    "# 6. Start the application stack",
    "docker compose up -d",
    "",
    "# 7. Verify all containers are running",
    "docker compose ps",
    '```',
    "",
    "---",
    "",
    "## Deployment Steps (Windows)",
    "",
    '```powershell',
    "# 1. Navigate to the deployment folder on the target machine",
    "cd D:\DockerImages\CodeQuality",
    "",
    "# 2. Load all images into Docker (one-time step)",
    ".\load-images.ps1",
    "",
    "# 3. Review and edit environment variables if needed",
    "notepad .env",
    "",
    "# 4. Start the application stack",
    "docker compose up -d",
    "",
    "# 5. Verify all containers are running",
    "docker compose ps",
    '```',
    "",
    "---",
    "",
    "## Running Service Endpoints",
    "",
    "| Service         | Port | URL                        |",
    "|-----------------|------|----------------------------|",
    "| CodeQ Frontend  | 3010 | http://your-server:3010    |",
    "| CodeQ Backend   | 5000 | http://your-server:5000    |",
    "| SonarQube Server| 9002 | http://your-server:9002    |",
    "| Gitea Server    | 3001 | http://your-server:3001    |",
    "| MongoDB         | 27017| Internal (codeq_net)       |",
    "",
    "---",
    "",
    "## Important Notes",
    "",
    "- Volume Data: The databases/volumetric data (e.g. SonarQube projects, Gitea repositories, MongoDB database records) are NOT packaged inside these images.",
    "- If you need to copy existing project database data, also zip and transfer the volume directories/data from the host machine to the target machine.",
    "- Ensure ports 3010, 5000, 9002, and 3001 are open in the target machine's firewall."
)
$readmeLines | Set-Content (Join-Path $BundleDir "DEPLOYMENT_README.md") -Encoding UTF8
Write-OK "Created: DEPLOYMENT_README.md"

# -- Step 7: Final summary ------------------------------------------------------
Write-Step "Export complete! Bundle summary:"

Get-ChildItem $BundleDir | ForEach-Object {
    $sizeMB = if ($_.Length -gt 0) { "$([math]::Round($_.Length / 1MB, 1)) MB" } else { "-" }
    Write-Host ("  {0,-35} {1}" -f $_.Name, $sizeMB) -ForegroundColor White
}

$totalMB = [math]::Round((Get-ChildItem $BundleDir -Recurse -File | Measure-Object Length -Sum).Sum / 1MB, 1)

Write-Host ""
Write-Host "===================================================" -ForegroundColor DarkCyan
Write-Host "  [+] Bundle ready at: $BundleDir" -ForegroundColor Green
Write-Host "  [+] Total size:      $totalMB MB" -ForegroundColor Green
Write-Host "  [i] See DEPLOYMENT_README.md for instructions." -ForegroundColor Yellow
Write-Host "===================================================" -ForegroundColor DarkCyan
Write-Host ""
