# Stop any existing processes on the target ports to ensure a clean boot
$ports = @(8000, 8087, 5173)
foreach ($port in $ports) {
    # Find process listening on port
    $process = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
    if ($process) {
        Write-Host "Killing process $process on port $port"
        Stop-Process -Id $process -Force -ErrorAction SilentlyContinue
    }
}

Write-Host "Starting SleepGuardian Spring Boot Backend..."
Start-Process powershell -ArgumentList "-NoExit", "-Title", "SleepGuardian - Backend", "-Command", "cd backend; mvn spring-boot:run"

Write-Host "Starting SleepGuardian AI Service (FastAPI)..."
Start-Process powershell -ArgumentList "-NoExit", "-Title", "SleepGuardian - AI Service", "-Command", "cd ai-service; .\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"

Write-Host "Starting SleepGuardian React Frontend..."
Start-Process powershell -ArgumentList "-NoExit", "-Title", "SleepGuardian - Frontend", "-Command", "cd frontend; npm run dev"

Write-Host "All systems are booting up in separate windows!"
