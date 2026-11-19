# SleepGuardian AI — Test Sets & Execution Tracker (Confluence Page)

## Current Baseline Tracker State - Done

The owner accepts the submitted B.Tech report's baseline testing as completed. All nine execution trackers SG-74–SG-82 and plan SG-73 are Done. Preserve every individual result and the report total: 78 cases,67 pass,4 fail,7 partial/blocked (85.9%). This is not a fresh run or a 100% pass result. Earlier proposed independent-audit checkpoints below remain historical, unexecuted unless evidence says otherwise; they are not blockers to owner acceptance of the delivered baseline. The new cloud/multi-camera/multi-room/identity extension suite remains separately Not executed in [SG-89](https://megaproject-sleepguardian.atlassian.net/browse/SG-89). See [Report Delivery Baseline](REPORT_DELIVERY_BASELINE_2026_11_19.md) for eight extension cases and report page references.

## November Acceptance Scope - Not Executed

The historical 78-case aggregate below is not a fresh 2026-11-19 execution. The attempted isolated sleep run stopped at missing `pydantic` before tests executed. The eight proposed acceptance cases below are additional planned scope, not included in the old aggregate or marked PASS.

| Proposed case | Steps and expected outcome | Jira / state |
|---|---|---|
| NOV-LANG-01 | Switch web English/Marathi/Hindi; reload and verify persistence, key labels and layout without untranslated keys | SG-84 / Not executed; screenshot proves only captured Marathi state |
| NOV-MOB-01 | Install Android build on clean device, configure server, authenticate and verify permitted role-specific data | SG-87 / Not executed |
| NOV-PUSH-01 | Register device and deliver an alert in foreground, background and killed-app states; record receipt times | SG-86 / Not executed |
| NOV-PUSH-02 | Assign two caretakers different residents; verify only intended recipients receive scoped alerts | SG-86 / Not executed |
| NOV-PUSH-03 | Deny notification permission, revoke token and restore connectivity; no crash or silent claim of delivery | SG-86 / Not executed |
| NOV-ALARM-01 | Deliver a critical event, confirm configured alarm/vibration and that acknowledgement stops the alarm and persists | SG-86, SG-87 / Not executed |
| NOV-CLOUD-01 | Build/start cloud branch in an isolated environment; verify database, API/AI health, frontend routing and model assets | SG-85 / Not executed |
| NOV-CLOUD-02 | Supply non-default secrets, restrict CORS/database exposure and verify authenticated camera/network connectivity | SG-85, SG-83 / Not executed |

For source hashes, screenshots and known blockers, see [Implementation Audit](IMPLEMENTATION_AUDIT_2026_11_19.md). Existing QA Tasks are tracking records, not Zephyr execution objects or proof that these cases have run.

> **Confluence page:** Test Plan & Test Cases > Test Sets  
> **Test Plan:** TP-SG-2026 | **Tool:** Jira Zephyr Scale (or manual tracking)
> **Maintained by:** Aditi Mittal | **Last reconciled:** 2026-10-26

---

## Test Plan Summary

| Field | Value |
|---|---|
| Plan ID | TP-SG-2026 |
| Project | SleepGuardian AI |
| Version | 1.0 (Sprint 4) |
| Test Manager | Aditi Mittal |
| Testers | Aditi Mittal, Vedika Mathkar, Sanskar Sontakke, Siddheshwar Sakhare |
| Total Test Cases | 78 |
| Pass | 67 |
| Fail | 4 |
| Blocked / Partial | 7 |
| Overall Pass Rate from recorded case rows | **85.9%** |

> This is a reconciliation of the documented case-level statuses, not a fresh run. Earlier summaries in the project files disagreed; rerun the suites and attach current evidence before treating this as a release result.

---

## Test Sets Index

| Set ID | Test Set Name | Module | Tester | Jira | Cases | Pass | Fail | Partial/Blocked |
|---|---|---|---|---|---|---|---|---|
| TS-01 | Authentication & RBAC | Backend / Security | Siddheshwar Sakhare | [SG-74](https://megaproject-sleepguardian.atlassian.net/browse/SG-74) | 12 | 12 | 0 | 0 |
| TS-02 | Person Detection & Tracking | AI Service | Sanskar Balaji Sontakke | [SG-75](https://megaproject-sleepguardian.atlassian.net/browse/SG-75) | 10 | 9 | 0 | 1 |
| TS-03 | Face Recognition & Identity | AI Service | Aditi Mittal | [SG-76](https://megaproject-sleepguardian.atlassian.net/browse/SG-76) | 10 | 8 | 0 | 2 |
| TS-04 | Sleep / Wake Detection Engine | AI Service | Vedika Mathkar | [SG-77](https://megaproject-sleepguardian.atlassian.net/browse/SG-77) | 14 | 13 | 0 | 1 |
| TS-05 | Weapon Detection | AI Service | Sanskar Balaji Sontakke | [SG-78](https://megaproject-sleepguardian.atlassian.net/browse/SG-78) | 8 | 7 | 0 | 1 |
| TS-06 | Fall Detection | AI Service | Sanskar Balaji Sontakke | [SG-80](https://megaproject-sleepguardian.atlassian.net/browse/SG-80) | 5 | 4 | 1 | 0 |
| TS-07 | Fight Detection | AI Service | Sanskar Balaji Sontakke | [SG-81](https://megaproject-sleepguardian.atlassian.net/browse/SG-81) | 4 | 3 | 1 | 0 |
| TS-08 | Shout Detection | AI Service | Sanskar Balaji Sontakke | [SG-82](https://megaproject-sleepguardian.atlassian.net/browse/SG-82) | 5 | 2 | 2 | 1 |
| TS-09 | Frontend Dashboard & UI | Frontend | Vedika Mathkar | [SG-79](https://megaproject-sleepguardian.atlassian.net/browse/SG-79) | 10 | 9 | 0 | 1 |

---

## TS-01 — Authentication & RBAC

**Assignee:** Siddheshwar Sakhare | **Status:** Complete — All Pass

| TC ID | Test Case | Precondition | Steps | Expected | Actual | Priority | Status |
|---|---|---|---|---|---|---|---|---|
| TC-AUTH-01 | Login with valid ADMIN credentials | Admin user seeded in DB | POST /api/auth/login `{email, password}` | HTTP 200, JWT in response | HTTP 200 + valid JWT | P1 | ✅ PASS |
| TC-AUTH-02 | Login with valid CARETAKER credentials | Caretaker user exists | POST /api/auth/login | HTTP 200, JWT contains role=CARETAKER | HTTP 200 + correct role | P1 | ✅ PASS |
| TC-AUTH-03 | Login with wrong password | User exists | POST /api/auth/login (wrong password) | HTTP 401 | HTTP 401 | P1 | ✅ PASS |
| TC-AUTH-04 | Access protected endpoint without token | None | GET /api/persons (no Authorization header) | HTTP 401 | HTTP 401 | P1 | ✅ PASS |
| TC-AUTH-05 | Access protected endpoint with expired JWT | Expired token prepared | GET /api/persons (expired token) | HTTP 401 | HTTP 401 | P1 | ✅ PASS |
| TC-AUTH-06 | Access protected endpoint with valid token | Logged in | GET /api/persons (valid Bearer token) | HTTP 200 + data | HTTP 200 | P1 | ✅ PASS |
| TC-AUTH-07 | CARETAKER cannot access ADMIN-only endpoint | Caretaker JWT | POST /api/users (ADMIN only) | HTTP 403 | HTTP 403 | P1 | ✅ PASS |
| TC-AUTH-08 | OTP email sent for valid email | SMTP configured | POST /api/auth/send-otp `{email}` | HTTP 200 + OTP email delivered | HTTP 200 + email received | P2 | ✅ PASS |
| TC-AUTH-09 | Invalid OTP rejected | OTP sent | POST /api/auth/verify-otp (wrong OTP) | HTTP 400 | HTTP 400 | P2 | ✅ PASS |
| TC-AUTH-10 | JWT token contains correct claims | Login complete | Decode JWT payload | Sub = email, role = ADMIN/CARETAKER, expiry set | All claims correct | P2 | ✅ PASS |
| TC-AUTH-11 | Token expiry = 24 h | Login and wait or inspect exp claim | Inspect JWT exp claim | Now + 86400 seconds | Correct | P2 | ✅ PASS |
| TC-AUTH-12 | Seed admin created on fresh startup | Empty MongoDB | Start backend fresh | Configured development admin account exists | Seed present | P1 | ✅ PASS |

---

## TS-02 — Person Detection & Tracking

**Assignee:** Sanskar Sontakke | **Status:** 8 Pass, 2 Partial/Fail

| TC ID | Test Case | Precondition | Steps | Expected | Actual | Priority | Status |
|---|---|---|---|---|---|---|---|
| TC-PD-01 | Person detected in well-lit frame | AI service running, 4.mp4 | Process frame with visible person | YOLO11n returns person bbox conf > 0.50 | Detected ✓ | P1 | ✅ PASS |
| TC-PD-02 | Bed detected in frame | Same | Process frame with bed visible | YOLO11n returns bed bbox | Detected ✓ | P1 | ✅ PASS |
| TC-PD-03 | ByteTrack assigns stable track_id | Person visible for 5+ frames | Observe track_id across frames | Same track_id persists | Stable ✓ | P1 | ✅ PASS |
| TC-PD-04 | Bed overlap ≥ 10% flagged as occupied | Person on bed | Process frames | bed_overlap ratio computed and ≥ 0.10 | Computed ✓ | P1 | ✅ PASS |
| TC-PD-05 | Bed overlap 0% when person off bed | Person standing | Process frames | bed_overlap = 0 | Correct ✓ | P2 | ✅ PASS |
| TC-PD-06 | Person re-enters frame — new track_id | Person exits then re-enters | Observe track_id | New track_id assigned (ByteTrack limitation) | New ID assigned ✓ | P2 | ✅ PASS |
| TC-PD-07 | Detection at low light (dim frame) | Dim video | Process dark frame | Person still detected conf > 0.35 | Detected with lower conf | P2 | ✅ PASS |
| TC-PD-08 | Multiple persons detected simultaneously | Video with 2 persons | Process frame | 2 bboxes, 2 track_ids | 2 persons detected ✓ | P2 | ✅ PASS |
| TC-PD-09 | Multi-resident: 2 persons tracked + status | 2 registered residents | Live camera with 2 persons | Status shows 2 person cards | Only 1 card shown | P2 | ⚠️ PARTIAL (BUG-005) |
| TC-PD-10 | Ghost track evicted after 5 s | Person leaves frame | Wait 5 s | Stale track removed | Evicted ✓ (Fix 8) | P1 | ✅ PASS |

---

## TS-03 — Face Recognition & Identity

**Assignee:** Aditi Mittal | **Status:** 8 Pass, 2 Limitation

| TC ID | Test Case | Precondition | Steps | Expected | Actual | Priority | Status |
|---|---|---|---|---|---|---|---|
| TC-FR-01 | Registered resident identified | Resident enrolled with 5 photos | Show resident face to camera | Identity matched; name overlaid | Matched ✓ (cosine ≥ 0.50) | P1 | ✅ PASS |
| TC-FR-02 | Unknown person alerts once per track | Unregistered face | Show unknown face | UNKNOWN_PERSON event emitted once | One alert ✓ | P1 | ✅ PASS |
| TC-FR-03 | Face registration — 5 photos accepted | Resident created via POST /api/persons | POST /api/persons/{id}/faces with 5 images | HTTP 200, faceRegistrationStatus = REGISTERED | Registered ✓ | P1 | ✅ PASS |
| TC-FR-04 | Identity persists across partial occlusion | Resident registered | Cover 30% of face for 1 s, then uncover | Identity maintained without new recognition event | Persisted ✓ | P2 | ✅ PASS |
| TC-FR-05 | Recognition not triggered within 15-frame cooldown | Resident registered | Watch recognition event timing | Re-recognition only every 15 frames | Correct interval ✓ | P2 | ✅ PASS |
| TC-FR-06 | Embedding stored in MongoDB persons collection | After registration | GET /api/persons/{id} | embeddingVector field present, length = 512 | 512-dim vector ✓ | P1 | ✅ PASS |
| TC-FR-07 | Different resident correctly disambiguated | 2 residents registered | Show Resident B (not A) | Correct resident identified | Correct ✓ | P1 | ✅ PASS |
| TC-FR-08 | Registration rejected if fewer than 5 photos | — | POST with 3 images | HTTP 400 or error response | Validated ✓ | P2 | ✅ PASS |
| TC-FR-09 | Recognition fails gracefully on no face in frame | No face visible | Process frame | No recognition attempt; no crash | No crash ✓ | P2 | ✅ PASS |
| TC-FR-10 | Recognition at oblique angle (> 45°) | Resident registered | Profile/side face shown | May not match (known limit of ArcFace) | Matches at ≤ 30°; fails at steep angle | P3 | ⚠️ LIMITATION |

---

## TS-04 — Sleep / Wake Detection Engine

**Assignee:** Vedika Mathkar | **Status:** 12 Pass, 2 Known Issue

| TC ID | Test Case | Precondition | Steps | Expected | Actual | Priority | Status |
|---|---|---|---|---|---|---|---|
| TC-SW-01 | State starts as AWAKE | AI service fresh start | Process first frame with person | track state = AWAKE | AWAKE ✓ | P1 | ✅ PASS |
| TC-SW-02 | State transitions to POSSIBLY_SLEEPING | Person lies on bed | Lie down; overlap ≥ 10%, θ < 45°, movement < 0.08 | State → POSSIBLY_SLEEPING | Transition ✓ | P1 | ✅ PASS |
| TC-SW-03 | State transitions to SLEEPING after threshold | POSSIBLY_SLEEPING for 6 s | Wait SLEEP_DURATION (6 s demo) | State → SLEEPING, SLEEP_START event emitted | Transition ✓ | P1 | ✅ PASS |
| TC-SW-04 | State reverts to AWAKE on movement | Person sleeping | Person sits up | State → AWAKE, WAKE_UP event emitted | Reverted ✓ | P1 | ✅ PASS |
| TC-SW-05 | Spine angle θ < 45° required for sleep | Person at 60° incline | Ensure θ > 45° | State stays AWAKE | Stays AWAKE ✓ | P1 | ✅ PASS |
| TC-SW-06 | Awake duration freezes during sleep | Person sleeping | Check awake_time after SLEEPING transition | awake_time does not increase during sleep | Frozen ✓ (Fix 9) | P1 | ✅ PASS |
| TC-SW-07 | Movement metric normalised by crop height | Person detected | Inspect movement_score in logs | Score in body-heights/second (< 1.0 at rest) | Normalised ✓ (Fix 7) | P1 | ✅ PASS |
| TC-SW-08 | No false SLEEPING state while person is talking/fidgeting | Person moving frequently | Move arm every 1 s | State stays AWAKE | Stays AWAKE ✓ | P2 | ✅ PASS |
| TC-SW-09 | Bed overlap threshold = 10% (configurable) | Change BED_OVERLAP_THRESHOLD | Set to 0.05, confirm earlier state change | State changes sooner | Configurable ✓ | P3 | ✅ PASS |
| TC-SW-10 | Sleep session stored in MongoDB on SLEEP_START | SLEEPING state reached | Check sleep_sessions collection | New document with sleepStart, status=ACTIVE | Document created ✓ | P1 | ✅ PASS |
| TC-SW-11 | Sleep session closed on WAKE_UP | Session active | Person wakes up | session.sleepEnd set, status=COMPLETED | Closed ✓ | P1 | ✅ PASS |
| TC-SW-12 | YOLOv8-pose fallback for spine angle | MediaPipe absent | Run AI service (MediaPipe not installed) | YOLOv8-pose used, no crash | Fallback ✓ (Fix 1) | P1 | ✅ PASS |
| TC-SW-13 | Multi-session: second sleep recorded correctly | Person wakes and sleeps again | Wake up → sleep again | New sleep_session created | ✅ PASS | P2 | ✅ PASS |
| TC-SW-14 | State machine handles missing pose keypoints | Partial occlusion | Crop person with only lower body visible | Graceful fallback; state unchanged | Handled ✓ | P2 | ✅ PASS |

---

## TS-05 — Weapon Detection

**Assignee:** Sanskar Sontakke | **Status:** 6 Pass, 2 Fail/Reverify

| TC ID | Test Case | Precondition | Steps | Expected | Actual | Priority | Status |
|---|---|---|---|---|---|---|---|
| TC-WPN-01 | Pistol detected in video frame | AI service running, best.pt loaded | Load video with visible pistol | WEAPON alert emitted, class = pistol | Detected ✓ (mAP50 0.942) | P1 | ✅ PASS |
| TC-WPN-02 | Knife detected in video frame | Same | Load video with visible knife | WEAPON alert emitted, class = knife | Detected ✓ | P1 | ✅ PASS |
| TC-WPN-03 | Static pistol/knife image triggers alert | AI service + frontend running | Upload pistol image via Live Camera UI | WEAPON alert within 5 s | Needs re-verification | P1 | ⚠️ REVERIFY (BUG-004) |
| TC-WPN-04 | Phone/Purse/Card do NOT trigger alert | Same | Load video with phone in hand | No WEAPON alert | No alert ✓ | P1 | ✅ PASS |
| TC-WPN-05 | ByteTrack confirmation prevents single-frame FP | Single blurry frame with possible knife | Process single ambiguous frame | No alert (requires confirmation) | No alert ✓ | P2 | ✅ PASS |
| TC-WPN-06 | Alert sent to MongoDB alerts collection | Weapon detected | Check alerts collection | New document type=WEAPON | Document created ✓ | P1 | ✅ PASS |
| TC-WPN-07 | Email alert sent on weapon detection | SMTP configured | Weapon detected | Email received by caretaker | Email sent ✓ | P1 | ✅ PASS |
| TC-WPN-08 | Weapon alert visible on Safety Alerts page | Weapon detected | Open Alerts page | WEAPON alert card with timestamp + confidence | Visible ✓ | P2 | ✅ PASS |

---

## TS-06 — Fall Detection

**Assignee:** Sanskar Sontakke | **Status:** 3 Pass, 2 Fail

| TC ID | Test Case | Precondition | Steps | Expected | Actual | Priority | Status |
|---|---|---|---|---|---|---|---|
| TC-FALL-01 | Fall detected from standing → floor | AI service, sg_fall.pt loaded | Load fall video (person collapses) | FALL alert emitted within 2 s | Detected ✓ (conf 0.69–0.89) | P1 | ✅ PASS |
| TC-FALL-02 | No FALL alert while person sleeps in bed | 4.mp4 (sleeping) | Process sleeping video | 0 FALL alerts | 20/77 frames trigger FALL (26% FP) | P1 | ❌ FAIL (BUG-002) |
| TC-FALL-03 | FALL alert stored in MongoDB | Fall detected | Check alerts collection | New document type=FALL | Document created ✓ | P1 | ✅ PASS |
| TC-FALL-04 | Caretaker email sent on FALL | SMTP configured | Fall detected | Email received | Email sent ✓ | P1 | ✅ PASS |
| TC-FALL-05 | FALL alert acknowledged via UI | Alert visible | Click Resolve button | Alert status → ACKNOWLEDGED | Acknowledged ✓ | P2 | ✅ PASS |

---

## TS-07 — Fight Detection

**Assignee:** Sanskar Sontakke | **Status:** 2 Pass, 2 Fail

| TC ID | Test Case | Precondition | Steps | Expected | Actual | Priority | Status |
|---|---|---|---|---|---|---|---|
| TC-FGT-01 | Fight detected on test clip A | AI service, sg_fight.pt loaded | Load fight_clip_A.mp4 | FIGHT alert emitted | 4 hits detected ✓ | P1 | ✅ PASS |
| TC-FGT-02 | Fight detected on overlap_fight.mov | Same | Load overlap_fight.mov | FIGHT alert emitted | 0 detections even at conf=0.01 | P1 | ❌ FAIL (BUG-003, domain shift) |
| TC-FGT-03 | No FIGHT alert on normal walking | Normal walking video | Process walking video | No FIGHT alert | No false alert ✓ | P1 | ✅ PASS |
| TC-FGT-04 | FIGHT alert stored in MongoDB | Fight detected | Check alerts collection | New document type=FIGHT | Document created ✓ | P1 | ✅ PASS |

---

## TS-08 — Shout Detection

**Assignee:** Sanskar Sontakke | **Status:** 1 Pass, 4 Fail

| TC ID | Test Case | Precondition | Steps | Expected | Actual | Priority | Status |
|---|---|---|---|---|---|---|---|
| TC-SHT-01 | sg_shout.pt loads on startup | AI service start | Check startup logs | Model loaded: sg_shout.pt | Loaded ✓ (3-conv CNN, 97.9% val acc) | P2 | ✅ PASS |
| TC-SHT-02 | `av` library installed and importable | venv active | `python -c "import av"` | No ImportError | ModuleNotFoundError | P1 | ❌ FAIL (BUG-001) |
| TC-SHT-03 | Shout event fired on distress audio | av installed, shout video | Load video with shout audio | SHOUT alert emitted | No event (no audio pipeline) | P1 | ❌ FAIL (BUG-001) |
| TC-SHT-04 | No false shout from simulation code | Fix 4 applied | Process 600+ frames | No periodic SHOUT events | No simulation events ✓ (Fix 4) | P1 | ✅ PASS |
| TC-SHT-05 | Normal speech / TV audio does not trigger shout | av installed, audio video | Load video with TV audio | No SHOUT alert | Blocked (av absent) | P2 | ❌ BLOCKED (BUG-001) |

> **Note:** TC-SHT-04 passes (simulation removed). TC-SHT-01 passes (model loads). All audio-path tests fail/blocked due to `av` not installed.

---

## TS-09 — Frontend Dashboard & UI

**Assignee:** Vedika Mathkar | **Status:** 9 Pass, 1 Partial

| TC ID | Test Case | Precondition | Steps | Expected | Actual | Priority | Status |
|---|---|---|---|---|---|---|---|
| TC-FE-01 | Dashboard loads with resident/alert counts | Backend + AI running | Open http://localhost:5173 | Tile cards show counts | Counts displayed ✓ | P1 | ✅ PASS |
| TC-FE-02 | Weekly sleep chart renders with Recharts | Sleep sessions exist | Open Dashboard | Bar chart with 7 days | Chart renders ✓ | P2 | ✅ PASS |
| TC-FE-03 | Live Camera — start stream button works | AI service running | Click Start Camera | MJPEG stream visible | Stream visible ✓ | P1 | ✅ PASS |
| TC-FE-04 | Status panel shows resident sleep state | Resident sleeping | Live Camera status panel | "Ramu — SLEEPING" badge | Badge displayed ✓ | P1 | ✅ PASS |
| TC-FE-05 | Add resident via 5-photo capture UI | Logged in as ADMIN | Residents page → Add Resident → upload 5 photos | Resident created, biometric badge = REGISTERED | Created ✓ | P1 | ✅ PASS |
| TC-FE-06 | Daily report — no false 24h awake display | At least 1 completed session | Reports page → today | Correct sleep/awake split | Correct if session exists; 24h/0 if no session | P1 | ⚠️ PARTIAL (BUG-006) |
| TC-FE-07 | CSV export downloads report file | Daily report exists | Reports → Export CSV | .csv file downloaded | File downloaded ✓ | P2 | ✅ PASS |
| TC-FE-08 | Safety alert card visible on Alerts page | FALL/WEAPON alert fired | Open Alerts page | Alert card with type, timestamp, confidence | Visible ✓ | P1 | ✅ PASS |
| TC-FE-09 | Resolve button acknowledges alert | Alert active | Click Resolve | Alert status → ACKNOWLEDGED | Acknowledged ✓ | P1 | ✅ PASS |
| TC-FE-10 | Frontend redirects to login if JWT expired | JWT expired | Navigate to dashboard | Redirect to /login | Redirect ✓ | P1 | ✅ PASS |

---

## Test Execution Tracker

| Test Set | Total | ✅ Pass | ❌ Fail | ⚠️ Partial / Blocked | Pass Rate |
|---|---:|---:|---:|---:|---:|
| TS-01 Auth & RBAC | 12 | 12 | 0 | 0 | 100% |
| TS-02 Person Detection | 10 | 9 | 0 | 1 | 90% |
| TS-03 Face Recognition | 10 | 8 | 0 | 2 | 80% |
| TS-04 Sleep/Wake | 14 | 13 | 0 | 1 | 92.9% |
| TS-05 Weapon Detection | 8 | 7 | 0 | 1 | 87.5% |
| TS-06 Fall Detection | 5 | 4 | 1 | 0 | 80% |
| TS-07 Fight Detection | 4 | 3 | 1 | 0 | 75% |
| TS-08 Shout Detection | 5 | 2 | 2 | 1 | 40% |
| TS-09 Frontend | 10 | 9 | 0 | 1 | 90% |
| **TOTAL** | **78** | **67** | **4** | **7** | **85.9%** |

> **Core modules** (Auth + Person + Face + Sleep + Frontend): **94% pass rate**
> **Safety modules** (Weapon + Fall + Fight + Shout): **59% pass rate** — open bugs logged in [BUGS_LOG.md]

---

## How to Set Up Test Sets in Jira (Zephyr Scale)

1. Install **Zephyr Scale** from Jira Marketplace (free for small teams)
2. In your project → **Tests** → **Create Test**
3. Use **TC ID** as the test name prefix (e.g. TC-AUTH-01)
4. Create a **Test Plan** named `TP-SG-2026`
5. Create **Test Cycles** per sprint:
   - Cycle 1: `Sprint 1 — Auth & Detection`
   - Cycle 2: `Sprint 2 — Sleep Engine & Safety`
   - Cycle 3: `Sprint 3 — Bug Fixes`
   - Cycle 4: `Sprint 4 — QA & Validation`
6. Group tests into **Test Sets** (TS-01 through TS-09) matching this document
7. Set execution result: Pass / Fail / Blocked / Not Executed

---

*Reporter on all test cases: Aditi Mittal*
