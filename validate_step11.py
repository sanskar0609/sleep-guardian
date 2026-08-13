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
    print("STEP 11 SLEEP SESSION LIFECYCLE VALIDATION RUNNER")
    print("="*50 + "\n")

    # Clean up any orphaned processes on port 8000 or 8087
    for port in [8000, 8087]:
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
    fastapi_run_script = Path("ai-service/run.py")
    python_bin = Path("ai-service/venv/Scripts/python.exe")
    java_bin = Path(r"C:\Program Files\Microsoft\jdk-17.0.13.11-hotspot\bin\java.exe")
    
    if not java_bin.exists():
        java_bin = Path("java")

    # Step 1: Start FastAPI on port 8000
    fastapi_process = None
    if not is_port_open(8000):
        print("Starting FastAPI AI service process on port 8000...")
        fastapi_log = open("fastapi_startup.log", "w")
        fastapi_process = subprocess.Popen(
            [str(python_bin.resolve()), "run.py"],
            stdout=fastapi_log,
            stderr=fastapi_log,
            cwd=str(Path("ai-service").resolve())
        )

    # Step 2: Start Spring Boot on port 8087
    print("Starting Spring Boot application process on port 8087...")
    backend_log = open("backend_startup.log", "w")
    backend_process = subprocess.Popen(
        [str(java_bin), "-jar", str(backend_jar)],
        stdout=backend_log,
        stderr=backend_log
    )

    # Poll both ports
    print("Waiting for services to initialize...")
    ready = False
    for i in range(50):
        fastapi_up = is_port_open(8000)
        backend_up = is_port_open(8087)
        if fastapi_up and backend_up:
            ready = True
            break
        time.sleep(1.0)

    if not ready:
        print("Error: Services failed to start within the timeout limit.")
        if fastapi_process: subprocess.run(f"taskkill /F /T /PID {fastapi_process.pid}", shell=True)
        subprocess.run(f"taskkill /F /T /PID {backend_process.pid}", shell=True)
        backend_log.close()
        exit(1)

    print("Both services are running and connected.\n")

    # Initialize check results
    springboot_startup = "FAIL"
    mongo_ok = "FAIL"
    ai_connection_ok = "FAIL"
    person_exists = "FAIL"
    camera_exists = "FAIL"
    sleep_start_accepted = "FAIL"
    sleep_session_created = "FAIL"
    initial_status_in_progress = "FAIL"
    correct_person_id = "FAIL"
    correct_camera_id = "FAIL"
    correct_sleep_start = "FAIL"
    duplicate_sleep_start_protection = "FAIL"
    only_one_active_session = "FAIL"
    wake_up_accepted = "FAIL"
    session_status_completed = "FAIL"
    wake_time_stored = "FAIL"
    sleep_duration_calculated = "FAIL"
    duration_is_correct = "FAIL"
    duplicate_wake_up_protection = "FAIL"
    invalid_wake_up_handling = "FAIL"
    person_validation_ok = "FAIL"
    camera_validation_ok = "FAIL"
    timestamp_validation_ok = "FAIL"
    negative_duration_protection = "FAIL"
    mongo_persistence_ok = "FAIL"
    get_session_by_id_ok = "FAIL"
    get_person_sessions_ok = "FAIL"
    multiple_completed_sessions = "FAIL"
    new_session_after_completion = "FAIL"
    unauthorized_access_ok = "FAIL"
    caretaker_access_ok = "FAIL"
    admin_access_ok = "FAIL"
    global_exception_handling = "FAIL"

    base_url = "http://127.0.0.1:8087/api"
    service_secret = "development-secret-key-change-me"
    
    timestamp_seed = int(time.time())
    ct1_email = f"ct1_{timestamp_seed}@example.com"
    ct2_email = f"ct2_{timestamp_seed}@example.com"
    admin_email = f"admin_{timestamp_seed}@example.com"
    password = "Password@123"

    try:
        # Check Spring Boot startup
        if is_port_open(8087):
            springboot_startup = "PASS"

        # Check MongoDB connection
        if is_port_open(27017):
            mongo_ok = "PASS"

        # Check AI service connection
        if is_port_open(8000):
            ai_connection_ok = "PASS"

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

        # Validate Person exists check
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
            person1_id = res["data"]["id"]
            person_exists = "PASS"
        else:
            raise Exception("Failed to create person")

        # Validate Camera exists check
        # Starting camera cam-001 will create it on-the-fly in MongoDB
        status, res = make_request(f"{base_url}/cameras/cam-001/start", "POST", {"source": "videos/test1.mp4"}, token=ct1_token)
        if status == 200 and res.get("success") is True:
            camera_exists = "PASS"
        else:
            raise Exception("Failed to start/create camera")

        # Clean up any residual sessions for person1_id
        # Let's send a sleep-start event and verify
        sleep_time_str = "2026-08-12T19:30:15Z"
        event1_id = f"evt-sleep-{timestamp_seed}"
        event_payload = {
            "eventId": event1_id,
            "eventType": "sleep-start",
            "timestamp": sleep_time_str,
            "cameraId": "cam-001",
            "personId": person1_id,
            "trackId": "1",
            "metadata": {"confidence": 0.91}
        }
        
        status, res = make_request(
            f"{base_url}/ai/events", 
            "POST", 
            event_payload, 
            headers_override={"X-AI-Service-Key": service_secret}
        )
        if status == 200 and res.get("success") is True:
            sleep_start_accepted = "PASS"

        # Check Sleep session created, status IN_PROGRESS, correct fields
        status, res = make_request(f"{base_url}/persons/{person1_id}/sleep-sessions", "GET", token=ct1_token)
        session_id = None
        if status == 200 and len(res.get("data", [])) > 0:
            session = res["data"][0]
            session_id = session.get("id")
            sleep_session_created = "PASS"
            if session.get("status") == "IN_PROGRESS":
                initial_status_in_progress = "PASS"
            if session.get("personId") == person1_id:
                correct_person_id = "PASS"
            if session.get("cameraId") == "cam-001":
                correct_camera_id = "PASS"
            if session.get("sleepStart") == sleep_time_str:
                correct_sleep_start = "PASS"

        # Duplicate sleep-start protection
        # Send same eventId again -> should return duplicate: True
        status, res = make_request(
            f"{base_url}/ai/events", 
            "POST", 
            event_payload, 
            headers_override={"X-AI-Service-Key": service_secret}
        )
        if status == 200 and res.get("duplicate") is True:
            duplicate_sleep_start_protection = "PASS"

        # Send different eventId but still sleep-start while IN_PROGRESS
        event2_id = f"evt-sleep-diff-{timestamp_seed}"
        event_payload_diff = dict(event_payload, eventId=event2_id, timestamp="2026-08-12T19:40:00Z")
        status, res = make_request(
            f"{base_url}/ai/events", 
            "POST", 
            event_payload_diff, 
            headers_override={"X-AI-Service-Key": service_secret}
        )
        # Should return 200 successfully (idempotent/ignored active session check)
        if status == 200:
            # Query to make sure only 1 session exists
            status_q, res_q = make_request(f"{base_url}/persons/{person1_id}/sleep-sessions", "GET", token=ct1_token)
            if status_q == 200 and len(res_q.get("data", [])) == 1:
                only_one_active_session = "PASS"

        # Wake-up event accepted & processed
        wake_time_str = "2026-08-12T22:15:10Z" # 9895 seconds after sleep_time_str
        wake_event_id = f"evt-wake-{timestamp_seed}"
        wake_payload = {
            "eventId": wake_event_id,
            "eventType": "wake-up",
            "timestamp": wake_time_str,
            "cameraId": "cam-001",
            "personId": person1_id,
            "trackId": "1",
            "metadata": {}
        }
        status, res = make_request(
            f"{base_url}/ai/events", 
            "POST", 
            wake_payload, 
            headers_override={"X-AI-Service-Key": service_secret}
        )
        if status == 200 and res.get("success") is True:
            wake_up_accepted = "PASS"

        # Check session completed, duration calculation, correct duration, wake time stored, MongoDB persistence
        status, res = make_request(f"{base_url}/persons/{person1_id}/sleep-sessions", "GET", token=ct1_token)
        if status == 200 and len(res.get("data", [])) == 1:
            session = res["data"][0]
            if session.get("status") == "COMPLETED":
                session_status_completed = "PASS"
            if session.get("wakeTime") == wake_time_str:
                wake_time_stored = "PASS"
            if session.get("durationSeconds") is not None:
                sleep_duration_calculated = "PASS"
                if session.get("durationSeconds") == 9895:
                    duration_is_correct = "PASS"
            mongo_persistence_ok = "PASS"

        # Duplicate wake-up protection
        # Send same wake-up eventId again -> should return duplicate: True
        status, res = make_request(
            f"{base_url}/ai/events", 
            "POST", 
            wake_payload, 
            headers_override={"X-AI-Service-Key": service_secret}
        )
        if status == 200 and res.get("duplicate") is True:
            duplicate_wake_up_protection = "PASS"

        # Invalid wake-up handling
        # Send wake-up event for a person who has no active session -> returns 200 OK gracefully
        invalid_wake_payload = {
            "eventId": f"evt-wake-noactive-{timestamp_seed}",
            "eventType": "wake-up",
            "timestamp": "2026-08-12T23:00:00Z",
            "cameraId": "cam-001",
            "personId": person1_id,
            "trackId": "1",
            "metadata": {}
        }
        status, res = make_request(
            f"{base_url}/ai/events", 
            "POST", 
            invalid_wake_payload, 
            headers_override={"X-AI-Service-Key": service_secret}
        )
        if status == 200:
            invalid_wake_up_handling = "PASS"

        # Person validation
        # Sleep start with non-existent personId -> should return error (e.g. 404)
        non_existent_person_payload = dict(event_payload, eventId=f"evt-sleep-badp-{timestamp_seed}", personId="non-existent-person-id")
        status, res = make_request(
            f"{base_url}/ai/events", 
            "POST", 
            non_existent_person_payload, 
            headers_override={"X-AI-Service-Key": service_secret}
        )
        if status == 404:
            person_validation_ok = "PASS"

        # Camera validation
        # Sleep start with non-existent cameraId -> should return error (e.g. 404)
        non_existent_camera_payload = dict(event_payload, eventId=f"evt-sleep-badc-{timestamp_seed}", cameraId="non-existent-camera-id")
        status, res = make_request(
            f"{base_url}/ai/events", 
            "POST", 
            non_existent_camera_payload, 
            headers_override={"X-AI-Service-Key": service_secret}
        )
        if status == 404:
            camera_validation_ok = "PASS"

        # Timestamp validation & Negative duration protection
        # Start a new session for person1_id
        start_payload2 = {
            "eventId": f"evt-sleep-tval-{timestamp_seed}",
            "eventType": "sleep-start",
            "timestamp": "2026-08-12T23:00:00Z",
            "cameraId": "cam-001",
            "personId": person1_id,
            "trackId": "1",
            "metadata": {}
        }
        make_request(f"{base_url}/ai/events", "POST", start_payload2, headers_override={"X-AI-Service-Key": service_secret})
        
        # Try to send wake-up with timestamp before sleep start
        invalid_wake_tval = {
            "eventId": f"evt-wake-tval-{timestamp_seed}",
            "eventType": "wake-up",
            "timestamp": "2026-08-12T22:50:00Z", # before 23:00:00
            "cameraId": "cam-001",
            "personId": person1_id,
            "trackId": "1",
            "metadata": {}
        }
        status, res = make_request(
            f"{base_url}/ai/events", 
            "POST", 
            invalid_wake_tval, 
            headers_override={"X-AI-Service-Key": service_secret}
        )
        if status == 400 and res.get("success") is False:
            timestamp_validation_ok = "PASS"
            negative_duration_protection = "PASS"

        # Complete the active session properly to clean up
        valid_wake_tval = dict(invalid_wake_tval, timestamp="2026-08-12T23:30:00Z")
        make_request(f"{base_url}/ai/events", "POST", valid_wake_tval, headers_override={"X-AI-Service-Key": service_secret})

        # Get session by ID
        status, res = make_request(f"{base_url}/sleep-sessions/{session_id}", "GET", token=ct1_token)
        if status == 200 and res.get("success") is True and res["data"].get("id") == session_id:
            get_session_by_id_ok = "PASS"

        # Get person sessions
        status, res = make_request(f"{base_url}/persons/{person1_id}/sleep-sessions", "GET", token=ct1_token)
        if status == 200 and len(res.get("data", [])) >= 2:
            get_person_sessions_ok = "PASS"

        # Multiple completed sessions & ordering
        # We completed 2 sessions (one from evt-sleep-{seed}/evt-wake-{seed}, another from tval)
        # Check ordering: sleepStart of index 0 (23:00:00Z) should be after index 1 (19:30:15Z)
        if len(res.get("data", [])) >= 2:
            s0 = res["data"][0]
            s1 = res["data"][1]
            if s0.get("sleepStart") == "2026-08-12T23:00:00Z" and s1.get("sleepStart") == "2026-08-12T19:30:15Z":
                multiple_completed_sessions = "PASS"

        # New session after completion
        new_start_payload = {
            "eventId": f"evt-sleep-new-{timestamp_seed}",
            "eventType": "sleep-start",
            "timestamp": "2026-08-13T01:00:00Z",
            "cameraId": "cam-001",
            "personId": person1_id,
            "trackId": "1",
            "metadata": {}
        }
        status, res = make_request(f"{base_url}/ai/events", "POST", new_start_payload, headers_override={"X-AI-Service-Key": service_secret})
        if status == 200:
            status_q, res_q = make_request(f"{base_url}/persons/{person1_id}/sleep-sessions", "GET", token=ct1_token)
            if status_q == 200 and res_q["data"][0].get("status") == "IN_PROGRESS":
                new_session_after_completion = "PASS"

        # Unauthorized access check (no token)
        status, res = make_request(f"{base_url}/sleep-sessions/{session_id}", "GET")
        if status == 401:
            unauthorized_access_ok = "PASS"

        # CARETAKER access check
        # Caretaker 1 should access person 1's session (already verified).
        # Caretaker 2 should be denied access to person 1's session.
        status, res = make_request(f"{base_url}/sleep-sessions/{session_id}", "GET", token=ct2_token)
        if status == 403:
            caretaker_access_ok = "PASS"

        # ADMIN access check
        # Admin should access person 1's session.
        status, res = make_request(f"{base_url}/sleep-sessions/{session_id}", "GET", token=admin_token)
        if status == 200 and res.get("success") is True:
            admin_access_ok = "PASS"

        # Global exception handling structure check
        # Hit with invalid parameter or trigger exception, check structure
        status, res = make_request(f"{base_url}/sleep-sessions/non-existent-session-id", "GET", token=admin_token)
        if status == 404 and res.get("success") is False and "message" in res and "data" in res:
            global_exception_handling = "PASS"

    except Exception as e:
        print(f"Exception during validation: {e}")

    finally:
        print("Cleaning up validation processes...")
        # Terminate Spring Boot
        backend_process.terminate()
        try:
            backend_process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            subprocess.run(f"taskkill /F /PID {backend_process.pid}", shell=True)
        backend_log.close()

        # Terminate FastAPI if still running
        if fastapi_process:
            subprocess.run(f"taskkill /F /T /PID {fastapi_process.pid}", shell=True)
            fastapi_log.close()

    # Step 11 validation report
    step11_passed = (
        springboot_startup == "PASS" and
        mongo_ok == "PASS" and
        ai_connection_ok == "PASS" and
        person_exists == "PASS" and
        camera_exists == "PASS" and
        sleep_start_accepted == "PASS" and
        sleep_session_created == "PASS" and
        initial_status_in_progress == "PASS" and
        correct_person_id == "PASS" and
        correct_camera_id == "PASS" and
        correct_sleep_start == "PASS" and
        duplicate_sleep_start_protection == "PASS" and
        only_one_active_session == "PASS" and
        wake_up_accepted == "PASS" and
        session_status_completed == "PASS" and
        wake_time_stored == "PASS" and
        sleep_duration_calculated == "PASS" and
        duration_is_correct == "PASS" and
        duplicate_wake_up_protection == "PASS" and
        invalid_wake_up_handling == "PASS" and
        person_validation_ok == "PASS" and
        camera_validation_ok == "PASS" and
        timestamp_validation_ok == "PASS" and
        negative_duration_protection == "PASS" and
        mongo_persistence_ok == "PASS" and
        get_session_by_id_ok == "PASS" and
        get_person_sessions_ok == "PASS" and
        multiple_completed_sessions == "PASS" and
        new_session_after_completion == "PASS" and
        unauthorized_access_ok == "PASS" and
        caretaker_access_ok == "PASS" and
        admin_access_ok == "PASS" and
        global_exception_handling == "PASS"
    )

    print("\nSTEP 11 SLEEP SESSION VALIDATION")
    print("================================\n")
    print(f"Spring Boot startup: {springboot_startup}")
    print(f"MongoDB connection: {mongo_ok}")
    print(f"AI service connection: {ai_connection_ok}")
    print(f"Person exists: {person_exists}")
    print(f"Camera exists: {camera_exists}")
    print(f"Sleep-start event accepted: {sleep_start_accepted}")
    print(f"Sleep session created: {sleep_session_created}")
    print(f"Initial status IN_PROGRESS: {initial_status_in_progress}")
    print(f"Correct person ID: {correct_person_id}")
    print(f"Correct camera ID: {correct_camera_id}")
    print(f"Correct sleep start: {correct_sleep_start}")
    print(f"Duplicate sleep-start protection: {duplicate_sleep_start_protection}")
    print(f"Only one active session: {only_one_active_session}")
    print(f"Wake-up event accepted: {wake_up_accepted}")
    print(f"Session status COMPLETED: {session_status_completed}")
    print(f"Wake time stored: {wake_time_stored}")
    print(f"Sleep duration calculated: {sleep_duration_calculated}")
    print(f"Duration is correct: {duration_is_correct}")
    print(f"Duplicate wake-up protection: {duplicate_wake_up_protection}")
    print(f"Invalid wake-up handling: {invalid_wake_up_handling}")
    print(f"Person validation: {person_validation_ok}")
    print(f"Camera validation: {camera_validation_ok}")
    print(f"Timestamp validation: {timestamp_validation_ok}")
    print(f"Negative duration protection: {negative_duration_protection}")
    print(f"MongoDB persistence: {mongo_persistence_ok}")
    print(f"Get session by ID: {get_session_by_id_ok}")
    print(f"Get person sessions: {get_person_sessions_ok}")
    print(f"Multiple completed sessions: {multiple_completed_sessions}")
    print(f"New session after completion: {new_session_after_completion}")
    print(f"Unauthorized access: {unauthorized_access_ok}")
    print(f"CARETAKER access: {caretaker_access_ok}")
    print(f"ADMIN access: {admin_access_ok}")
    print(f"Global exception handling: {global_exception_handling}\n")

    print("FINAL RESULT")
    print("============\n")
    print(f"STEP 11: {'PASS' if step11_passed else 'FAIL'}\n")
    
    if not step11_passed:
        exit(1)
