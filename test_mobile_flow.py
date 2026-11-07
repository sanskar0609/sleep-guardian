"""
SleepGuardian Alert - Mobile Integration Test Script
Tests the mobile endpoints on Spring Boot backend (port 8087):
1. Probes /api/mobile/health
2. Registers a dummy mobile device token
3. Fetches active mobile alerts
4. Triggers a test push notification dispatch
"""

import requests
import json
import sys

BASE_URL = "http://localhost:8087"

def test_health():
    print("\n--- 1. Testing Health Endpoint ---")
    url = f"{BASE_URL}/api/mobile/health"
    try:
        r = requests.get(url, timeout=5)
        print(f"Status: {r.status_code}")
        print(f"Response: {r.text}")
        assert r.status_code == 200
        print("✅ Health check passed!")
    except Exception as e:
        print(f"❌ Health check failed: {e}")

def test_register_device():
    print("\n--- 2. Testing Device Registration ---")
    url = f"{BASE_URL}/api/mobile/devices/register"
    payload = {
        "fcmToken": "dummy_test_fcm_token_12345",
        "deviceName": "Test Pixel 8 (Local CLI)",
        "platform": "android",
        "environment": "LOCAL"
    }
    try:
        r = requests.post(url, json=payload, timeout=5)
        print(f"Status: {r.status_code}")
        print(f"Response: {r.text}")
        assert r.status_code == 200
        print("✅ Device registration passed!")
    except Exception as e:
        print(f"❌ Device registration failed: {e}")

def test_get_alerts():
    print("\n--- 3. Testing Get Mobile Alerts ---")
    url = f"{BASE_URL}/api/mobile/alerts"
    try:
        r = requests.get(url, timeout=5)
        print(f"Status: {r.status_code}")
        data = r.json()
        print(f"Fetched {len(data.get('data', []))} alerts.")
        print("✅ Get alerts passed!")
    except Exception as e:
        print(f"❌ Get alerts failed: {e}")

def test_send_push():
    print("\n--- 4. Testing Send Test Push Notification ---")
    url = f"{BASE_URL}/api/mobile/test-push?type=CRITICAL_WEAPON&severity=CRITICAL"
    try:
        r = requests.post(url, timeout=10)
        print(f"Status: {r.status_code}")
        print(f"Response: {r.text}")
        print("✅ Push trigger test executed!")
    except Exception as e:
        print(f"❌ Push trigger test failed: {e}")

if __name__ == "__main__":
    print("Testing SleepGuardian Alert Mobile Backend APIs...")
    test_health()
    test_register_device()
    test_get_alerts()
    test_send_push()

