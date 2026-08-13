import os
import subprocess
import time
import json
import urllib.request
import urllib.error
import socket
from pathlib import Path

def is_port_open(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(('127.0.0.1', port)) == 0

def make_request(url: str, method: str = 'GET', data: dict = None, token: str = None, headers_override: dict = None) -> tuple:
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f"Bearer {token}"
    if headers_override:
        headers.update(headers_override)
        
    req_data = json.dumps(data).encode('utf-8') if data else None
    req = urllib.request.Request(url, data=req_data, headers=headers, method=method)
    
    try:
        with urllib.request.urlopen(req) as response:
            status_code = response.status
            response_data = json.loads(response.read().decode('utf-8'))
            return status_code, response_data
    except urllib.error.HTTPError as e:
        status_code = e.code
        try:
            response_data = json.loads(e.read().decode('utf-8'))
        except Exception:
            response_data = None
        return status_code, response_data
    except Exception as e:
        return 500, {"message": str(e)}

if __name__ == "__main__":
    print("\n" + "="*50)
    print("STEP 14 MONTHLY REPORT VALIDATION RUNNER")
    print("="*50 + "\n")

    # Clean up any processes on port 8087
    for port in [8087]:
        try:
            output = subprocess.check_output(f"netstat -ano | findstr :{port}", shell=True).decode()
            pids = set()
            for line in output.strip().split('\n'):
                parts = line.split()
                if len(parts) >= 5 and (parts[1].endswith(f':{port}') or parts[1].endswith(f'.{port}')):
                    pids.add(parts[-1])
            for pid in pids:
                if pid != "0" and pid.isdigit():
                    print(f"Killing old process with PID {pid} on port {port}...")
                    subprocess.run(f"taskkill /F /PID {pid}", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    time.sleep(0.5)
        except Exception:
            pass

    backend_jar = Path("backend/target/backend-0.0.1-SNAPSHOT.jar")
    java_bin = Path(r"C:\Program Files\Microsoft\jdk-17.0.13.11-hotspot\bin\java.exe")
    if not java_bin.exists():
        java_bin = Path("java")

    # Start Spring Boot on port 8087
    print("Starting Spring Boot application process on port 8087...")
    backend_log = open("backend_startup.log", "w")
    backend_process = subprocess.Popen(
        [str(java_bin), "-jar", str(backend_jar)],
        stdout=backend_log,
        stderr=backend_log
    )

    print("Waiting for Spring Boot to initialize...")
    ready = False
    for i in range(50):
        if is_port_open(8087):
            ready = True
            break
        time.sleep(1.0)

    if not ready:
        print("Error: Spring Boot failed to start within the timeout limit.")
        subprocess.run(f"taskkill /F /T /PID {backend_process.pid}", shell=True)
        backend_log.close()
        exit(1)

    print("Spring Boot is running.\n")

    springboot_startup = "FAIL"
    mongo_ok = "FAIL"
    person_exists = "FAIL"
    daily_report_data = "FAIL"
    monthly_report_generation = "FAIL"
    average_sleep_calculation = "FAIL"
    maximum_sleep_calculation = "FAIL"
    minimum_sleep_calculation = "FAIL"
    average_sleep_time = "FAIL"
    average_wake_time = "FAIL"
    average_interruptions = "FAIL"
    average_movement = "FAIL"
    average_efficiency = "FAIL"
    month_filtering = "FAIL"
    person_isolation = "FAIL"
    trend_calculation = "FAIL"
    empty_month_handling = "FAIL"
    february_handling = "FAIL"
    leap_year_handling = "FAIL"
    month_boundary_handling = "FAIL"
    admin_authorization = "FAIL"
    caretaker_authorization = "FAIL"
    unauthorized_access = "FAIL"
    mongo_persistence_query = "FAIL"
    global_exception_handling = "FAIL"

    base_url = "http://127.0.0.1:8087/api"
    service_secret = "development-secret-key-change-me"
    
    timestamp_seed = int(time.time())
    ct1_email = f"ct1_{timestamp_seed}@example.com"
    ct2_email = f"ct2_{timestamp_seed}@example.com"
    admin_email = f"admin_{timestamp_seed}@example.com"
    password = "Password@123"

    try:
        if is_port_open(8087):
            springboot_startup = "PASS"
        if is_port_open(27017):
            mongo_ok = "PASS"

        # Register and Login Users
        make_request(f"{base_url}/auth/register", "POST", {"name": "Caretaker 1", "email": ct1_email, "password": password, "role": "CARETAKER"})
        _, ct1_login = make_request(f"{base_url}/auth/login", "POST", {"email": ct1_email, "password": password})
        ct1_token = ct1_login["data"]["token"]

        make_request(f"{base_url}/auth/register", "POST", {"name": "Caretaker 2", "email": ct2_email, "password": password, "role": "CARETAKER"})
        _, ct2_login = make_request(f"{base_url}/auth/login", "POST", {"email": ct2_email, "password": password})
        ct2_token = ct2_login["data"]["token"]

        make_request(f"{base_url}/auth/register", "POST", {"name": "Admin", "email": admin_email, "password": password, "role": "ADMIN"})
        _, admin_login = make_request(f"{base_url}/auth/login", "POST", {"email": admin_email, "password": password})
        admin_token = admin_login["data"]["token"]

        # 1. Person exists
        person_data = {
            "name": "Rahul Sharma",
            "age": 72,
            "gender": "MALE",
            "room": "101",
            "bed": "A",
            "guardianName": "Amit Sharma",
            "guardianContact": "+919876543210"
        }
        status, res = make_request(f"{base_url}/persons", "POST", person_data, token=ct1_token)
        if status == 200 and res.get("success") is True:
            person_id = res["data"]["id"]
            person_exists = "PASS"
        else:
            raise Exception("Failed to create person")

        # Create camera
        make_request(f"{base_url}/cameras/cam-101/start", "POST", {"source": "videos/test1.mp4"}, token=ct1_token)
        make_request(f"{base_url}/cameras/cam-101/stop", "POST", token=ct1_token)

        # 2. Insert controlled daily_reports test data for August 2026
        # Day 5, 10, 15 (First half)
        # Day 20, 25 (Second half)
        # Seed daily reports manually using generate manually or seed into MongoDB
        # To bypass AI event stream timing issues, we can directly generate daily reports by seeding completed sleep sessions first and generating daily reports!
        # First half sleep sessions:
        # Day 5: 22:30 -> 06:30 (cross-midnight, assigned to sleep start date Aug 5) (480 minutes duration)
        # Day 10: 23:00 -> 06:00 (420 minutes duration)
        # Day 15: 22:45 -> 05:45 (420 minutes duration)
        # Second half sleep sessions:
        # Day 20: 23:30 -> 07:30 (480 minutes duration)
        # Day 25: 23:15 -> 07:15 (480 minutes duration)
        
        # Let's seed the completed sleep sessions for August 2026
        # Default timezone: Asia/Kolkata (UTC+5:30)
        # Seed Day 5
        s5_start = "2026-08-05T17:00:00Z" # 22:30 Kolkata
        s5_wake = "2026-08-06T01:00:00Z"  # 06:30 Kolkata
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s5-s-{timestamp_seed}", "eventType": "sleep-start", "timestamp": s5_start, "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s5-m1-{timestamp_seed}", "eventType": "movement", "timestamp": "2026-08-05T18:00:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1", "metadata": {"movementScore": 0.20, "movementType": "body-movement"}}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s5-w-{timestamp_seed}", "eventType": "wake-up", "timestamp": s5_wake, "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})

        # Seed Day 10
        s10_start = "2026-08-10T17:30:00Z" # 23:00 Kolkata
        s10_wake = "2026-08-11T00:30:00Z" # 06:00 Kolkata
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s10-s-{timestamp_seed}", "eventType": "sleep-start", "timestamp": s10_start, "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s10-m1-{timestamp_seed}", "eventType": "movement", "timestamp": "2026-08-10T18:30:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1", "metadata": {"movementScore": 0.30, "movementType": "body-movement"}}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s10-w-{timestamp_seed}", "eventType": "wake-up", "timestamp": s10_wake, "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})

        # Seed Day 15
        s15_start = "2026-08-15T17:15:00Z" # 22:45 Kolkata
        s15_wake = "2026-08-16T00:15:00Z" # 05:45 Kolkata
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s15-s-{timestamp_seed}", "eventType": "sleep-start", "timestamp": s15_start, "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s15-m1-{timestamp_seed}", "eventType": "movement", "timestamp": "2026-08-15T18:15:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1", "metadata": {"movementScore": 0.25, "movementType": "body-movement"}}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s15-w-{timestamp_seed}", "eventType": "wake-up", "timestamp": s15_wake, "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})

        # Seed Day 20
        s20_start = "2026-08-20T18:00:00Z" # 23:30 Kolkata
        s20_wake = "2026-08-21T02:00:00Z" # 07:30 Kolkata
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s20-s-{timestamp_seed}", "eventType": "sleep-start", "timestamp": s20_start, "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s20-m1-{timestamp_seed}", "eventType": "movement", "timestamp": "2026-08-20T19:00:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1", "metadata": {"movementScore": 0.10, "movementType": "body-movement"}}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s20-w-{timestamp_seed}", "eventType": "wake-up", "timestamp": s20_wake, "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})

        # Seed Day 25
        s25_start = "2026-08-25T17:45:00Z" # 23:15 Kolkata
        s25_wake = "2026-08-26T01:45:00Z" # 07:15 Kolkata
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s25-s-{timestamp_seed}", "eventType": "sleep-start", "timestamp": s25_start, "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s25-m1-{timestamp_seed}", "eventType": "movement", "timestamp": "2026-08-25T18:45:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1", "metadata": {"movementScore": 0.15, "movementType": "body-movement"}}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s25-w-{timestamp_seed}", "eventType": "wake-up", "timestamp": s25_wake, "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})

        # Explicitly trigger daily report generation for these 5 days
        for day in [5, 10, 15, 20, 25]:
            date_str = f"2026-08-{day:02d}"
            make_request(f"{base_url}/persons/{person_id}/reports/{date_str}/generate", "POST", token=ct1_token)

        # Check daily report data count
        status_d, res_d = make_request(f"{base_url}/persons/{person_id}/reports", "GET", token=ct1_token)
        if status_d == 200 and len(res_d.get("data", [])) == 5:
            daily_report_data = "PASS"

        # 3. Call monthly report API (GET param-based)
        status_m, res_m = make_request(f"{base_url}/persons/{person_id}/monthly-reports", "GET", data=None, token=ct1_token, headers_override=None)
        # Note: make_request helper uses urllib.request which doesn't append query params automatically, so let's call with formatted URL
        status_m, res_m = make_request(f"{base_url}/persons/{person_id}/monthly-reports?year=2026&month=8", "GET", token=ct1_token)
        if status_m == 200 and res_m.get("success") is True:
            monthly_report_generation = "PASS"
            rep = res_m["data"]
            print(f"DEBUG rep: {rep}")
            
            # 4. Verify calculated values
            # Average Sleep Duration
            if rep.get("averageSleepMinutes") == 456.0:
                average_sleep_calculation = "PASS"
            
            # Maximum/Minimum Sleep
            if rep.get("maximumSleepMinutes") == 480:
                maximum_sleep_calculation = "PASS"
            if rep.get("minimumSleepMinutes") == 420:
                minimum_sleep_calculation = "PASS"

            # Average Sleep Time / Wake Time (circular averaging of 22:30, 23:00, 22:45, 23:30, 23:15 -> 23:00)
            if rep.get("averageSleepTime") == "23:00":
                average_sleep_time = "PASS"
            if rep.get("averageWakeTime") == "06:35": # circular avg of 06:30, 06:00, 05:45, 07:30, 07:15 -> 06:35
                average_wake_time = "PASS"

            # Average Interruptions (each day had 1 movement log -> 1.0)
            if rep.get("averageInterruptions") == 1.0:
                average_interruptions = "PASS"

            # Average Movement score ( (0.2+0.3+0.25+0.1+0.15)/5 = 1.0 / 5 = 0.20 )
            if rep.get("averageMovement") == 0.20:
                average_movement = "PASS"

            # Average sleep efficiency (all completed durations equal time in bed -> 100.0)
            if rep.get("averageEfficiencyPct") == 100.0:
                average_efficiency = "PASS"

            # Trend calculation (First half avg: 440.0, Second half avg: 480.0 -> IMPROVING)
            if rep.get("trend") == "IMPROVING":
                trend_calculation = "PASS"

        # Month filtering boundary check: seed a report on July 31 and Sept 1
        # Seed sleep session on July 31
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s-july-{timestamp_seed}", "eventType": "sleep-start", "timestamp": "2026-07-31T17:00:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"w-july-{timestamp_seed}", "eventType": "wake-up", "timestamp": "2026-08-01T01:00:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/persons/{person_id}/reports/2026-07-31/generate", "POST", token=ct1_token)

        status_filt, res_filt = make_request(f"{base_url}/persons/{person_id}/monthly-reports?year=2026&month=8", "GET", token=ct1_token)
        if status_filt == 200 and res_filt["data"].get("daysWithSleepData") == 5:
            month_filtering = "PASS"
            month_boundary_handling = "PASS"

        # Person isolation check
        person_data2 = dict(person_data, name="Rahul Sharma 2")
        _, res_p2 = make_request(f"{base_url}/persons", "POST", person_data2, token=ct1_token)
        person_id2 = res_p2["data"]["id"]
        make_request(f"{base_url}/persons/{person_id2}/reports/2026-08-05/generate", "POST", token=ct1_token) # No data, empty report

        status_iso, res_iso = make_request(f"{base_url}/persons/{person_id2}/monthly-reports?year=2026&month=8", "GET", token=ct1_token)
        if status_iso == 200 and res_iso["data"].get("daysWithSleepData") == 0:
            person_isolation = "PASS"

        # Empty month handling
        status_empty, res_empty = make_request(f"{base_url}/persons/{person_id}/monthly-reports?year=2026&month=9", "GET", token=ct1_token)
        if status_empty == 200 and res_empty["data"].get("daysWithSleepData") == 0:
            empty_month_handling = "PASS"

        # February handling
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s-feb-{timestamp_seed}", "eventType": "sleep-start", "timestamp": "2023-02-28T17:00:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"w-feb-{timestamp_seed}", "eventType": "wake-up", "timestamp": "2023-03-01T01:00:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/persons/{person_id}/reports/2023-02-28/generate", "POST", token=ct1_token)
        
        status_feb, res_feb = make_request(f"{base_url}/persons/{person_id}/monthly-reports?year=2023&month=2", "GET", token=ct1_token)
        if status_feb == 200 and res_feb["data"].get("daysWithSleepData") == 1:
            february_handling = "PASS"

        # Leap year handling
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"s-leap-{timestamp_seed}", "eventType": "sleep-start", "timestamp": "2024-02-29T17:00:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/ai/events", "POST", {"eventId": f"w-leap-{timestamp_seed}", "eventType": "wake-up", "timestamp": "2024-03-01T01:00:00Z", "cameraId": "cam-101", "personId": person_id, "trackId": "1"}, headers_override={"X-AI-Service-Key": service_secret})
        make_request(f"{base_url}/persons/{person_id}/reports/2024-02-29/generate", "POST", token=ct1_token)

        status_leap, res_leap = make_request(f"{base_url}/persons/{person_id}/monthly-reports?year=2024&month=2", "GET", token=ct1_token)
        if status_leap == 200 and res_leap["data"].get("daysWithSleepData") == 1:
            leap_year_handling = "PASS"

        # ADMIN authorization check
        status_auth_ad, res_auth_ad = make_request(f"{base_url}/persons/{person_id}/monthly-reports?year=2026&month=8", "GET", token=admin_token)
        if status_auth_ad == 200 and res_auth_ad.get("success") is True:
            admin_authorization = "PASS"

        # CARETAKER authorization check (Caretaker 2 trying to access Person 1 -> 403)
        status_auth_ct, _ = make_request(f"{base_url}/persons/{person_id}/monthly-reports?year=2026&month=8", "GET", token=ct2_token)
        if status_auth_ct == 403:
            caretaker_authorization = "PASS"

        # Unauthorized access check (no token -> 401)
        status_unauth, _ = make_request(f"{base_url}/persons/{person_id}/monthly-reports?year=2026&month=8", "GET")
        if status_unauth == 401:
            unauthorized_access = "PASS"

        # MongoDB persistence/query (retrieve report via path based API GET /api/persons/{personId}/monthly-reports/{year}/{month})
        status_path, res_path = make_request(f"{base_url}/persons/{person_id}/monthly-reports/2026/8", "GET", token=ct1_token)
        if status_path == 200 and res_path.get("success") is True:
            mongo_persistence_query = "PASS"

        # Global exception handling check (month 13 -> 400 Bad Request)
        status_err, _ = make_request(f"{base_url}/persons/{person_id}/monthly-reports?year=2026&month=13", "GET", token=ct1_token)
        if status_err == 400:
            global_exception_handling = "PASS"

    except Exception as e:
        print(f"Exception during validation: {e}")

    finally:
        print("Cleaning up validation processes...")
        backend_process.terminate()
        try:
            backend_process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            subprocess.run(f"taskkill /F /PID {backend_process.pid}", shell=True)
        backend_log.close()

    step14_passed = (
        springboot_startup == "PASS" and
        mongo_ok == "PASS" and
        person_exists == "PASS" and
        daily_report_data == "PASS" and
        monthly_report_generation == "PASS" and
        average_sleep_calculation == "PASS" and
        maximum_sleep_calculation == "PASS" and
        minimum_sleep_calculation == "PASS" and
        average_sleep_time == "PASS" and
        average_wake_time == "PASS" and
        average_interruptions == "PASS" and
        average_movement == "PASS" and
        average_efficiency == "PASS" and
        month_filtering == "PASS" and
        person_isolation == "PASS" and
        trend_calculation == "PASS" and
        empty_month_handling == "PASS" and
        february_handling == "PASS" and
        leap_year_handling == "PASS" and
        month_boundary_handling == "PASS" and
        admin_authorization == "PASS" and
        caretaker_authorization == "PASS" and
        unauthorized_access == "PASS" and
        mongo_persistence_query == "PASS" and
        global_exception_handling == "PASS"
    )

    print("\n" + "="*50)
    print("STEP 14 MONTHLY REPORT VALIDATION")
    print("="*50 + "\n")
    print(f"Spring Boot startup: {springboot_startup}")
    print(f"MongoDB connection: {mongo_ok}")
    print(f"Person exists: {person_exists}\n")
    print(f"Daily report data: {daily_report_data}")
    print(f"Monthly report generation: {monthly_report_generation}\n")
    print(f"Average sleep calculation: {average_sleep_calculation}")
    print(f"Maximum sleep calculation: {maximum_sleep_calculation}")
    print(f"Minimum sleep calculation: {minimum_sleep_calculation}\n")
    print(f"Average sleep time: {average_sleep_time}")
    print(f"Average wake time: {average_wake_time}\n")
    print(f"Average interruptions: {average_interruptions}")
    print(f"Average movement: {average_movement}")
    print(f"Average efficiency: {average_efficiency}\n")
    print(f"Month filtering: {month_filtering}")
    print(f"Person isolation: {person_isolation}\n")
    print(f"Trend calculation: {trend_calculation}\n")
    print(f"Empty month handling: {empty_month_handling}")
    print(f"February handling: {february_handling}")
    print(f"Leap year handling: {leap_year_handling}")
    print(f"Month boundary handling: {month_boundary_handling}\n")
    print(f"ADMIN authorization: {admin_authorization}")
    print(f"CARETAKER authorization: {caretaker_authorization}")
    print(f"Unauthorized access: {unauthorized_access}\n")
    print(f"MongoDB persistence/query: {mongo_persistence_query}")
    print(f"Global exception handling: {global_exception_handling}\n")
    print("FINAL RESULT")
    print("============\n")
    print(f"STEP 14: {'PASS' if step14_passed else 'FAIL'}\n")
    
    if not step14_passed:
        exit(1)
