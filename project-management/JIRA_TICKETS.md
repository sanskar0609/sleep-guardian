# SleepGuardian AI — Jira Tickets

> **November 2026 review:** New live records are SG-84 (multilingual UI, Done), SG-85 (cloud branch preparation, In Review), SG-86 (FCM device validation, In Progress), and SG-87 (Android review, In Review). Customer visit SG-64 and testimonial SG-66 are Done with attached Confluence evidence; contact/feedback action targets remain open. SG-16 is reopened for the added mobile notification scope. The historical catalog below is not an execution log; use [Implementation Audit](IMPLEMENTATION_AUDIT_2026_11_19.md) and [PROJECT_STATUS.md](PROJECT_STATUS.md).

> **How to use this file:**
> 1. Go to your Jira project at https://megaproject-sleepguardian.atlassian.net
> 2. Create each Epic first, then Stories under it, then Sub-tasks or Bugs
> 3. Set **Reporter = Aditi Mittal** on every ticket
> 4. Set Assignee as noted per ticket
> 5. Use your project key (e.g. SG-) for ticket IDs

> **Live Jira note (2026-10-26):** The `SG-101`/`SG-201`-style IDs throughout this original catalog are legacy planning aliases, not live issue keys. Do not create them again. The canonical Jira project is [SG](https://megaproject-sleepguardian.atlassian.net/browse/SG); live epics are SG-9–SG-18, core work and bugs are SG-19–SG-66, the QA plan is [SG-73](https://megaproject-sleepguardian.atlassian.net/browse/SG-73), and test sets are SG-74–SG-82. Use [PROJECT_STATUS.md](PROJECT_STATUS.md) for the current issue/status crosswalk.

---

## PROJECT SETTINGS (before creating tickets)

- **Project name:** SleepGuardian AI
- **Project key:** SG
- **Board type:** Scrum (with Kanban view)
- **Issue types:** Epic, Story, Task, Bug. The Jira project has no Test issue type; test sets are tracked as Tasks under SG-17.
- **Sprints:** Sprint 1–4 (3 weeks each)

---

# EPICS

## EPIC-1: Authentication & RBAC
| Field | Value |
|---|---|
| Summary | [EPIC] Authentication, Authorization & Role-Based Access Control |
| Description | JWT-based authentication, OTP support, Spring Security configuration, role enforcement for ADMIN and CARETAKER. |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | High |
| Labels | backend, security, auth |
| Sprint | Sprint 1 |

## EPIC-2: Computer Vision Pipeline
| Field | Value |
|---|---|
| Summary | [EPIC] Person & Object Detection — YOLO11n + ByteTrack |
| Description | YOLOv11 object detection for person, bed, chair. ByteTrack for stable tracking. Bed occupancy overlap calculation. |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Labels | ai-service, computer-vision, detection |
| Sprint | Sprint 1–2 |

## EPIC-3: Biometric Face Recognition
| Field | Value |
|---|---|
| Summary | [EPIC] Resident Identity Binding via InsightFace |
| Description | Face registration with 5-angle photos, 512-dim ArcFace embedding, cosine similarity matching, identity persistence across occlusion. |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | High |
| Labels | ai-service, biometrics, insightface |
| Sprint | Sprint 2 |

## EPIC-4: Sleep/Wake Detection Engine
| Field | Value |
|---|---|
| Summary | [EPIC] SleepRuleEngine — Sleep Onset & Wake-Up Detection |
| Description | State machine (AWAKE→POSSIBLY_SLEEPING→SLEEPING), spine angle via YOLOv8-Pose, bed overlap, normalized movement metric, session events. |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | Critical |
| Labels | ai-service, sleep-detection, rule-engine |
| Sprint | Sprint 2–3 |

## EPIC-5: Safety Threat Detection
| Field | Value |
|---|---|
| Summary | [EPIC] Multi-Hazard Safety — Fall, Fight, Shout, Weapon |
| Description | Fall detection (sg_fall.pt), fight detection (sg_fight.pt), distress shout (sg_shout.pt), weapon detection (YOLO11n custom-trained). |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Labels | ai-service, safety, threat-detection |
| Sprint | Sprint 2–3 |

## EPIC-6: Caretaker Dashboard & Frontend
| Field | Value |
|---|---|
| Summary | [EPIC] React Frontend — Dashboard, Live Camera, Residents |
| Description | Live dashboard, MJPEG video stream, resident registry (5-angle biometric capture), safety alerts UI, navigation. |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | High |
| Labels | frontend, react, dashboard |
| Sprint | Sprint 2–3 |

## EPIC-7: Reports & Analytics
| Field | Value |
|---|---|
| Summary | [EPIC] Daily & Monthly Sleep Reports, CSV Export |
| Description | DailyReportService, MonthlyReportService, scheduler at 01:00 IST, sleep efficiency computation, CSV export, report UI. |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Labels | backend, reports, analytics |
| Sprint | Sprint 3 |

## EPIC-8: Notifications & Alert System
| Field | Value |
|---|---|
| Summary | [EPIC] Push Notifications, Email Alerts & Alert Management |
| Description | AlertService, EmailService SMTP, alert pipeline AI→Backend→Frontend, alert acknowledgment, cooldown logic. |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | High |
| Labels | backend, notifications, alerts |
| Sprint | Sprint 3 |

## EPIC-9: Testing & Quality Assurance
| Field | Value |
|---|---|
| Summary | [EPIC] Test Plan Execution — Unit, Integration, Manual |
| Description | Execute TP-SG-2026: 78 documented functional test cases across Auth, CV Pipeline, Sleep Engine, Safety Detection, Frontend, and Reports. Backend Java test-method counts are tracked separately. |
| Assignee | All team members |
| Reporter | Aditi Mittal |
| Priority | High |
| Labels | testing, qa, pytest, junit |
| Sprint | Sprint 4 |

## EPIC-10: Customer Connect & Stakeholder Validation
| Field | Value |
|---|---|
| Summary | [EPIC] Stakeholder Validation & Customer Connect |
| Description | Identify potential stakeholders (geriatric care facilities, hospitals), conduct demo sessions, collect feedback, iterate. |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Labels | customer-connect, stakeholder, validation |
| Sprint | Sprint 4 |

---

# STORIES

## Under EPIC-1: Authentication & RBAC

### SG-101: Implement JWT Authentication
| Field | Value |
|---|---|
| Summary | Implement JWT login flow — POST /api/auth/login returns signed token |
| Type | Story |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Acceptance Criteria | (1) Login with valid credentials returns HTTP 200 + JWT. (2) Invalid credentials return HTTP 401. (3) JWT signed with HS256, contains user email and role. |
| Sprint | Sprint 1 |
| Status | Done |
| Linked Test | TC-AUTH-01, TC-AUTH-02, TC-AUTH-03 |

### SG-102: Implement JWT Filter & RBAC Enforcement
| Field | Value |
|---|---|
| Summary | JwtAuthenticationFilter validates every request; @PreAuthorize enforces role |
| Type | Story |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Acceptance Criteria | (1) Request without token → HTTP 401. (2) Request with expired token → HTTP 401. (3) Wrong role → HTTP 403. (4) Correct role → HTTP 200. |
| Sprint | Sprint 1 |
| Status | Done |
| Linked Test | TC-AUTH-04, TC-AUTH-05, TC-AUTH-07 |

### SG-103: OTP Email Verification
| Field | Value |
|---|---|
| Summary | POST /api/auth/send-otp sends OTP via SMTP (2FA support) |
| Type | Story |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 3 |
| Sprint | Sprint 1 |
| Status | Done |
| Linked Test | TC-AUTH-08 |

### SG-104: Seed Admin User on Startup
| Field | Value |
|---|---|
| Summary | DataSeeder creates a development admin account on first boot; credentials must be configured and stored locally |
| Type | Task |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 2 |
| Sprint | Sprint 1 |
| Status | Done |

---

## Under EPIC-2: Computer Vision Pipeline

### SG-201: YOLOv11n Integration for Person & Bed Detection
| Field | Value |
|---|---|
| Summary | Integrate yolo11n.pt in detector.py — detect person, bed, chair per frame |
| Type | Story |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | Critical |
| Story Points | 8 |
| Sprint | Sprint 1–2 |
| Status | Done |
| Linked Test | TC-PD-01, TC-PD-02 |

### SG-202: ByteTrack Integration for Stable Tracking
| Field | Value |
|---|---|
| Summary | Integrate ByteTrack for stable track_id assignment across frames |
| Type | Story |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Sprint | Sprint 2 |
| Status | Done |
| Linked Test | TC-PD-03 |

### SG-203: Bed Occupancy Overlap Calculation
| Field | Value |
|---|---|
| Summary | Compute person-bed overlap ratio; flag bed_occupied if ratio ≥ 10% |
| Type | Story |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 3 |
| Sprint | Sprint 2 |
| Status | Done |
| Linked Test | TC-PD-04, TC-PD-05 |

### SG-204: Stale Track Pruning (Fix 8)
| Field | Value |
|---|---|
| Summary | Evict tracks not updated for 5s to prevent ghost track inflation |
| Type | Task |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 3 |
| Sprint | Sprint 3 |
| Status | Done |
| Linked Test | TC-PD-10 |

---

## Under EPIC-3: Face Recognition

### SG-301: Face Registration — 5-Photo Biometric Enrollment
| Field | Value |
|---|---|
| Summary | POST /api/persons/{id}/faces accepts 5 images, averages embeddings, stores in embeddings.pkl |
| Type | Story |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 8 |
| Sprint | Sprint 2 |
| Status | Done |
| Linked Test | TC-FR-03 |

### SG-302: Real-Time Face Matching During Video Processing
| Field | Value |
|---|---|
| Summary | Match face embeddings every 15 frames, persist identity across occlusion |
| Type | Story |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Sprint | Sprint 2 |
| Status | Done |
| Linked Test | TC-FR-01, TC-FR-04, TC-FR-05 |

### SG-303: Unknown Person Alert (One-per-Track)
| Field | Value |
|---|---|
| Summary | Emit UNKNOWN_PERSON event only once per unrecognized track |
| Type | Story |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 2 |
| Sprint | Sprint 3 |
| Status | Done |
| Linked Test | TC-FR-06 |

---

## Under EPIC-4: Sleep/Wake Detection

### SG-401: SleepRuleEngine State Machine
| Field | Value |
|---|---|
| Summary | Implement AWAKE→POSSIBLY_SLEEPING→SLEEPING transitions with configurable thresholds |
| Type | Story |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | Critical |
| Story Points | 13 |
| Sprint | Sprint 2 |
| Status | Done |
| Linked Test | TC-SW-01, TC-SW-02, TC-SW-03, TC-SW-04 |

### SG-402: Spine Angle via YOLOv8-Pose Fallback (Fix 1)
| Field | Value |
|---|---|
| Summary | Fallback from MediaPipe to YOLOv8s-pose for spine angle on Python 3.14 |
| Type | Story |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Sprint | Sprint 3 |
| Status | Done |
| Linked Test | TC-SW-11, TC-SW-12 |

### SG-403: Movement Metric Normalization (Fix 7)
| Field | Value |
|---|---|
| Summary | Normalize hip-midpoint movement by crop height; apply causal median filter |
| Type | Story |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | Critical |
| Story Points | 5 |
| Sprint | Sprint 3 |
| Status | Done |
| Linked Test | TC-SW-08 |

### SG-404: Awake Duration Freeze Fix (Fix 9)
| Field | Value |
|---|---|
| Summary | Snapshot awake time at AWAKE→POSSIBLY_SLEEPING; freeze during sleep |
| Type | Task |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 3 |
| Sprint | Sprint 3 |
| Status | Done |
| Linked Test | TC-SW-06 |

### SG-405: Sleep/Wake Events Posted to Backend
| Field | Value |
|---|---|
| Summary | Emit SLEEP_START and WAKE_UP events via POST /api/ai/events |
| Type | Story |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 3 |
| Sprint | Sprint 2 |
| Status | Done |
| Linked Test | TC-SW-13, TC-SW-14 |

---

## Under EPIC-5: Safety Threat Detection

### SG-501: Weapon Detection Integration (YOLO11n Custom)
| Field | Value |
|---|---|
| Summary | Integrate best.pt (50-epoch trained) for pistol/knife detection with TemporalTracker |
| Type | Story |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 8 |
| Sprint | Sprint 2 |
| Status | Done |
| Linked Test | TC-WPN-01, TC-WPN-02, TC-WPN-04 |

### SG-502: Fall Detection Integration (sg_fall.pt)
| Field | Value |
|---|---|
| Summary | Integrate sg_fall.pt pose classifier; run every 15 frames at conf 0.45 |
| Type | Story |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Sprint | Sprint 2 |
| Status | Done |
| Linked Test | TC-FALL-01, TC-FALL-03, TC-FALL-04 |

### SG-503: Fight Detection Integration (sg_fight.pt)
| Field | Value |
|---|---|
| Summary | Integrate sg_fight.pt pose classifier; run every 15 frames at conf 0.45 |
| Type | Story |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Sprint | Sprint 2 |
| Status | Done |
| Linked Test | TC-FGT-01, TC-FGT-04 |

### SG-504: Shout Detection Integration (sg_shout.pt)
| Field | Value |
|---|---|
| Summary | Integrate CNN shout classifier; decode audio from video, fire if P(shout) > 0.70 |
| Type | Story |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 8 |
| Sprint | Sprint 3 |
| Status | In Progress |
| Linked Test | TC-SHT-01, TC-SHT-02, TC-SHT-03 |

### SG-505: Remove False Shout Simulation (Fix 4)
| Field | Value |
|---|---|
| Summary | Remove simulated shout fallback (frames % 300 == 0 → emit_shout) from camera_worker.py |
| Type | Bug |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | Critical |
| Story Points | 1 |
| Sprint | Sprint 3 |
| Status | Done |
| Linked Test | TC-SHT-03 |

### SG-506: Weapon Static Image Fix (Fix 6)
| Field | Value |
|---|---|
| Summary | Fix NoneType crash on boxes.id + reduce confirmation_frames to 1 for static images |
| Type | Bug |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 2 |
| Sprint | Sprint 3 |
| Status | Done — needs re-verification |
| Linked Test | TC-WPN-03 |

---

## Under EPIC-6: Frontend Dashboard

### SG-601: Dashboard Page — Counts, Weekly Chart, Events Feed
| Field | Value |
|---|---|
| Summary | Build main dashboard with resident count tiles, Recharts weekly sleep chart, events feed |
| Type | Story |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 8 |
| Sprint | Sprint 2–3 |
| Status | Done |
| Linked Test | TC-FE-01, TC-FE-02 |

### SG-602: Live Camera View with MJPEG Stream + Overlays
| Field | Value |
|---|---|
| Summary | Live Camera page: start/stop, MJPEG stream, status panel, alert pills, sleep badge |
| Type | Story |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | Critical |
| Story Points | 13 |
| Sprint | Sprint 3 |
| Status | Done |
| Linked Test | TC-FE-03, TC-FE-04 |

### SG-603: Resident Registry — 5-Angle Face Capture UI
| Field | Value |
|---|---|
| Summary | Residents page: add/edit residents, upload 5 face photos, show biometric badge |
| Type | Story |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 8 |
| Sprint | Sprint 3 |
| Status | Done |
| Linked Test | TC-FE-05 |

### SG-604: Safety Alerts Page with Acknowledge Action
| Field | Value |
|---|---|
| Summary | Safety Alerts page: list alerts, RESOLVE button updates status to ACKNOWLEDGED |
| Type | Story |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Sprint | Sprint 3 |
| Status | Done |
| Linked Test | TC-FE-08, TC-FE-09 |

---

## Under EPIC-7: Reports & Analytics

### SG-701: Daily Report Generation & UI
| Field | Value |
|---|---|
| Summary | DailyReportService computes sleep efficiency; scheduler at 01:00 IST; reports UI with date picker |
| Type | Story |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 8 |
| Sprint | Sprint 3 |
| Status | Done — partial (known inaccuracies) |
| Linked Test | TC-FE-06 |

### SG-702: Monthly Report Rollup
| Field | Value |
|---|---|
| Summary | MonthlyReportService computes 30-day averages; monthly view in UI |
| Type | Story |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 5 |
| Sprint | Sprint 3 |
| Status | Done |

### SG-703: CSV Export for Sleep Reports
| Field | Value |
|---|---|
| Summary | Export daily/monthly reports as downloadable CSV file |
| Type | Story |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 3 |
| Sprint | Sprint 3 |
| Status | Done |
| Linked Test | TC-FE-07 |

---

## Under EPIC-8: Notifications & Alerts

### SG-801: Alert Pipeline — AI → Backend → MongoDB → UI
| Field | Value |
|---|---|
| Summary | Full alert pipeline: AI event → AlertService → MongoDB → React polling → UI pill |
| Type | Story |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 8 |
| Sprint | Sprint 3 |
| Status | Done |

### SG-802: Email Alerts via SMTP for Critical Events
| Field | Value |
|---|---|
| Summary | EmailService sends SMTP email on FALL, FIGHT, SHOUT, WEAPON events |
| Type | Story |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 3 |
| Sprint | Sprint 3 |
| Status | Done |

### SG-803: Alert Cooldown (10s per camera+type)
| Field | Value |
|---|---|
| Summary | Prevent alert storms — SafetyEventService enforces 10s cooldown per camera+type |
| Type | Story |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 3 |
| Sprint | Sprint 3 |
| Status | Done |

---

## Under EPIC-9: Testing & QA

### SG-901: Execute Python AI Test Suite (pytest)
| Field | Value |
|---|---|
| Summary | Run ai-service/tests (16 tests) — validate all API endpoints and sleep detector |
| Type | Task |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 3 |
| Sprint | Sprint 4 |
| Status | Done (16/16 pass) |

### SG-902: Execute Backend Integration Tests (JUnit)
| Field | Value |
|---|---|
| Summary | Run backend/src/test (71 @Test methods) with embedded MongoDB |
| Type | Task |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Sprint | Sprint 4 |
| Status | To Do |

### SG-903: Manual CV Pipeline Validation (Fall/Fight/Weapon/Shout)
| Field | Value |
|---|---|
| Summary | Manual validation of all TP-05 test cases using demo videos |
| Type | Task |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Sprint | Sprint 4 |
| Status | In Progress |

### SG-904: Frontend Manual Test Execution (TP-07)
| Field | Value |
|---|---|
| Summary | Execute all 10 frontend test cases manually; document results |
| Type | Task |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 3 |
| Sprint | Sprint 4 |
| Status | In Progress |

### SG-905: Create Confluence Test Execution Tracker Page
| Field | Value |
|---|---|
| Summary | Maintain live test execution tracker on Confluence with pass/fail counts |
| Type | Task |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 2 |
| Sprint | Sprint 4 |
| Status | To Do |

---

## Under EPIC-10: Customer Connect

### SG-1001: Identify Stakeholders (Geriatric Care / Hospital)
| Field | Value |
|---|---|
| Summary | Map 3–5 potential stakeholders: care facilities, hospital wards, college health center |
| Type | Task |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 2 |
| Sprint | Sprint 4 |
| Status | In Progress |

### SG-1002: Prepare Demo Script & Presentation
| Field | Value |
|---|---|
| Summary | Create 15-min demo script covering all 4 demos (face reg, live cam, dashboard, reports) |
| Type | Task |
| Assignee | All members |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 3 |
| Sprint | Sprint 4 |
| Status | In Progress |

### SG-1003: Conduct Customer Validation Session — Round 1
| Field | Value |
|---|---|
| Summary | Demo the working system to stakeholder; collect structured feedback |
| Type | Story |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | High |
| Story Points | 5 |
| Sprint | Sprint 4 |
| Status | To Do |

### SG-1004: Incorporate Stakeholder Feedback
| Field | Value |
|---|---|
| Summary | Prioritize top 3 feedback items; create fix tasks or document as future scope |
| Type | Task |
| Assignee | All members |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 5 |
| Sprint | Sprint 4 |
| Status | To Do |

### SG-1005: Stakeholder Sign-Off & Testimonial
| Field | Value |
|---|---|
| Summary | Obtain written sign-off or feedback letter from validation stakeholder |
| Type | Task |
| Assignee | Aditi Mittal |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Story Points | 2 |
| Sprint | Sprint 4 |
| Status | To Do |

---

# BUGS

## BUG-1: Fall False Positives on Sleeping Resident (26%)
| Field | Value |
|---|---|
| Summary | [BUG] sg_fall.pt fires FALL alert while resident is sleeping in bed (26% FP) |
| Type | Bug |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Severity | Major |
| Affected Module | ai-service/app/services/camera_worker.py |
| Steps to Reproduce | (1) Start AI service (2) Load 4.mp4 (person sleeping in bed) (3) Observe alerts |
| Expected | No FALL alert while resident is in SLEEPING state with bed overlap ≥ 10% |
| Actual | ~26% of sampled frames (20/77) trigger FALL alert (conf 0.69–0.78) |
| Root Cause | sg_fall.pt is a posture classifier; horizontal body = fall (no bed/sleep gate) |
| Fix Proposed | Gate fall check: skip if track is SLEEPING/POSSIBLY_SLEEPING AND bed_overlap ≥ 0.10 |
| Status | Open |
| Linked Test | TC-FALL-02 |
| Sprint | Sprint 4 |

## BUG-2: Fight Not Detected in overlap_fight.mov
| Field | Value |
|---|---|
| Summary | [BUG] sg_fight.pt produces 0 fight detections on overlap_fight.mov |
| Type | Bug |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Severity | Major |
| Affected Module | ai-service/app/services/camera_worker.py |
| Steps to Reproduce | (1) Run fight detection on overlap_fight.mov with conf=0.45 (2) Check output |
| Expected | At least 1 fight detection |
| Actual | 0 detections (max class-0 score was 0.000 even at conf=0.01) |
| Root Cause | Domain shift — training data differs from clip's camera angle/scene; possible majority-class collapse |
| Fix Proposed | Add person-pair crops, temporal confirmation (3-of-5 frames), evaluate on deployment-camera clips |
| Status | Open |
| Linked Test | TC-FGT-02 |
| Sprint | Sprint 4 |

## BUG-3: Shout Detection Non-Functional (No Audio Plumbing)
| Field | Value |
|---|---|
| Summary | [BUG] sg_shout.pt never fires — `av` library not installed, no audio pipeline |
| Type | Bug |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Severity | Major |
| Affected Module | ai-service/app/services/camera_worker.py, requirements.txt |
| Steps to Reproduce | (1) Start AI service (2) Process video with audio (3) Check shout events |
| Expected | P(shout) computed; SHOUT alert emitted if > 0.70 |
| Actual | `av` ModuleNotFoundError swallowed; audio_data = None; _check_shout returns immediately |
| Root Cause | `av` in requirements.txt but not installed in venv; no ffmpeg; no RTSP audio path |
| Fix | pip install av; sample by native video time (CAP_PROP_POS_MSEC); add RTSP audio thread |
| Status | Open |
| Linked Test | TC-SHT-02 |
| Sprint | Sprint 4 |

## BUG-4: Daily Report Shows 24h Awake, 0 Sleep
| Field | Value |
|---|---|
| Summary | [BUG] Daily report shows 24h awake and 0 minutes sleep on fresh install / no completed session |
| Type | Bug |
| Assignee | Siddheshwar Sakhare |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Severity | Minor |
| Affected Module | backend/src/.../service/DailyReportService.java |
| Steps to Reproduce | (1) Fresh install, no sleep sessions completed (2) Open Reports page |
| Expected | "No data yet" empty state or partial in-progress session data |
| Actual | Report shows 24h awake (arithmetic on zero completed sessions), 0 sleep minutes |
| Root Cause | awakeMinutes = 1440 - sleepMinutes (hardcoded formula); no "no data" guard |
| Fix | Add noData flag when no sessions; show "No data for this day" instead of 24h/0 |
| Status | Open |
| Linked Test | TC-FE-06 |
| Sprint | Sprint 4 |

## BUG-5: Weapon Static Image Not Detected (Fix 6 — Needs Re-verification)
| Field | Value |
|---|---|
| Summary | [BUG] Single knife/gun photo upload triggers no alert in Live Camera UI |
| Type | Bug |
| Assignee | Sanskar Sontakke |
| Reporter | Aditi Mittal |
| Priority | High |
| Severity | Major |
| Affected Module | ai-service/app/weapon/detector.py, tracker.py |
| Root Cause A | boxes.id is None for static images → NoneType crash |
| Root Cause B | confirmation_frames=3 made single-image detection impossible |
| Fix Applied | Fallback track IDs when boxes.id is None; confirmation_frames=1; conf threshold 0.20 |
| Status | Fix applied — needs re-verification with running AI service |
| Linked Test | TC-WPN-03 |
| Sprint | Sprint 4 |

## BUG-6: Multi-Resident: Status API Collapses Two Residents to One
| Field | Value |
|---|---|
| Summary | [BUG] GET /api/v1/live-camera/status returns only one resident even when 2 are tracked |
| Type | Bug |
| Assignee | Vedika Mathkar |
| Reporter | Aditi Mittal |
| Priority | Medium |
| Severity | Major |
| Affected Module | ai-service/app/api/routes_live.py, frontend LiveCamera.jsx |
| Root Cause | Status endpoint selects single "most recent sleeping track"; frontend renders one panel |
| Fix Proposed | Return `persons: [...]` array; render one card per person in LiveCamera.jsx |
| Status | Open (Future Scope) |
| Sprint | Sprint 4 (backlog if not sprint) |

---

# SUMMARY TABLE — All Tickets

| Ticket ID | Type | Summary | Assignee | Status |
|---|---|---|---|---|
| SG-101 | Story | JWT Authentication | Siddheshwar | Done |
| SG-102 | Story | JWT Filter & RBAC | Siddheshwar | Done |
| SG-103 | Story | OTP Email | Siddheshwar | Done |
| SG-104 | Task | Seed Admin | Siddheshwar | Done |
| SG-201 | Story | YOLOv11n Detection | Sanskar | Done |
| SG-202 | Story | ByteTrack | Sanskar | Done |
| SG-203 | Story | Bed Occupancy | Sanskar | Done |
| SG-204 | Task | Stale Track Pruning | Sanskar | Done |
| SG-301 | Story | Face Registration | Aditi | Done |
| SG-302 | Story | Real-Time Matching | Aditi | Done |
| SG-303 | Story | Unknown Person Alert | Aditi | Done |
| SG-401 | Story | SleepRuleEngine | Vedika | Done |
| SG-402 | Story | Spine Angle Fallback | Vedika | Done |
| SG-403 | Story | Movement Normalization | Vedika | Done |
| SG-404 | Task | Awake Duration Fix | Vedika | Done |
| SG-405 | Story | Sleep/Wake Events | Vedika | Done |
| SG-501 | Story | Weapon Detection | Sanskar | Done |
| SG-502 | Story | Fall Detection | Sanskar | Done |
| SG-503 | Story | Fight Detection | Sanskar | Done |
| SG-504 | Story | Shout Detection | Sanskar | In Progress |
| SG-505 | Bug | False Shout Removed | Sanskar | Done |
| SG-506 | Bug | Weapon Static Fix | Sanskar | Fixed — reverify |
| SG-601 | Story | Dashboard UI | Vedika | Done |
| SG-602 | Story | Live Camera View | Vedika | Done |
| SG-603 | Story | Resident Registry | Vedika | Done |
| SG-604 | Story | Safety Alerts Page | Vedika | Done |
| SG-701 | Story | Daily Reports | Siddheshwar | Done (partial) |
| SG-702 | Story | Monthly Reports | Siddheshwar | Done |
| SG-703 | Story | CSV Export | Siddheshwar | Done |
| SG-801 | Story | Alert Pipeline | Aditi | Done |
| SG-802 | Story | Email Alerts | Aditi | Done |
| SG-803 | Story | Alert Cooldown | Aditi | Done |
| SG-901 | Task | Run pytest | Aditi | Done |
| SG-902 | Task | Run JUnit | Siddheshwar | To Do |
| SG-903 | Task | Manual CV Tests | Sanskar | In Progress |
| SG-904 | Task | Frontend Tests | Vedika | In Progress |
| SG-905 | Task | Test Tracker Page | Aditi | To Do |
| SG-1001 | Task | Identify Stakeholders | Aditi | In Progress |
| SG-1002 | Task | Demo Script | All | In Progress |
| SG-1003 | Story | Customer Validation | Aditi | To Do |
| SG-1004 | Task | Incorporate Feedback | All | To Do |
| SG-1005 | Task | Stakeholder Sign-Off | Aditi | To Do |
| BUG-1 | Bug | Fall FP on Sleeping | Sanskar | Open |
| BUG-2 | Bug | Fight Not Detected | Sanskar | Open |
| BUG-3 | Bug | Shout No Audio | Sanskar | Open |
| BUG-4 | Bug | Daily Report 24h | Siddheshwar | Open |
| BUG-5 | Bug | Weapon Static Image | Sanskar | Reverify |
| BUG-6 | Bug | Multi-Resident UI | Vedika | Open (backlog) |
