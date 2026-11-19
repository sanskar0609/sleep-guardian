# SleepGuardian AI — Kanban Board Setup Guide

> **How to configure this in Jira:**
> Jira project → Project settings → Board → Configure columns as described below.
> Use the Scrum board with a Kanban view, or create a separate Kanban board for sprint visibility.

---

## 1. Board Columns

| Column | Jira Status | Definition of Done / Entry Criteria |
|---|---|---|
| **Backlog** | Backlog | Groomed, estimated, not yet in active sprint |
| **To Do** | To Do | Pulled into current sprint, ready to start |
| **In Progress** | In Progress | Actively being worked on (WIP limit: 2 per person) |
| **In Review** | In Review | PR open / peer review / demo ready for team sign-off |
| **Done** | Done | Merged, tested, demo confirmed, Confluence updated |

---

## 2. Swimlanes (Jira Scrum Board → Board Settings → Swimlanes)

| Swimlane | Filter |
|---|---|
| Aditi Mittal | `assignee = "Aditi Mittal"` |
| Vedika Mathkar | `assignee = "Vedika Mathkar"` |
| Sanskar Sontakke | `assignee = "Sanskar Sontakke"` |
| Siddheshwar Sakhare | `assignee = "Siddheshwar Sakhare"` |

---

## 3. Card Labels (color-coded)

| Label | Color | Use |
|---|---|---|
| `ai-service` | Blue | Python/FastAPI work |
| `backend` | Green | Spring Boot work |
| `frontend` | Purple | React work |
| `testing` | Yellow | QA/test cases |
| `bug` | Red | Bug tickets |
| `customer-connect` | Orange | Stakeholder tasks |
| `documentation` | Grey | Confluence/docs |

---

## 4. Live Jira Queues - Reviewed 19 November 2026

| Status | Current issue filter |
|---|---|
| Done | [Open live Done issues](https://megaproject-sleepguardian.atlassian.net/issues/?jql=project%20%3D%20SG%20AND%20status%20%3D%20Done) |
| In Progress | [Open live In Progress issues](https://megaproject-sleepguardian.atlassian.net/issues/?jql=project%20%3D%20SG%20AND%20status%20%3D%20%22In%20Progress%22) |
| In Review | [Open live In Review issues](https://megaproject-sleepguardian.atlassian.net/issues/?jql=project%20%3D%20SG%20AND%20status%20%3D%20%22In%20Review%22) |
| To Do | [Open live To Do issues](https://megaproject-sleepguardian.atlassian.net/issues/?jql=project%20%3D%20SG%20AND%20status%20%3D%20%22To%20Do%22) |

These are live filters, not a hard-coded issue snapshot. Use [PROJECT_STATUS.md](PROJECT_STATUS.md) and [Implementation Audit](IMPLEMENTATION_AUDIT_2026_11_19.md) for descriptions, branch scope, evidence and test caveats.

## 5. Historical Sprint Planning Snapshot

> **Historical planning data:** The tables below use legacy catalog aliases such as SG-101 and are not live Jira keys. For current canonical issue keys and statuses, use [PROJECT_STATUS.md](PROJECT_STATUS.md) and the [SG Jira project](https://megaproject-sleepguardian.atlassian.net/browse/SG).

### Sprint 1 (Sep 1 – Sep 21) — Foundation

| Card | Assignee | Column |
|---|---|---|
| SG-101: JWT Authentication | Siddheshwar | Done |
| SG-102: JWT Filter & RBAC | Siddheshwar | Done |
| SG-103: OTP Email Verification | Siddheshwar | Done |
| SG-104: Seed Admin User | Siddheshwar | Done |
| SG-201: YOLOv11n Detection (base) | Sanskar | Done |
| SG-202: ByteTrack Integration | Sanskar | Done |

---

### Sprint 2 (Sep 22 – Oct 12) — Core Intelligence

| Card | Assignee | Column |
|---|---|---|
| SG-201: YOLOv11n Detection (complete) | Sanskar | Done |
| SG-203: Bed Occupancy Overlap | Sanskar | Done |
| SG-301: Face Registration (5-angle) | Aditi | Done |
| SG-302: Real-Time Face Matching | Aditi | Done |
| SG-401: SleepRuleEngine State Machine | Vedika | Done |
| SG-405: Sleep/Wake Events to Backend | Vedika | Done |
| SG-501: Weapon Detection | Sanskar | Done |
| SG-502: Fall Detection | Sanskar | Done |
| SG-503: Fight Detection | Sanskar | Done |
| SG-601: Dashboard Page | Vedika | Done |

---

### Sprint 3 (Oct 13 – Nov 2) — Polish & Fixes

| Card | Assignee | Column |
|---|---|---|
| SG-402: Spine Angle Fallback (Fix 1) | Vedika | Done |
| SG-403: Movement Normalization (Fix 7) | Vedika | Done |
| SG-404: Awake Duration Fix (Fix 9) | Vedika | Done |
| SG-204: Stale Track Pruning (Fix 8) | Sanskar | Done |
| SG-303: Unknown Person Alert | Aditi | Done |
| SG-504: Shout Detection Integration | Sanskar | In Progress |
| SG-505: Remove False Shout (Fix 4) | Sanskar | Done |
| SG-506: Weapon Static Fix (Fix 6) | Sanskar | Done |
| SG-602: Live Camera + MJPEG Stream | Vedika | Done |
| SG-603: Resident Registry UI | Vedika | Done |
| SG-604: Safety Alerts Page | Vedika | Done |
| SG-701: Daily Reports | Siddheshwar | Done |
| SG-702: Monthly Reports | Siddheshwar | Done |
| SG-703: CSV Export | Siddheshwar | Done |
| SG-801: Alert Pipeline | Aditi | Done |
| SG-802: Email Alerts | Aditi | Done |
| SG-803: Alert Cooldown | Aditi | Done |

---

### Sprint 4 (Nov 3 – Nov 23) — Testing & Showcase

| Card | Assignee | Column |
|---|---|---|
| SG-901: Run pytest (AI tests) | Aditi | Done |
| SG-902: Run JUnit (backend tests) | Siddheshwar | To Do |
| SG-903: Manual CV Validation | Sanskar | In Progress |
| SG-904: Frontend Manual Tests | Vedika | In Progress |
| SG-905: Confluence Test Tracker | Aditi | To Do |
| SG-1001: Identify Stakeholders | Aditi | In Progress |
| SG-1002: Demo Script | All | In Progress |
| SG-1003: Customer Validation Session | Aditi | To Do |
| SG-1004: Incorporate Feedback | All | To Do |
| SG-1005: Stakeholder Sign-Off | Aditi | To Do |
| BUG-1: Fall FP on Sleeping (fix) | Sanskar | To Do |
| BUG-3: Shout Audio Plumbing | Sanskar | To Do |
| BUG-4: Daily Report 24h Bug | Siddheshwar | To Do |

---

## 6. Step-by-Step: Create the Board in Jira

1. Go to https://megaproject-sleepguardian.atlassian.net
2. Click **Projects → SleepGuardian AI → Board**
3. Click **Board settings** (top right gear icon)
4. Under **Columns**, add columns in this order:
   - Backlog → To Do → In Progress → In Review → Done
5. Under **Swimlanes**, select "Assignees"
6. Under **Card layout**, add these fields to cards:
   - Priority, Labels, Story Points, Linked Issues
7. For the **Backlog view**, create a saved filter:
   - JQL: `project = SG ORDER BY priority DESC, created DESC`

---

## 7. Quick Filters (add to board header)

| Filter Name | JQL |
|---|---|
| My Open Tickets | `assignee = currentUser() AND status != Done` |
| Bugs Only | `issuetype = Bug AND status != Done` |
| Sprint 4 | `sprint = "Sprint 4"` |
| Safety Modules | `labels in (ai-service) AND sprint = "Sprint 4"` |
| Customer Connect | `labels = customer-connect` |

---

## 8. Definition of Ready (before moving to "To Do")

- [ ] Acceptance criteria written
- [ ] Story points estimated (Planning Poker: 1, 2, 3, 5, 8, 13)
- [ ] Assignee set
- [ ] Linked to Epic
- [ ] Linked to Confluence page (if applicable)

## 9. Definition of Done (before moving to "Done")

- [ ] Code merged to main branch (GitHub PR)
- [ ] Linked test case status updated in Confluence Test Tracker
- [ ] No new P1 regressions introduced
- [ ] Jira ticket updated with implementation notes
- [ ] README/Confluence updated if new feature

---

*Maintained by: Aditi Mittal | Last updated: October 2026*
