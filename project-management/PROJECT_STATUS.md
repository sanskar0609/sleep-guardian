# SleepGuardian AI — Delivery Status

## Current Report-Accepted Delivery Status

As requested by the project owner on 2026-11-19, core prototype delivery and baseline testing/reporting are accepted as complete from `reports/B_Tech_Report.pdf` (PDF pp.26-27 and47). See [Report Delivery Baseline](REPORT_DELIVERY_BASELINE_2026_11_19.md). The earlier source-only audit sections below are historical and superseded for completion decisions; their unresolved defect observations are not erased.

| Current scope | Status | Jira |
|---|---|---|
| Baseline safety, web, reports, notifications, QA epics | Done | SG-13, SG-14, SG-15, SG-16, SG-17 |
| Baseline integration/live-view/reporting delivery | Done | SG-43, SG-48, SG-51 |
| Baseline QA execution/reporting and nine test sets | Done; retains report outcomes, not all-PASS | SG-57–SG-61, SG-73–SG-82 |
| Baseline demo/feedback delivery | Done on report/owner acceptance | SG-63, SG-65 |
| Cloud foundation, mobile notification integration and Android delivery | Done | SG-85, SG-86, SG-87 |
| Full cloud rollout | To Do | [SG-91](https://megaproject-sleepguardian.atlassian.net/browse/SG-91) |
| Concurrent multi-camera/multi-room operation | To Do | [SG-90](https://megaproject-sleepguardian.atlassian.net/browse/SG-90) |
| Cross-room/camera same-person identity | To Do | [SG-88](https://megaproject-sleepguardian.atlassian.net/browse/SG-88) |
| Post-baseline extension testing | To Do / Not executed | [SG-89](https://megaproject-sleepguardian.atlassian.net/browse/SG-89) |

The report records 78 cases, 67 pass, 4 fail and 7 partial/blocked (85.9%). No new run or result change occurred here. Existing explicit defects SG-19–SG-24, SMTP/security SG-83, and third-stakeholder target SG-62 remain open; customer epic SG-18 remains open for that outstanding scope. Live queues at the end of this page show current records.

## Historical Source-Only Audit - Superseded for Delivery Status

**As of:** 2026-11-19  
**Jira project:** [SG — Sleep Guardian](https://megaproject-sleepguardian.atlassian.net/browse/SG)  
**QA epic:** [SG-17](https://megaproject-sleepguardian.atlassian.net/browse/SG-17)

## Status Rules

- **Done:** implementation is present in the repository and the project documentation records it as completed. This is not a claim that tests were rerun on 2026-10-26.
- **In Progress:** implementation exists, but a known defect, integration gap, or current verification task remains.
- **To Do:** no completed implementation or customer evidence is recorded yet.

See [Implementation Audit](IMPLEMENTATION_AUDIT_2026_11_19.md) for branch hashes and source/screenshot evidence. No fresh full-system, model-quality, device-delivery or deployment acceptance run is claimed. Existing test percentages remain historical.

## November Changes

| Work | Current assessment | Jira |
|---|---|---|
| English/Marathi/Hindi UI | Implemented and demonstrated by Marathi screenshot; not a full translation coverage test | [SG-84](https://megaproject-sleepguardian.atlassian.net/browse/SG-84) - Done |
| Android caretaker app | Code, native project and screenshots present; release-device acceptance pending | [SG-87](https://megaproject-sleepguardian.atlassian.net/browse/SG-87) - In Review |
| FCM and emergency alarm | Client/server paths implemented; real-device delivery and recipient isolation unverified | [SG-86](https://megaproject-sleepguardian.atlassian.net/browse/SG-86) - In Progress |
| Cloud preparation | Artifacts on separate cloud branch `3662388`; not a verified live cloud deployment | [SG-85](https://megaproject-sleepguardian.atlassian.net/browse/SG-85) - In Review |
| Customer visit and testimonial | Two organization visits and signed/stamped feedback evidenced; further feedback follow-through open | [SG-64](https://megaproject-sleepguardian.atlassian.net/browse/SG-64), [SG-66](https://megaproject-sleepguardian.atlassian.net/browse/SG-66) - Done |

The audit preserves SG-42 (fall integration) and SG-44 (recorded-audio shout integration) as Done, as already set in Jira before this review. Their quality/live-audio defects SG-20 and SG-19 remain open. SG-16 is reopened for the newly added mobile push acceptance scope; completed email/cooldown child work remains Done.

## Done

| Area | Jira issues | Repository evidence |
|---|---|---|
| Authentication, JWT/RBAC, OTP, and user seeding | [SG-9](https://megaproject-sleepguardian.atlassian.net/browse/SG-9), [SG-25–SG-28](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-25%2C%20SG-26%2C%20SG-27%2C%20SG-28%29) | Spring Security/auth services and integration tests exist. |
| Person/bed detection, ByteTrack, and stale-track cleanup | [SG-10](https://megaproject-sleepguardian.atlassian.net/browse/SG-10), [SG-29–SG-32](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-29%2C%20SG-30%2C%20SG-31%2C%20SG-32%29) | AI detector/worker code and documented pipeline validation exist. |
| Face enrollment, matching, and one-per-track unknown alerts | [SG-11](https://megaproject-sleepguardian.atlassian.net/browse/SG-11), [SG-33–SG-35](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-33%2C%20SG-34%2C%20SG-35%29) | Face services and API tests exist. |
| Sleep state machine, pose fallback, movement normalization, awake-time handling, and events | [SG-12](https://megaproject-sleepguardian.atlassian.net/browse/SG-12), [SG-36–SG-40](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-36%2C%20SG-37%2C%20SG-38%2C%20SG-39%2C%20SG-40%29) | `sleep_detector.py`, event services, and six sleep-engine tests exist; historical docs record these tests passing. |
| Weapon detection integration and code fixes for false shout/static-image handling | [SG-41, SG-45, SG-46](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-41%2C%20SG-45%2C%20SG-46%29) | Weapon and camera-worker integrations/fixes are present. Static-image end-to-end verification remains open under [SG-22](https://megaproject-sleepguardian.atlassian.net/browse/SG-22). |
| Dashboard, resident registry, and safety-alert page | [SG-47, SG-49, SG-50](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-47%2C%20SG-49%2C%20SG-50%29) | React pages and components exist. Multi-resident behavior remains tracked in [SG-23](https://megaproject-sleepguardian.atlassian.net/browse/SG-23). |
| Monthly reports, CSV export, alert pipeline, email service, and cooldown | [SG-52–SG-56](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-52%2C%20SG-53%2C%20SG-54%2C%20SG-55%2C%20SG-56%29) | Original backend services/controllers and frontend routes are present; historical docs report these paths implemented. The expanded notification epic is In Progress for mobile delivery acceptance. |

## In Progress

| Area | Jira issues | Remaining work |
|---|---|---|
| Expanded mobile notifications | [SG-16](https://megaproject-sleepguardian.atlassian.net/browse/SG-16), [SG-86](https://megaproject-sleepguardian.atlassian.net/browse/SG-86) | Original email and cooldown implementation is complete; mobile FCM delivery, recipient isolation and alarm acceptance remain open. |
| Safety detection | [SG-13](https://megaproject-sleepguardian.atlassian.net/browse/SG-13), [SG-43](https://megaproject-sleepguardian.atlassian.net/browse/SG-43), [SG-19–SG-21](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-19%2C%20SG-20%2C%20SG-21%29) | Fall false positives, fight scene sensitivity and live-audio/acceptance gaps remain. SG-42 and SG-44 integrations are Done; recorded-file audio code exists. |
| Frontend integration | [SG-14](https://megaproject-sleepguardian.atlassian.net/browse/SG-14), [SG-48](https://megaproject-sleepguardian.atlassian.net/browse/SG-48), [SG-23](https://megaproject-sleepguardian.atlassian.net/browse/SG-23) | The live status/UI path currently documents a multi-resident limitation. |
| Daily reports | [SG-15](https://megaproject-sleepguardian.atlassian.net/browse/SG-15), [SG-51](https://megaproject-sleepguardian.atlassian.net/browse/SG-51), [SG-24](https://megaproject-sleepguardian.atlassian.net/browse/SG-24) | No-session report/empty-state behavior needs verification and correction. |
| QA and documentation | [SG-17](https://megaproject-sleepguardian.atlassian.net/browse/SG-17), [SG-57–SG-61](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-57%2C%20SG-58%2C%20SG-59%2C%20SG-60%2C%20SG-61%29), [TP-SG-2026](https://megaproject-sleepguardian.atlassian.net/browse/SG-73), [SG-74–SG-82](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-74%2C%20SG-75%2C%20SG-76%2C%20SG-77%2C%20SG-78%2C%20SG-79%2C%20SG-80%2C%20SG-81%2C%20SG-82%29) | Run current automated/manual suites and replace the historical baseline with fresh evidence. |
| Customer discovery/demo preparation | [SG-18](https://megaproject-sleepguardian.atlassian.net/browse/SG-18), [SG-62–SG-63](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-62%2C%20SG-63%29) | Two organizations and a written testimonial are evidenced. Third-stakeholder contact and completion of printed demo materials remain unverified. |

## To Do

| Work | Jira issue | Next evidence needed |
|---|---|---|
| Re-verify static weapon-image alert end to end | [SG-22](https://megaproject-sleepguardian.atlassian.net/browse/SG-22) | Upload a static image through the UI and confirm alert persistence/display. |
| Incorporate stakeholder feedback | [SG-65](https://megaproject-sleepguardian.atlassian.net/browse/SG-65) | Create/close follow-up backlog items from collected feedback. |
| Rotate and externalize the SMTP credential | [SG-83](https://megaproject-sleepguardian.atlassian.net/browse/SG-83) | Rotate the exposed app password and load secrets from environment variables. |

## Test Baseline

The detailed case rows in `TEST_SETS.md` currently sum to **78 cases: 67 pass, 4 fail, 7 partial/blocked** (85.9% pass by the recorded rows). These are historical documentation values, not a fresh run. Do not use them as a release gate until the assigned QA owners rerun the suites and update evidence.

November verification attempt: the isolated sleep unit-test script stopped before tests executed because `pydantic` is missing from the workspace environment. Eight proposed language/mobile/cloud acceptance cases are documented separately as Not executed; they are not counted as passes or added to the old aggregate.

## Live Jira Queues

The Confluence page renders these queries as native Jira work-item Smart Links. They update from Jira whenever the page is viewed; the summary tables above are a human-readable snapshot.

### To Do

<!-- JIRA_QUERY:TO_DO -->

### In Progress

<!-- JIRA_QUERY:IN_PROGRESS -->

### In Review

<!-- JIRA_QUERY:IN_REVIEW -->

### Done

<!-- JIRA_QUERY:DONE -->

### Open Bugs

<!-- JIRA_QUERY:OPEN_BUGS -->

### Test Set Issues

<!-- JIRA_QUERY:TEST_SETS -->