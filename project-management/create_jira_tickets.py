"""
SleepGuardian AI — Jira Ticket Creator
Reads credentials from .claude/.env and bulk-creates all epics, stories, tasks, and bugs.

Usage:
    pip install requests python-dotenv
    python create_jira_tickets.py

Set PROJECT_KEY below to match your Jira project key (check the URL in your Jira board).
"""

import os
import time
import json
import requests
from pathlib import Path
from dotenv import load_dotenv

# Load from .claude/.env (two levels up from this script)
env_path = Path(__file__).resolve().parent.parent.parent / ".claude" / ".env"
load_dotenv(dotenv_path=env_path)

API_TOKEN   = os.environ["ATLASSIAN_API_TOKEN"]
EMAIL       = os.environ["ATLASSIAN_EMAIL"]
DOMAIN      = os.environ["ATLASSIAN_DOMAIN"]
BASE_URL    = f"https://{DOMAIN}.atlassian.net/rest/api/3"
PROJECT_KEY = "SG"   # <-- change if your project key is different

AUTH    = (EMAIL, API_TOKEN)
HEADERS = {"Accept": "application/json", "Content-Type": "application/json"}

REPORTER_ACCOUNT_ID = None  # filled automatically from /myself

# ── helpers ──────────────────────────────────────────────────────────────────

def get_myself():
    r = requests.get(f"{BASE_URL}/myself", auth=AUTH, headers=HEADERS)
    r.raise_for_status()
    return r.json()

def get_account_id(email):
    r = requests.get(f"{BASE_URL}/user/search", auth=AUTH, headers=HEADERS,
                     params={"query": email})
    r.raise_for_status()
    users = r.json()
    return users[0]["accountId"] if users else None

def adf(text):
    """Wrap plain text in Atlassian Document Format."""
    return {
        "type": "doc", "version": 1,
        "content": [{"type": "paragraph",
                     "content": [{"type": "text", "text": text}]}]
    }

def create_issue(summary, issue_type, description="", epic_key=None,
                 priority="Medium", labels=None, story_points=None,
                 assignee_email=None):
    fields = {
        "project":     {"key": PROJECT_KEY},
        "summary":     summary,
        "issuetype":   {"name": issue_type},
        "description": adf(description) if description else adf(summary),
        "reporter":    {"id": REPORTER_ACCOUNT_ID},
        "priority":    {"name": priority},
    }
    if labels:
        fields["labels"] = labels
    if epic_key and issue_type != "Epic":
        fields["parent"] = {"key": epic_key}   # team-managed projects use parent
    if story_points:
        fields["story_points"] = story_points    # may need customfield_10016
    if assignee_email:
        aid = get_account_id(assignee_email)
        if aid:
            fields["assignee"] = {"id": aid}

    body = {"fields": fields}
    r = requests.post(f"{BASE_URL}/issue", auth=AUTH, headers=HEADERS,
                      data=json.dumps(body))
    if r.status_code not in (200, 201):
        print(f"  ⚠️  FAILED ({r.status_code}): {summary[:60]} — {r.text[:200]}")
        return None
    key = r.json()["key"]
    print(f"  ✅  {key}  {summary[:70]}")
    time.sleep(0.3)   # stay under rate limit
    return key

# ── team email map ────────────────────────────────────────────────────────────
TEAM = {
    "aditi":      "aditi.mittal@walchandsangli.ac.in",
    "vedika":     "vedika.mathkar@walchandsangli.ac.in",
    "sanskar":    "sanskar.sontakke@walchandsangli.ac.in",
    "siddheshwar":"siddheshwar.sakhare@walchandsangli.ac.in",
}

# ── ticket definitions ────────────────────────────────────────────────────────

EPICS = [
    dict(summary="[EPIC] Authentication, Authorization & Role-Based Access Control",
         description="JWT-based authentication, OTP support, Spring Security configuration, role enforcement for ADMIN and CARETAKER.",
         labels=["backend","security","auth"], assignee="siddheshwar"),

    dict(summary="[EPIC] Computer Vision Pipeline — YOLO11n + ByteTrack",
         description="YOLOv11 object detection for person, bed, chair. ByteTrack for stable tracking. Bed occupancy overlap calculation.",
         labels=["ai-service","computer-vision","detection"], assignee="sanskar"),

    dict(summary="[EPIC] Biometric Face Recognition — InsightFace ArcFace",
         description="Face registration with 5-angle photos, 512-dim ArcFace embedding, cosine similarity matching, identity persistence across occlusion.",
         labels=["ai-service","biometrics","insightface"], assignee="aditi"),

    dict(summary="[EPIC] Sleep/Wake Detection Engine — SleepRuleEngine",
         description="State machine (AWAKE→POSSIBLY_SLEEPING→SLEEPING), spine angle via YOLOv8-Pose, bed overlap, normalized movement metric, session events.",
         labels=["ai-service","sleep-detection","rule-engine"], assignee="vedika"),

    dict(summary="[EPIC] Safety Threat Detection — Fall, Fight, Shout, Weapon",
         description="Fall detection (sg_fall.pt), fight detection (sg_fight.pt), distress shout (sg_shout.pt), weapon detection (YOLO11n custom-trained).",
         labels=["ai-service","safety","threat-detection"], assignee="sanskar"),

    dict(summary="[EPIC] Caretaker Dashboard & Frontend — React",
         description="Live dashboard, MJPEG video stream, resident registry (5-angle biometric capture), safety alerts UI, navigation.",
         labels=["frontend","react","dashboard"], assignee="vedika"),

    dict(summary="[EPIC] Reports & Analytics — Daily, Monthly, CSV",
         description="DailyReportService, MonthlyReportService, scheduler at 01:00 IST, sleep efficiency computation, CSV export, report UI.",
         labels=["backend","reports","analytics"], assignee="siddheshwar"),

    dict(summary="[EPIC] Notifications & Alert System",
         description="AlertService, EmailService SMTP, alert pipeline AI→Backend→Frontend, alert acknowledgment, cooldown logic.",
         labels=["backend","notifications","alerts"], assignee="aditi"),

    dict(summary="[EPIC] Testing & Quality Assurance — TP-SG-2026",
         description="Execute TP-SG-2026: 78 test cases across Auth, CV Pipeline, Sleep Engine, Safety Detection, Frontend, Reports.",
         labels=["testing","qa","pytest","junit"], assignee="aditi"),

    dict(summary="[EPIC] Customer Connect & Stakeholder Validation",
         description="Identify potential stakeholders (geriatric care facilities, hospitals), conduct demo sessions, collect feedback, iterate.",
         labels=["customer-connect","stakeholder","validation"], assignee="aditi"),
]

def stories_for_epic(epic_idx, epic_key):
    """Return list of story/task dicts for each epic (0-indexed)."""

    if epic_idx == 0:  # Auth & RBAC
        return [
            dict(summary="Implement JWT login flow — POST /api/auth/login returns signed token",
                 issue_type="Story", assignee="siddheshwar", priority="High",
                 labels=["backend","auth"],
                 description="(1) Login with valid credentials returns HTTP 200 + JWT. (2) Invalid credentials return HTTP 401. (3) JWT signed with HS256, contains user email and role."),
            dict(summary="JwtAuthenticationFilter validates every request; @PreAuthorize enforces role",
                 issue_type="Story", assignee="siddheshwar", priority="High",
                 labels=["backend","security"],
                 description="Request without token → 401. Expired token → 401. Wrong role → 403. Correct role → 200."),
            dict(summary="POST /api/auth/send-otp sends OTP via SMTP (2FA support)",
                 issue_type="Story", assignee="siddheshwar", priority="Medium",
                 labels=["backend","auth"],
                 description="Send OTP email; verify OTP via POST /api/auth/verify-otp. Invalid OTP → HTTP 400."),
            dict(summary="DataSeeder creates default admin@example.com on first boot",
                 issue_type="Task", assignee="siddheshwar", priority="Medium",
                 labels=["backend"],
                 description="Seed admin user with BCrypt-hashed password on application startup if no users exist."),
        ]

    elif epic_idx == 1:  # CV Pipeline
        return [
            dict(summary="Integrate yolo11n.pt — detect person, bed, chair per frame",
                 issue_type="Story", assignee="sanskar", priority="High",
                 labels=["ai-service","computer-vision"],
                 description="YOLOv11n COCO classes: person(0), bed(59), chair(56). Confidence threshold 0.50."),
            dict(summary="Integrate ByteTrack for stable track_id assignment across frames",
                 issue_type="Story", assignee="sanskar", priority="High",
                 labels=["ai-service","computer-vision"],
                 description="Stable track IDs across frames to enable per-person state tracking."),
            dict(summary="Compute person-bed overlap ratio; flag bed_occupied if ratio >= 10%",
                 issue_type="Story", assignee="sanskar", priority="High",
                 labels=["ai-service"],
                 description="IoU-based overlap between person bbox and bed bbox. Threshold configurable via BED_OVERLAP_THRESHOLD."),
            dict(summary="Evict stale tracks not updated for 5s to prevent ghost track inflation (Fix 8)",
                 issue_type="Task", assignee="sanskar", priority="High",
                 labels=["ai-service","bug-fix"],
                 description="Ghost tracks caused by persons leaving frame without ByteTrack cleanup. Prune after 5 seconds of inactivity."),
        ]

    elif epic_idx == 2:  # Face Recognition
        return [
            dict(summary="POST /api/persons/{id}/faces — 5-photo biometric enrollment",
                 issue_type="Story", assignee="aditi", priority="High",
                 labels=["ai-service","biometrics"],
                 description="Accept 5 images, compute 512-dim ArcFace embeddings via InsightFace buffalo_l, average them, store in embeddings.pkl and MongoDB."),
            dict(summary="Match face embeddings every 15 frames; persist identity across occlusion",
                 issue_type="Story", assignee="aditi", priority="High",
                 labels=["ai-service","biometrics"],
                 description="Cosine similarity >= 0.50 → resident match. Cache identity to avoid re-recognition on every frame."),
            dict(summary="Emit UNKNOWN_PERSON event only once per unrecognized track",
                 issue_type="Story", assignee="aditi", priority="Medium",
                 labels=["ai-service"],
                 description="Track already-alerted unknown tracks to avoid alert storms for the same unrecognized person."),
        ]

    elif epic_idx == 3:  # Sleep Engine
        return [
            dict(summary="Implement AWAKE→POSSIBLY_SLEEPING→SLEEPING state machine with configurable thresholds",
                 issue_type="Story", assignee="vedika", priority="High",
                 labels=["ai-service","sleep-detection"],
                 description="Requires: bed_overlap >= 10%, spine angle < 45deg, movement < 0.08 body-heights/s, sustained for SLEEP_DURATION_MINUTES."),
            dict(summary="Fallback from MediaPipe to YOLOv8s-pose for spine angle estimation (Fix 1)",
                 issue_type="Story", assignee="vedika", priority="High",
                 labels=["ai-service","bug-fix"],
                 description="MediaPipe deprecated on Python 3.11+. Use YOLOv8s-pose shoulder/hip keypoints. theta = atan2(dy, dx) * 180/pi."),
            dict(summary="Normalize movement metric by person crop height; apply causal median filter (Fix 7)",
                 issue_type="Story", assignee="vedika", priority="High",
                 labels=["ai-service","bug-fix"],
                 description="Raw pixel movement varied with camera height. Divide by crop height to get body-heights/second. Apply 5-frame median filter."),
            dict(summary="Snapshot awake time at AWAKE→POSSIBLY_SLEEPING transition; freeze during sleep (Fix 9)",
                 issue_type="Task", assignee="vedika", priority="High",
                 labels=["ai-service","bug-fix"],
                 description="Awake duration was accumulating during sleep sessions. Freeze it at transition and resume on WAKE_UP."),
            dict(summary="Emit SLEEP_START and WAKE_UP events via POST /api/ai/events",
                 issue_type="Story", assignee="vedika", priority="High",
                 labels=["ai-service","backend"],
                 description="Events trigger SleepSessionService to create/close sleep_sessions documents in MongoDB."),
        ]

    elif epic_idx == 4:  # Safety
        return [
            dict(summary="Integrate best.pt (weapon YOLO11n) — detect pistol and knife with TemporalTracker",
                 issue_type="Story", assignee="sanskar", priority="High",
                 labels=["ai-service","safety"],
                 description="6-class YOLO11n trained 50 epochs. Only pistol and knife trigger WEAPON alert. ByteTrack + TemporalTracker for confirmation."),
            dict(summary="Integrate sg_fall.pt pose classifier — run every 15 frames at conf 0.45",
                 issue_type="Story", assignee="sanskar", priority="High",
                 labels=["ai-service","safety"],
                 description="YOLO pose classifier. Conf >= 0.45 triggers FALL alert. Known 26% FP rate on sleeping persons (BUG-002)."),
            dict(summary="Integrate sg_fight.pt pose classifier — run every 15 frames at conf 0.45",
                 issue_type="Story", assignee="sanskar", priority="High",
                 labels=["ai-service","safety"],
                 description="YOLO pose classifier. Scene-dependent results. Works on clip A, fails on overlap_fight.mov (BUG-003)."),
            dict(summary="Integrate sg_shout.pt CNN — decode audio, infer P(shout) > 0.70",
                 issue_type="Story", assignee="sanskar", priority="Medium",
                 labels=["ai-service","safety"],
                 description="3-conv CNN, 97.9% val acc. Requires av library for audio decoding. Currently non-functional (BUG-001)."),
            dict(summary="Remove false shout simulation (frames % 300 == 0) from camera_worker.py (Fix 4)",
                 issue_type="Task", assignee="sanskar", priority="High",
                 labels=["ai-service","bug-fix"],
                 description="Dev-mode simulation was emitting periodic fake shout events in production. Removed."),
            dict(summary="Fix NoneType crash on boxes.id + reduce confirmation_frames for static images (Fix 6)",
                 issue_type="Task", assignee="sanskar", priority="High",
                 labels=["ai-service","bug-fix"],
                 description="boxes.id is None for static images. Add fallback track IDs. Set confirmation_frames=1 for single-frame inputs."),
        ]

    elif epic_idx == 5:  # Frontend
        return [
            dict(summary="Build Dashboard — resident count tiles, weekly sleep chart (Recharts), events feed",
                 issue_type="Story", assignee="vedika", priority="High",
                 labels=["frontend","react"],
                 description="Main dashboard page with summary tiles, 7-day bar chart, and real-time events feed polling every 3.5s."),
            dict(summary="Live Camera page — MJPEG stream, status panel, alert pills, sleep badge",
                 issue_type="Story", assignee="vedika", priority="High",
                 labels=["frontend","react"],
                 description="Start/stop controls, MJPEG stream from AI service, per-resident status panel, alert notification pills."),
            dict(summary="Resident Registry — add/edit residents, 5-angle face capture UI",
                 issue_type="Story", assignee="vedika", priority="High",
                 labels=["frontend","react"],
                 description="CRUD UI for residents. 5-photo biometric enrollment with camera capture or file upload. Shows REGISTERED badge."),
            dict(summary="Safety Alerts page — list alerts, RESOLVE button → ACKNOWLEDGED",
                 issue_type="Story", assignee="vedika", priority="High",
                 labels=["frontend","react"],
                 description="Paginated alert list with type, timestamp, confidence. Resolve button calls PATCH /api/alerts/{id}."),
        ]

    elif epic_idx == 6:  # Reports
        return [
            dict(summary="DailyReportService — sleep efficiency computation, scheduler at 01:00 IST",
                 issue_type="Story", assignee="siddheshwar", priority="High",
                 labels=["backend","reports"],
                 description="Auto-generate daily sleep report per resident at 01:00 IST. Reports page with date picker."),
            dict(summary="MonthlyReportService — 30-day average rollup",
                 issue_type="Story", assignee="siddheshwar", priority="Medium",
                 labels=["backend","reports"],
                 description="Aggregate daily reports into monthly summary. Monthly view in UI."),
            dict(summary="CSV export for daily and monthly sleep reports",
                 issue_type="Story", assignee="siddheshwar", priority="Medium",
                 labels=["backend","frontend"],
                 description="Download report as CSV file. Backend generates CSV; frontend triggers download."),
        ]

    elif epic_idx == 7:  # Notifications
        return [
            dict(summary="Full alert pipeline — AI event → AlertService → MongoDB → React polling → UI",
                 issue_type="Story", assignee="aditi", priority="High",
                 labels=["backend","frontend"],
                 description="End-to-end: AI publishes event → POST /api/ai/events → AlertService → MongoDB → Frontend polls GET /api/alerts every 2s."),
            dict(summary="EmailService — SMTP email on FALL, FIGHT, SHOUT, WEAPON, UNKNOWN_PERSON events",
                 issue_type="Story", assignee="aditi", priority="Medium",
                 labels=["backend","notifications"],
                 description="Spring Mail with manual bean (fix for auto-config failure). Send HTML alert email to caretaker."),
            dict(summary="Alert cooldown — 10s per camera+type to prevent alert storms",
                 issue_type="Story", assignee="aditi", priority="High",
                 labels=["backend"],
                 description="SafetyEventService checks last alert timestamp per (cameraId, alertType). Suppress if within 10s."),
        ]

    elif epic_idx == 8:  # Testing
        return [
            dict(summary="Run AI service pytest suite (16 tests) — validate all endpoints and sleep detector",
                 issue_type="Task", assignee="aditi", priority="High",
                 labels=["testing","ai-service"],
                 description="cd ai-service && pytest tests/ -v. All 16 tests should pass. Document results in Confluence Test Tracker."),
            dict(summary="Run backend JUnit integration tests (71 @Test methods) with embedded MongoDB",
                 issue_type="Task", assignee="siddheshwar", priority="High",
                 labels=["testing","backend"],
                 description="./mvnw test. Uses de.flapdoodle embedded MongoDB. 71 test methods across 6 test classes."),
            dict(summary="Manual CV pipeline validation — Fall, Fight, Weapon, Shout (TS-05 to TS-08)",
                 issue_type="Task", assignee="sanskar", priority="High",
                 labels=["testing","ai-service"],
                 description="Execute test sets TS-05 through TS-08 using demo videos. Document PASS/FAIL per TC ID."),
            dict(summary="Manual frontend test execution — TS-09 (10 test cases)",
                 issue_type="Task", assignee="vedika", priority="Medium",
                 labels=["testing","frontend"],
                 description="Execute all 10 frontend test cases (TC-FE-01 to TC-FE-10). Document results in Confluence."),
            dict(summary="Maintain Confluence Test Execution Tracker with live pass/fail counts",
                 issue_type="Task", assignee="aditi", priority="Medium",
                 labels=["testing","documentation"],
                 description="Update TEST_SETS.md and Confluence after each test execution cycle."),
        ]

    elif epic_idx == 9:  # Customer Connect
        return [
            dict(summary="Identify and contact 3 potential stakeholders (care facilities, hospital, college health center)",
                 issue_type="Task", assignee="aditi", priority="High",
                 labels=["customer-connect"],
                 description="Target: geriatric care home in Sangli/Kolhapur, Miraj hospital ward, WCE health center."),
            dict(summary="Prepare 15-minute demo script and printed feedback forms",
                 issue_type="Task", assignee="aditi", priority="High",
                 labels=["customer-connect"],
                 description="Demo flow: resident registration → live sleep detection → safety alert → reports → Q&A. Print feedback questionnaires."),
            dict(summary="Conduct Customer Validation Session — Visit 1 (care facility)",
                 issue_type="Story", assignee="aditi", priority="High",
                 labels=["customer-connect"],
                 description="In-person demo. Collect structured feedback form. Document outcomes in CUSTOMER_CONNECT.md."),
            dict(summary="Incorporate top 3 stakeholder feedback items into product",
                 issue_type="Task", assignee="aditi", priority="Medium",
                 labels=["customer-connect"],
                 description="Prioritize feedback. Create fix tasks or document as future scope. Update Jira accordingly."),
            dict(summary="Obtain stakeholder sign-off letter or email testimonial",
                 issue_type="Task", assignee="aditi", priority="Medium",
                 labels=["customer-connect"],
                 description="Get written confirmation from validation stakeholder. Attach to Confluence Customer Connect page."),
        ]

    return []


BUGS = [
    dict(summary="[BUG] sg_shout.pt never fires — av library not installed, no audio pipeline",
         priority="High", assignee="sanskar", labels=["ai-service","bug","safety"],
         description="av is in requirements.txt but not installed. audio_data = None. _check_shout() returns immediately. Fix: pip install av, add RTSP audio thread."),
    dict(summary="[BUG] sg_fall.pt fires FALL alert on sleeping resident (26% false positive rate)",
         priority="High", assignee="sanskar", labels=["ai-service","bug","safety"],
         description="Posture classifier reads horizontal body as 'fall'. Gate needed: skip fall check if track state is SLEEPING and bed_overlap >= 0.10."),
    dict(summary="[BUG] sg_fight.pt produces 0 detections on overlap_fight.mov (domain shift)",
         priority="High", assignee="sanskar", labels=["ai-service","bug","safety"],
         description="Max class-0 score = 0.000 even at conf=0.01. Root cause: training data domain differs from clip scene/angle."),
    dict(summary="[BUG] Single knife/pistol static image triggers no weapon alert (Fix 6 — needs reverification)",
         priority="High", assignee="sanskar", labels=["ai-service","bug","safety"],
         description="boxes.id is None for static images → NoneType crash. Fix applied: fallback track IDs, confirmation_frames=1. Needs end-to-end reverification."),
    dict(summary="[BUG] Multi-resident: live status API collapses 2 tracked residents into 1 UI panel",
         priority="Medium", assignee="vedika", labels=["frontend","backend","bug"],
         description="Status endpoint returns single object. Fix: return persons array; render one card per person in LiveCamera.jsx."),
    dict(summary="[BUG] Daily report shows 24h awake / 0 min sleep when no session data exists",
         priority="Medium", assignee="siddheshwar", labels=["backend","bug","reports"],
         description="awakeMinutes = 1440 - sleepMinutes with no empty-session guard. Fix: add noData flag; show empty state message."),
]


# ── main ──────────────────────────────────────────────────────────────────────

def main():
    import sys
    global REPORTER_ACCOUNT_ID

    # Pass existing epic keys on the command line to skip epic creation:
    #   python create_jira_tickets.py SG-9 SG-10 SG-11 SG-12 SG-13 SG-14 SG-15 SG-16 SG-17 SG-18
    existing_epic_keys = sys.argv[1:] if len(sys.argv) > 1 else []

    print("Connecting to Jira...")
    me = get_myself()
    REPORTER_ACCOUNT_ID = me["accountId"]
    print(f"Logged in as: {me['displayName']} ({me['emailAddress']})\n")

    # Verify project exists
    r = requests.get(f"{BASE_URL}/project/{PROJECT_KEY}", auth=AUTH, headers=HEADERS)
    if r.status_code != 200:
        print(f"❌ Project '{PROJECT_KEY}' not found. Check PROJECT_KEY at top of script.")
        print(f"   Response: {r.text[:300]}")
        return
    print(f"Project: {r.json()['name']} ({PROJECT_KEY})\n")

    # ── Create Epics (or reuse existing ones) ───────────────────────────────
    if existing_epic_keys:
        if len(existing_epic_keys) != len(EPICS):
            print(f"❌ Expected {len(EPICS)} epic keys, got {len(existing_epic_keys)}. Provide all 10.")
            return
        epic_keys = existing_epic_keys
        print(f"Reusing {len(epic_keys)} existing epics: {epic_keys}\n")
    else:
        print("=" * 60)
        print("Creating Epics...")
        print("=" * 60)
        epic_keys = []
        for e in EPICS:
            key = create_issue(
                summary=e["summary"],
                issue_type="Epic",
                description=e.get("description", ""),
                priority="High",
                labels=e.get("labels", []),
                assignee_email=TEAM.get(e.get("assignee", "aditi")),
            )
            epic_keys.append(key)
        print(f"\nCreated {len([k for k in epic_keys if k])} epics.\n")

    # ── Create Stories / Tasks per Epic ────────────────────────────────────
    print("=" * 60)
    print("Creating Stories & Tasks...")
    print("=" * 60)
    story_count = 0
    for idx, epic_key in enumerate(epic_keys):
        if not epic_key:
            continue
        stories = stories_for_epic(idx, epic_key)
        print(f"\n  Epic {idx+1}: {epic_key}")
        for s in stories:
            key = create_issue(
                summary=s["summary"],
                issue_type=s.get("issue_type", "Story"),
                description=s.get("description", ""),
                epic_key=epic_key,
                priority=s.get("priority", "Medium"),
                labels=s.get("labels", []),
                assignee_email=TEAM.get(s.get("assignee", "aditi")),
            )
            if key:
                story_count += 1

    print(f"\nCreated {story_count} stories/tasks.\n")

    # ── Create Bugs ─────────────────────────────────────────────────────────
    print("=" * 60)
    print("Creating Bugs...")
    print("=" * 60)
    bug_count = 0
    for b in BUGS:
        key = create_issue(
            summary=b["summary"],
            issue_type="Bug",
            description=b.get("description", ""),
            priority=b.get("priority", "Medium"),
            labels=b.get("labels", []),
            assignee_email=TEAM.get(b.get("assignee", "aditi")),
        )
        if key:
            bug_count += 1

    print(f"\nCreated {bug_count} bugs.\n")

    print("=" * 60)
    total = len([k for k in epic_keys if k]) + story_count + bug_count
    print(f"Done! Total tickets created: {total}")
    print(f"View board: https://{DOMAIN}.atlassian.net/jira/software/projects/{PROJECT_KEY}/boards")
    print("=" * 60)


if __name__ == "__main__":
    main()
