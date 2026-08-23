import os
import subprocess
import sys
from pathlib import Path

def check_file_exists(path: Path) -> bool:
    if path.exists():
        print(f"File Check: {path} - PRESENT")
        return True
    else:
        print(f"File Check: {path} - MISSING")
        return False

def verify_code_contains(path: Path, pattern: str) -> bool:
    if not path.exists():
        return False
    content = path.read_text(encoding='utf-8')
    if pattern in content:
        print(f"Pattern Check: Found '{pattern}' in {path.name} - OK")
        return True
    else:
        print(f"Pattern Check: Missing '{pattern}' in {path.name} - FAIL")
        return False

def verify_code_not_contains(path: Path, pattern: str) -> bool:
    if not path.exists():
        return False
    content = path.read_text(encoding='utf-8')
    if pattern in content:
        print(f"Pattern Check: Found illegal '{pattern}' in {path.name} - FAIL")
        return False
    else:
        print(f"Pattern Check: Missing illegal '{pattern}' in {path.name} - OK")
        return True

if __name__ == "__main__":
    print("\n" + "="*50)
    print("STEP 15 SLEEPGUARDIAN AI REACT DASHBOARD VALIDATION")
    print("="*50 + "\n")

    root = Path(__file__).parent
    frontend_dir = root / "frontend"

    # 1. Environment configuration
    env_ok = "FAIL"
    env_file = frontend_dir / ".env"
    if check_file_exists(env_file):
        content = env_file.read_text(encoding='utf-8')
        if "VITE_API_BASE_URL=" in content:
            env_ok = "PASS"

    # 2. File Structure Presence Checks
    required_files = [
        frontend_dir / "src" / "api" / "axios.js",
        frontend_dir / "src" / "api" / "authApi.js",
        frontend_dir / "src" / "api" / "personApi.js",
        frontend_dir / "src" / "api" / "sleepSessionApi.js",
        frontend_dir / "src" / "api" / "movementApi.js",
        frontend_dir / "src" / "api" / "reportApi.js",
        frontend_dir / "src" / "api" / "cameraApi.js",
        
        frontend_dir / "src" / "components" / "layout" / "Sidebar.jsx",
        frontend_dir / "src" / "components" / "layout" / "Navbar.jsx",
        frontend_dir / "src" / "components" / "layout" / "PageHeader.jsx",
        
        frontend_dir / "src" / "components" / "dashboard" / "StatCard.jsx",
        frontend_dir / "src" / "components" / "dashboard" / "ResidentStatusCard.jsx",
        frontend_dir / "src" / "components" / "dashboard" / "SleepStatusBadge.jsx",
        frontend_dir / "src" / "components" / "dashboard" / "WeeklySleepChart.jsx",
        frontend_dir / "src" / "components" / "dashboard" / "MovementChart.jsx",
        frontend_dir / "src" / "components" / "dashboard" / "RecentEvents.jsx",
        
        frontend_dir / "src" / "components" / "residents" / "ResidentTable.jsx",
        frontend_dir / "src" / "components" / "residents" / "ResidentCard.jsx",
        frontend_dir / "src" / "components" / "residents" / "ResidentSearch.jsx",
        frontend_dir / "src" / "components" / "residents" / "ResidentFilters.jsx",
        
        frontend_dir / "src" / "components" / "reports" / "DailyReportCard.jsx",
        frontend_dir / "src" / "components" / "reports" / "MonthlyReportCard.jsx",
        frontend_dir / "src" / "components" / "reports" / "SleepDurationChart.jsx",
        frontend_dir / "src" / "components" / "reports" / "SleepEfficiencyChart.jsx",
        
        frontend_dir / "src" / "components" / "common" / "Loading.jsx",
        frontend_dir / "src" / "components" / "common" / "ErrorMessage.jsx",
        frontend_dir / "src" / "components" / "common" / "EmptyState.jsx",
        frontend_dir / "src" / "components" / "common" / "ProtectedRoute.jsx",
        
        frontend_dir / "src" / "pages" / "Login.jsx",
        frontend_dir / "src" / "pages" / "Dashboard.jsx",
        frontend_dir / "src" / "pages" / "Residents.jsx",
        frontend_dir / "src" / "pages" / "ResidentDetails.jsx",
        frontend_dir / "src" / "pages" / "Reports.jsx",
        frontend_dir / "src" / "pages" / "Cameras.jsx",
        frontend_dir / "src" / "pages" / "Profile.jsx",
        
        frontend_dir / "src" / "context" / "AuthContext.jsx",
        frontend_dir / "src" / "hooks" / "useAuth.js",
        frontend_dir / "src" / "hooks" / "useDashboard.js",
        frontend_dir / "src" / "hooks" / "useResidents.js",
        frontend_dir / "src" / "utils" / "formatDuration.js",
        frontend_dir / "src" / "utils" / "formatDate.js",
        frontend_dir / "src" / "utils" / "status.js",
        
        frontend_dir / "src" / "App.jsx",
        frontend_dir / "src" / "main.jsx"
    ]

    all_files_ok = "PASS"
    for f in required_files:
        if not check_file_exists(f):
            all_files_ok = "FAIL"

    # 3. Code logic integration verification
    login_page_ok = "FAIL"
    login_file = frontend_dir / "src" / "pages" / "Login.jsx"
    if verify_code_contains(login_file, "login(") and verify_code_contains(login_file, "handleSubmit"):
        login_page_ok = "PASS"

    auth_context_ok = "FAIL"
    context_file = frontend_dir / "src" / "context" / "AuthContext.jsx"
    if (verify_code_contains(context_file, "localStorage.setItem('sg_token'") and 
        verify_code_contains(context_file, "logout")):
        auth_context_ok = "PASS"

    protected_routes_ok = "FAIL"
    app_file = frontend_dir / "src" / "App.jsx"
    if verify_code_contains(app_file, "ProtectedRoute"):
        protected_routes_ok = "PASS"

    no_hardcoded_stats = "FAIL"
    dash_file = frontend_dir / "src" / "pages" / "Dashboard.jsx"
    # Ensure stats values (50, 32, 18, 8) are not hardcoded inside Dashboard.jsx
    if (verify_code_not_contains(dash_file, 'value={50}') and 
        verify_code_not_contains(dash_file, 'value={32}') and 
        verify_code_not_contains(dash_file, 'value={18}') and 
        verify_code_not_contains(dash_file, 'value={8}') and
        verify_code_not_contains(dash_file, 'value="50"') and 
        verify_code_not_contains(dash_file, 'value="32"') and 
        verify_code_not_contains(dash_file, 'value="18"') and 
        verify_code_not_contains(dash_file, 'value="8"')):
        no_hardcoded_stats = "PASS"

    role_restrictions_ok = "FAIL"
    res_page_file = frontend_dir / "src" / "pages" / "Residents.jsx"
    cam_page_file = frontend_dir / "src" / "pages" / "Cameras.jsx"
    if (verify_code_contains(res_page_file, "role === 'ADMIN'") or verify_code_contains(res_page_file, "isAdmin")) and \
       (verify_code_contains(cam_page_file, "role === 'ADMIN'") or verify_code_contains(cam_page_file, "isAdmin")):
        role_restrictions_ok = "PASS"

    axios_interceptors_ok = "FAIL"
    axios_file = frontend_dir / "src" / "api" / "axios.js"
    if verify_code_contains(axios_file, "interceptors.response") and verify_code_contains(axios_file, "Bearer"):
        axios_interceptors_ok = "PASS"

    # 4. Compiles successfully
    print("\nRunning Vite production build to verify syntax/compilation...")
    build_ok = "FAIL"
    try:
        # Run npm run build inside the frontend directory
        result = subprocess.run(
            ["npm", "run", "build"],
            cwd=str(frontend_dir),
            shell=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=90
        )
        if result.returncode == 0:
            print("Vite build: SUCCESS")
            build_ok = "PASS"
        else:
            print(f"Vite build: FAILED\nStdout:\n{result.stdout}\nStderr:\n{result.stderr}")
    except Exception as e:
        print(f"Vite build execution error: {e}")

    step15_passed = (
        env_ok == "PASS" and
        all_files_ok == "PASS" and
        login_page_ok == "PASS" and
        auth_context_ok == "PASS" and
        protected_routes_ok == "PASS" and
        no_hardcoded_stats == "PASS" and
        role_restrictions_ok == "PASS" and
        axios_interceptors_ok == "PASS" and
        build_ok == "PASS"
    )

    print("\n" + "="*50)
    print("STEP 15 VALIDATION REPORT SUMMARY")
    print("="*50 + "\n")
    print(f"Environment configuration: {env_ok}")
    print(f"File structure check: {all_files_ok}")
    print(f"Login page integration: {login_page_ok}")
    print(f"AuthContext validation: {auth_context_ok}")
    print(f"Protected routes configuration: {protected_routes_ok}")
    print(f"No hardcoded stats in Dashboard: {no_hardcoded_stats}")
    print(f"Role-based UI restrictions: {role_restrictions_ok}")
    print(f"Axios interceptors verification: {axios_interceptors_ok}")
    print(f"React production compilation: {build_ok}\n")
    
    print("FINAL RESULT")
    print("============\n")
    print(f"STEP 15: {'PASS' if step15_passed else 'FAIL'}\n")

    if not step15_passed:
        sys.exit(1)
    sys.exit(0)
