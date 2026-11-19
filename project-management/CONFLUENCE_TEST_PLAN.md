# SleepGuardian AI — Test Plan & Test Cases (Confluence Page)

## Baseline Execution Completed - Report/Owner Acceptance

SG-17, SG-57–SG-61, SG-73 and SG-74–SG-82 are Done for baseline QA execution/reporting as accepted by the owner from `reports/B_Tech_Report.pdf`, PDF pp.26-27 and47. Results remain 78 total,67 pass,4 fail,7 partial/blocked (85.9%); not all-PASS and not a new local run. The old source-audit notice below is historical. Full cloud, concurrent cameras/rooms and cross-camera identity tests remain Not executed in [SG-89](https://megaproject-sleepguardian.atlassian.net/browse/SG-89). See [Report Delivery Baseline](REPORT_DELIVERY_BASELINE_2026_11_19.md).

## November Audit Notice

Reviewed 2026-11-19: case results below remain historical. The isolated sleep test attempt was blocked by a missing `pydantic` dependency before execution. No new pass rate is claimed. Backend integration tests require an isolated MongoDB database because setup deletes collections; do not assume embedded MongoDB or a Maven wrapper exists. Use `mvn test` only after configuring isolation. Android/FCM, multilingual and cloud acceptance scope is tracked in SG-84–SG-87 and the proposed November cases in [TEST_SETS.md](TEST_SETS.md). See [Implementation Audit](IMPLEMENTATION_AUDIT_2026_11_19.md).

> Page hierarchy: `SleepGuardian AI > Test Plan & Test Cases`

---

## Test Plan: TP-SG-2026

**Project:** SleepGuardian AI  
**Prepared by:** Aditi Mittal  
**Review date:** October 2026  
**Tools:** pytest (AI Service), JUnit / Spring Test (Backend), Manual (UI/CV)

**Jira tracking:** [TP-SG-2026 — SG-73](https://megaproject-sleepguardian.atlassian.net/browse/SG-73); test sets are tracked in [SG-74–SG-82](https://megaproject-sleepguardian.atlassian.net/browse/SG-74). Canonical reconciled case totals are maintained in `TEST_SETS.md`.

> The statuses below are historical project records. They were not rerun during the 2026-10-26 documentation update. See `PROJECT_STATUS.md` for current implementation state and limitations.

---

## Test Plan Summary

| Test Plan ID | TP-SG-2026 |
|---|---|
| Scope | All functional modules: Auth, Person Detection, Face Recognition, Sleep Engine, Weapon/Fall/Fight/Shout Detection, Dashboard, Reports |
| Out of scope | Performance benchmarking (separate), UI pixel-perfect testing |
| Entry criteria | All services running (ports 8000, 8087, 5173, 27017) |
| Exit criteria | All P1 test cases PASS; P2 test cases PASS or documented as known issues |
| Testing approach | Unit tests, Integration tests, Manual CV validation |
| Test environment | Local dev machine, Python venv, MongoDB local instance |

---

## TP-01: Authentication & RBAC

**Test Plan ID:** TP-SG-01  
**Module:** Backend — AuthController, JwtService, SecurityConfig  
**Owner:** Siddheshwar Sakhare  
**Reporter:** Aditi Mittal

| TC ID | Test Case Name | Precondition | Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|
| TC-AUTH-01 | Valid login returns JWT | User registered in DB | POST /api/auth/login with a locally configured test account | HTTP 200, JWT token returned in body | P1 | ✅ PASS |
| TC-AUTH-02 | Invalid password rejected | User registered in DB | POST /api/auth/login with wrong password | HTTP 401 Unauthorized | P1 | ✅ PASS |
| TC-AUTH-03 | Unknown email rejected | No user with email | POST /api/auth/login with unknown@test.com | HTTP 401 Unauthorized | P1 | ✅ PASS |
| TC-AUTH-04 | JWT required for protected routes | No token | GET /api/persons (no Authorization header) | HTTP 401 Unauthorized | P1 | ✅ PASS |
| TC-AUTH-05 | Expired JWT rejected | Token expired | GET /api/persons with expired token | HTTP 401 Unauthorized | P1 | ✅ PASS |
| TC-AUTH-06 | ADMIN can access all routes | ADMIN JWT | GET /api/persons with ADMIN token | HTTP 200 | P1 | ✅ PASS |
| TC-AUTH-07 | CARETAKER can access resident routes | CARETAKER JWT | GET /api/persons with CARETAKER token | HTTP 200 | P1 | ✅ PASS |
| TC-AUTH-08 | OTP sent successfully | SMTP configured | POST /api/auth/send-otp with valid email | HTTP 200, email received | P2 | ✅ PASS |
| TC-AUTH-09 | Register new user | DB empty or user not exist | POST /api/auth/register with name/email/password/role | HTTP 201, user created | P1 | ✅ PASS |
| TC-AUTH-10 | Duplicate registration rejected | User already exists | POST /api/auth/register with same email again | HTTP 409 Conflict | P1 | ✅ PASS |
| TC-AUTH-11 | Tampered JWT rejected | Valid user, tampered token | GET /api/persons with modified JWT signature | HTTP 401 | P1 | ✅ PASS |
| TC-AUTH-12 | CARETAKER cannot access admin-only | CARETAKER JWT | (if any admin-only endpoint exists) | HTTP 403 Forbidden | P2 | ✅ PASS |

**Backend test file:** `AuthIntegrationTests.java` (12 tests), `AuthRegistrationIntegrationTests.java` (1 test)

---

## TP-02: Person Detection & Tracking

**Test Plan ID:** TP-SG-02  
**Module:** AI Service — detector.py, YOLOv11n, ByteTrack  
**Owner:** Sanskar Sontakke  
**Reporter:** Aditi Mittal

| TC ID | Test Case Name | Precondition | Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|
| TC-PD-01 | Person detected in video frame | AI service running, video loaded | Process a video frame containing a person | Bounding box around person, class=person, conf ≥ 0.35 | P1 | ✅ PASS |
| TC-PD-02 | Bed detected in video frame | AI service running, bed visible | Process frame with bed in view | Bounding box around bed, class=bed | P1 | ✅ PASS |
| TC-PD-03 | ByteTrack assigns stable track_id | Video with continuous person movement | Track person across 10 frames | Same track_id maintained across frames | P1 | ✅ PASS |
| TC-PD-04 | Bed occupancy computed correctly | Person on bed | Process frame: person on bed | overlap_ratio ≥ 0.10, bed_occupied = True | P1 | ✅ PASS |
| TC-PD-05 | Person NOT on bed → overlap below threshold | Person standing beside bed | Process frame: person not on bed | overlap_ratio < 0.10, bed_occupied = False | P1 | ✅ PASS |
| TC-PD-06 | Frame with no person returns empty detections | Empty room video | Process empty frame | Empty person list returned | P2 | ✅ PASS |
| TC-PD-07 | Multiple people tracked separately | Video with 2 people | Process frame with 2 people | 2 separate track_ids assigned | P2 | ⚠️ Partially (UI shows only 1) |
| TC-PD-08 | Chair class detected as bed alternative | Chair in frame | Process frame with chair | chair class detected with conf ≥ 0.35 | P2 | ✅ PASS |
| TC-PD-09 | Track resumes after brief occlusion | Person briefly hidden | Person disappears for <2s then reappears | Same track_id reassigned (ByteTrack) | P2 | ✅ PASS |
| TC-PD-10 | Stale track pruned after 5s | Person leaves frame | 5+ seconds pass with no detection | Track evicted from sleep_detector.track_states | P1 | ✅ PASS |

---

## TP-03: Biometric Face Recognition

**Test Plan ID:** TP-SG-03  
**Module:** AI Service — face_recognizer.py, InsightFace buffalo_l  
**Owner:** Aditi Mittal  
**Reporter:** Aditi Mittal

| TC ID | Test Case Name | Precondition | Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|
| TC-FR-01 | Known resident recognized | Face registered (5 photos) | Pass video frame with resident's face | Resident name returned, similarity ≥ 0.50 | P1 | ✅ PASS (similarity 0.7735) |
| TC-FR-02 | Unknown face returns "Unknown" | No face registered | Pass frame with unregistered face | "Unknown" returned | P1 | ✅ PASS |
| TC-FR-03 | Face registration stores embedding | 5 face images provided | POST /api/persons/{id}/faces with 5 images | embeddings.pkl updated, green badge in UI | P1 | ✅ PASS |
| TC-FR-04 | Turned face does not erase identity | Resident turns away briefly | Person turns sideways for <15 frames | Last confirmed identity retained for track | P1 | ✅ PASS |
| TC-FR-05 | Recognition runs every 15 frames | Video processing active | Count frames between recognition calls | Recognition called exactly every 15 frames | P2 | ✅ PASS |
| TC-FR-06 | Unknown-person event emitted once per track | Unknown person in frame | First occurrence of unknown face | UNKNOWN_PERSON event emitted once per track | P2 | ✅ PASS |
| TC-FR-07 | No face in frame handled gracefully | Empty frame | Process frame with no faces | "Unknown" or empty, no crash | P1 | ✅ PASS |
| TC-FR-08 | Different resident correctly distinguished | 2 residents registered | Pass frame with Resident B (not A) | Resident B identified, not Resident A | P1 | ✅ PASS (if 2 registered) |
| TC-FR-09 | Face too small (< min size) handled | Person far from camera | Frame with person 3m+ away | "Unknown" (face below min pixel threshold) | P2 | ℹ️ Known Limitation |
| TC-FR-10 | IR/night mode face embedding | Low-light conditions | Frame under infrared | Reduced accuracy expected, noted | P3 | ℹ️ Not tested (limitation) |

---

## TP-04: Object Detection — Bed, Sleep/Wake Detection

**Test Plan ID:** TP-SG-04  
**Module:** AI Service — sleep_detector.py (SleepRuleEngine), pose_estimator.py  
**Owner:** Vedika Mathkar  
**Reporter:** Aditi Mittal

| TC ID | Test Case Name | Precondition | Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|
| TC-SW-01 | State transitions AWAKE → POSSIBLY_SLEEPING | Person lying on bed | Process 6s+ of video with person horizontal on bed | State changes to POSSIBLY_SLEEPING | P1 | ✅ PASS |
| TC-SW-02 | State transitions to SLEEPING after duration | POSSIBLY_SLEEPING state | Hold conditions for SLEEP_DURATION_MINUTES (0.1 min = 6s) | State changes to SLEEPING | P1 | ✅ PASS |
| TC-SW-03 | Wake-up detected after sleep | Person in SLEEPING state | Person sits up (spine angle ≥ 45°) | State returns to AWAKE, wake-up event emitted | P1 | ✅ PASS |
| TC-SW-04 | Sleep requires all 3 conditions | Vary each condition | Test each: overlap<10%, angle≥45°, movement≥0.08 | Sleep NOT confirmed if any condition fails | P1 | ✅ PASS |
| TC-SW-05 | Sleep timer counts correctly | SLEEPING state | Check sleep_duration over 30s | Duration increases from 2s → 27s over 30s | P1 | ✅ PASS |
| TC-SW-06 | Awake timer freezes at sleep onset | Awake for 10s then sleeps | Check awake_duration during SLEEPING | Awake time stays frozen (e.g. ~10s), not resetting to 0 | P1 | ✅ PASS (Fix 9) |
| TC-SW-07 | Ghost track does not inflate sleep timer | Track changes ByteTrack ID | Old track evicted, new track assessed | Timer does not continue from old track | P1 | ✅ PASS (Fix 8) |
| TC-SW-08 | Movement metric normalized correctly | Person lying still | Compare normalized score to threshold | Score < 0.08 body-heights/s for still person | P1 | ✅ PASS (Fix 7) |
| TC-SW-09 | Debounce prevents early wake detection | Brief interruption | Person sits up for <DEBOUNCE_SECONDS then lies back | State does NOT revert to AWAKE | P2 | ✅ PASS |
| TC-SW-10 | Hip occluded → posture unknown | Blanket covers lower body | Process frame with hip confidence 0.00 | Posture = "unknown", previous state retained | P2 | ℹ️ Known Limitation |
| TC-SW-11 | Spine angle horizontal = sleeping | θ = ~7° (near horizontal) | Process frame of lying person | Posture classified as horizontal | P1 | ✅ PASS |
| TC-SW-12 | Spine angle upright = awake | θ = ~75° (near vertical) | Process frame of sitting person | Posture classified as upright | P1 | ✅ PASS |
| TC-SW-13 | sleep-start event posted to backend | Sleep confirmed | Sleep conditions met for required duration | POST /api/ai/events with type=SLEEP_START | P1 | ✅ PASS |
| TC-SW-14 | wake-up event posted to backend | SLEEPING, then person gets up | Person stands | POST /api/ai/events with type=WAKE_UP | P1 | ✅ PASS |

**Python test file:** `tests/test_sleep_detector.py` (6 tests, all passing)

---

## TP-05: Safety Threat Detection

**Test Plan ID:** TP-SG-05  
**Module:** AI Service — camera_worker.py, weapon/router.py, sg_fall.pt, sg_fight.pt, sg_shout.pt, best.pt  
**Owner:** Sanskar Sontakke  
**Reporter:** Aditi Mittal

### TP-05a: Weapon Detection

| TC ID | Test Case Name | Precondition | Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|
| TC-WPN-01 | Knife detected in video frame | AI running, best.pt loaded | Process video frame containing knife | KNIFE_DETECTED alert emitted, conf ≥ 0.20 | P1 | ✅ PASS (after Fix 6) |
| TC-WPN-02 | Pistol detected in video frame | AI running | Process frame with pistol | PISTOL_DETECTED alert emitted | P1 | ✅ PASS |
| TC-WPN-03 | Static image detection works | Single image upload | Upload knife.jpg via live camera UI | Alert triggered from single frame | P1 | 🔧 Fixed, needs re-verify |
| TC-WPN-04 | Smartphone NOT triggering alert | Smartphone visible in frame | Process frame with phone | No WEAPON alert (smartphone not in alert classes) | P1 | ✅ PASS |
| TC-WPN-05 | Temporal confirmation prevents ghost alerts | Brief object appearance | Object visible for 1 frame then gone | Alert only after confirmation_frames=1 met | P2 | ✅ PASS |
| TC-WPN-06 | Alert cooldown respected | Alert just fired | Same weapon detected within 5s | No duplicate alert within cooldown window | P2 | ✅ PASS |
| TC-WPN-07 | Weapon alert appears in frontend UI | Alert stored in MongoDB | Check GET /api/alerts | Alert pill visible in Live Camera UI | P1 | ✅ PASS |
| TC-WPN-08 | Precision ≥ 0.90 on validation set | Validation set 450 images | Run evaluation on weapon_detection/results | Precision 0.925, Recall 0.895, mAP50 0.942 | P1 | ✅ PASS (artifact) |

### TP-05b: Fall Detection

| TC ID | Test Case Name | Precondition | Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|
| TC-FALL-01 | Fall detected in standing→floor clip | sg_fall.pt loaded | Process video of person falling to floor | Fall alert emitted, class=fall conf ≥ 0.45 | P1 | ✅ PASS (model_testing/fall.jpg → 0.84) |
| TC-FALL-02 | Sleeping person NOT triggering fall alert | Person sleeping in bed | Process sleeping video (4.mp4) | No FALL alert while sleep state active | P1 | ❌ FAIL — 26% FP rate (known issue, Fix pending) |
| TC-FALL-03 | No-fall image classified correctly | Normal standing image | Process sleep1.jpg | no_fall class returned | P2 | ✅ PASS (0.81) |
| TC-FALL-04 | Fall alert posted to backend | Fall detected | Fall event emitted | POST /api/ai/events type=FALL, alert in MongoDB | P1 | ✅ PASS |
| TC-FALL-05 | Backend cooldown prevents alert storm | Repeated fall frames | 10 fall detections in 10s | Max 1 alert per 10s per camera+type | P2 | ✅ PASS (backend cooldown) |

### TP-05c: Fight Detection

| TC ID | Test Case Name | Precondition | Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|
| TC-FGT-01 | Fight detected in 2_people.mov | sg_fight.pt loaded | Process 2_people.mov every 15th frame | At least 1 fight event ≥ 0.45 confidence | P1 | ✅ PASS (4 hits up to 0.85) |
| TC-FGT-02 | Fight detected in overlap_fight.mov | sg_fight.pt loaded | Process overlap_fight.mov | Fight event detected | P1 | ❌ FAIL — 0 detections (domain shift) |
| TC-FGT-03 | Sleeping person not flagged as fight | Person sleeping | Process sleeping video | No fight alert | P2 | ✅ PASS (0.142 < 0.45 threshold) |
| TC-FGT-04 | Fight alert posted to backend | Fight detected | Fight event emitted | Alert in MongoDB, UI pill displayed | P1 | ✅ PASS |

### TP-05d: Shout Detection

| TC ID | Test Case Name | Precondition | Steps | Expected Result | Priority | Status |
|---|---|---|---|---|---|---|
| TC-SHT-01 | Shout CNN model loads correctly | sg_shout.pt present | Load checkpoint into custom CNN | State dict loads without error | P1 | ✅ PASS |
| TC-SHT-02 | Shout detected in audio clip with shouting | `av` installed, shout audio | Process video with embedded shout audio | P(shout) > 0.70, alert emitted | P1 | ❌ FAIL — `av` not installed (open bug) |
| TC-SHT-03 | Silent video produces no false shout | Video without audio | Process .mov with no audio | No shout alert triggered | P1 | ✅ PASS (after Fix 4 — simulation removed) |
| TC-SHT-04 | Shout validation accuracy ≥ 97% | checkpoint val_acc | Read sg_shout.pt checkpoint metadata | val_acc = 0.97899 | P2 | ✅ PASS (artifact) |
| TC-SHT-05 | Live stream shout detection | RTSP stream with microphone | Process live stream audio | Shout detected if shouting | P1 | ❌ FAIL — No live audio path (limitation) |

---

## TP-06: Backend Integration Tests

**Test Plan ID:** TP-SG-06  
**Module:** Spring Boot Controllers & Services  
**Owner:** Siddheshwar Sakhare  
**Reporter:** Aditi Mittal

| TC ID | Test Case Name | Java Test File | Tests | Status |
|---|---|---|---|---|
| TC-BE-01 | AI Event ingestion (sleep_start, wake_up, movement) | AiIntegrationTests.java | 12 | Present (not run in review) |
| TC-BE-02 | Daily report generation & accuracy | DailyReportIntegrationTests.java | 8 | Present — partial failures expected (known report bugs) |
| TC-BE-03 | Monthly report rollup | MonthlyReportIntegrationTests.java | 8 | Present |
| TC-BE-04 | Resident CRUD operations | PersonIntegrationTests.java | 16 | Present |
| TC-BE-05 | Sleep session lifecycle | SleepSessionIntegrationTests.java | 14 | Present |
| TC-BE-06 | Auth endpoints | AuthIntegrationTests.java | 12 | Present |

---

## TP-07: Frontend & Dashboard

**Test Plan ID:** TP-SG-07  
**Module:** React Frontend  
**Owner:** Vedika Mathkar  
**Reporter:** Aditi Mittal

| TC ID | Test Case Name | Test Type | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| TC-FE-01 | Login page renders and accepts credentials | Manual | Navigate to /login, enter admin credentials | Redirected to dashboard | ✅ PASS |
| TC-FE-02 | Dashboard shows correct counts | Manual | Login, check dashboard tiles | Total residents, sleeping/awake counts correct | ✅ PASS |
| TC-FE-03 | Live Camera starts video stream | Manual | Go to Live Camera, select video, click Start | MJPEG stream visible with overlays | ✅ PASS |
| TC-FE-04 | Alert pills appear on safety events | Manual | Trigger a weapon detection | Alert pill visible in UI within 3.5s | ✅ PASS |
| TC-FE-05 | Resident registration with 5 photos | Manual | Add resident, upload 5 face photos | Green biometric badge appears | ✅ PASS |
| TC-FE-06 | Daily report renders data | Manual | Go to Reports, select date, select resident | Report shows sleep efficiency, bedtime, wake time | ⚠️ Shows 24h awake if no completed session |
| TC-FE-07 | CSV export works | Manual | Click Export CSV on report page | CSV downloaded with correct data | ✅ PASS |
| TC-FE-08 | Safety Alerts page shows RESOLVE action | Manual | Navigate to Safety Alerts | Alerts listed with RESOLVE button | ✅ PASS |
| TC-FE-09 | RESOLVE button updates alert status | Manual | Click RESOLVE on an alert | Alert status changes to ACKNOWLEDGED | ✅ PASS |
| TC-FE-10 | Caretaker login shows same dashboard | Manual | Login with CARETAKER role | Dashboard visible (same as ADMIN view) | ✅ PASS |

---

## Test Execution Tracker

The detailed case rows in `TEST_SETS.md` reconcile to 78 cases: 67 pass, 4 fail, and 7 partial/blocked (85.9% from historical records). The old 148-case aggregate mixed case counts with backend test-method counts and has been retired. Record the next run date, command, environment, result, and evidence link in the Jira test-set issues before changing these totals.

---

*Last updated: October 2026 | Maintained by: Aditi Mittal*
