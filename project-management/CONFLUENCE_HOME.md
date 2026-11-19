# SleepGuardian AI — Project Overview

> **Current delivery acceptance, 19 November 2026:** The owner accepts the B.Tech report as the completed prototype and baseline QA record. Core safety/web/reporting/notification/QA delivery, mobile application/integration and cloud foundation are now Done. Full cloud deployment (SG-91), multi-camera/room monitoring (SG-90), cross-camera resident identity (SG-88) and their extension tests (SG-89) remain To Do. Test-execution completion does not change the report's 67 pass / 4 fail / 7 partial-or-blocked outcomes across 78 cases. See [Report Delivery Baseline](REPORT_DELIVERY_BASELINE_2026_11_19.md); earlier source-audit status tables below are historical, not the current closure state.

> **Confluence page:** Sleep Guardian Home  
> **Last reviewed:** 2026-11-19 | **Owner:** Aditi Mittal (23610067)

## November Implementation Review

The latest default branch is [main at 3114fbb](https://github.com/sanskar0609/sleep-guardian/tree/3114fbb). [Cloud preparation at 3662388](https://github.com/sanskar0609/sleep-guardian/tree/3662388) was reviewed separately, not merged. See [Implementation Audit](IMPLEMENTATION_AUDIT_2026_11_19.md) and [Cloud Architecture & Readiness](CLOUD_ARCHITECTURE.md).

New evidence establishes English/Marathi/Hindi UI implementation ([SG-84](https://megaproject-sleepguardian.atlassian.net/browse/SG-84)), an Android caretaker application in review ([SG-87](https://megaproject-sleepguardian.atlassian.net/browse/SG-87)), FCM/notification implementation awaiting delivery tests ([SG-86](https://megaproject-sleepguardian.atlassian.net/browse/SG-86)), and branch-specific cloud preparation in review ([SG-85](https://megaproject-sleepguardian.atlassian.net/browse/SG-85)). Two facility visits and a signed/stamped testimonial support closing [SG-64](https://megaproject-sleepguardian.atlassian.net/browse/SG-64) and [SG-66](https://megaproject-sleepguardian.atlassian.net/browse/SG-66). No new full-suite pass rate or production deployment is claimed.

---

## 🏠 Project Overview

**SleepGuardian AI** is a non-contact, CCTV-based smart sleep monitoring and resident safety platform developed as a B.Tech Megaproject at **Walchand College of Engineering, Sangli** (Department of Computer Science and Engineering, 2025–26).

The system uses computer vision and edge AI to monitor residents in geriatric care or hospital ward settings — without any wearables — and provides real-time sleep analytics and safety alerts to caretakers.

---

## 👥 Team

| Name | Role | Primary Module |
|---|---|---|
| **Aditi Mittal** | Team Lead / AI & Biometrics | Face Recognition, Event Pipeline, Customer Connect |
| **Vedika Mathkar** | Frontend & Sleep Engine | React Dashboard, Sleep/Wake Detection |
| **Sanskar Sontakke** | CV Pipeline & Safety | Person Detection, Fall/Fight/Weapon Detection |
| **Siddheshwar Sakhare** | Backend & Reports | Spring Boot, Auth/RBAC, Reports & Analytics |

**College Guide:** Walchand College of Engineering, Sangli — CSE Department  
**Academic Year:** 2025–2026

---

## 🔗 Quick Links

| Resource | Link |
|---|---|
| GitHub Repository | [sleep-guardian](https://github.com/sanskar0609/sleep-guardian) |
| Jira Project | [Sleep Guardian — SG](https://megaproject-sleepguardian.atlassian.net/browse/SG) |
| Figma Design | [SleepGuardian Figma](https://www.figma.com/design/dJRsbInWGFGdRAjamFbgkf/Untitled?node-id=1-2&t=2GTQ9NI8iKjZ9zyT-1) |
| Confluence Space | [Sleep Guardian — SG](https://megaproject-sleepguardian.atlassian.net/wiki/spaces/SG/overview) |
| Jira automation from VS Code | [Atlassian MCP server](https://github.com/sooperset/mcp-atlassian) |
| LA1/2 Presentation | [Canva slides](https://canva.link/m50wp3thfkcluc1) |
| Synopsis | [Overleaf](https://www.overleaf.com/6293318225gqqqkfcwkssh#865b93) |
| Jira Test Plan | [TP-SG-2026 — SG-73](https://megaproject-sleepguardian.atlassian.net/browse/SG-73) |
| AI Service Swagger | http://localhost:8000/docs |
| Frontend App | http://localhost:5173 |
| Backend API | http://localhost:8087 |

---

## Project Status - Reviewed November 2026

| Module | Owner | Status |
|---|---|---|
| Auth & RBAC (JWT, OTP) | Siddheshwar | Done — [SG-9](https://megaproject-sleepguardian.atlassian.net/browse/SG-9), [SG-25–SG-28](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-25%2C%20SG-26%2C%20SG-27%2C%20SG-28%29) |
| Person Detection (YOLO11n + ByteTrack) | Sanskar | Done — [SG-10](https://megaproject-sleepguardian.atlassian.net/browse/SG-10), [SG-29–SG-32](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-29%2C%20SG-30%2C%20SG-31%2C%20SG-32%29) |
| Face Recognition (InsightFace) | Aditi | Done — [SG-11](https://megaproject-sleepguardian.atlassian.net/browse/SG-11), [SG-33–SG-35](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-33%2C%20SG-34%2C%20SG-35%29) |
| Sleep/Wake Detection (Rule Engine) | Vedika | Done — [SG-12](https://megaproject-sleepguardian.atlassian.net/browse/SG-12), [SG-36–SG-40](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-36%2C%20SG-37%2C%20SG-38%2C%20SG-39%2C%20SG-40%29) |
| Weapon detection integration | Sanskar | Done; static-image E2E verification remains — [SG-22](https://megaproject-sleepguardian.atlassian.net/browse/SG-22) |
| Fall, fight, and shout detection | Sanskar | Quality/live-input work In Progress — [SG-19–SG-21](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-19%2C%20SG-20%2C%20SG-21%29), [SG-43](https://megaproject-sleepguardian.atlassian.net/browse/SG-43); SG-42 and SG-44 integrations already Done |
| Caretaker dashboard and resident registry | Vedika | Mostly implemented; multi-resident issue remains — [SG-14](https://megaproject-sleepguardian.atlassian.net/browse/SG-14), [SG-23](https://megaproject-sleepguardian.atlassian.net/browse/SG-23), [SG-47–SG-50](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-47%2C%20SG-48%2C%20SG-49%2C%20SG-50%29) |
| Daily reports | Siddheshwar | In Progress; no-session empty-state issue — [SG-15](https://megaproject-sleepguardian.atlassian.net/browse/SG-15), [SG-24](https://megaproject-sleepguardian.atlassian.net/browse/SG-24), [SG-51](https://megaproject-sleepguardian.atlassian.net/browse/SG-51) |
| Monthly reports and CSV export | Siddheshwar | Done — [SG-52–SG-53](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-52%2C%20SG-53%29) |
| Alert pipeline, email, and cooldown | Aditi | Original work Done — [SG-54–SG-56](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-54%2C%20SG-55%2C%20SG-56%29); [SG-16](https://megaproject-sleepguardian.atlassian.net/browse/SG-16) reopened for mobile push acceptance SG-86 |
| QA and test execution | Aditi + team | In Progress — [SG-17](https://megaproject-sleepguardian.atlassian.net/browse/SG-17), [SG-57–SG-61](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-57%2C%20SG-58%2C%20SG-59%2C%20SG-60%2C%20SG-61%29), [SG-73–SG-82](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-73%2C%20SG-74%2C%20SG-75%2C%20SG-76%2C%20SG-77%2C%20SG-78%2C%20SG-79%2C%20SG-80%2C%20SG-81%2C%20SG-82%29) |
| Customer validation | Aditi + team | SG-64 visit and SG-66 testimonial Done; three-contact target and feedback actions remain — [SG-18](https://megaproject-sleepguardian.atlassian.net/browse/SG-18), [SG-62–SG-66](https://megaproject-sleepguardian.atlassian.net/issues/?jql=key%20in%20%28SG-62%2C%20SG-63%2C%20SG-64%2C%20SG-65%2C%20SG-66%29) |
| SMTP credential handling | Siddheshwar | To Do; rotate and externalize credential — [SG-83](https://megaproject-sleepguardian.atlassian.net/browse/SG-83) |

Use [PROJECT_STATUS.md](PROJECT_STATUS.md) for issue-by-issue status. The test figures are documented historical results, not a fresh run.

---

## 🏗 Technology Stack

| Layer | Technology |
|---|---|
| AI Microservice | Python 3.11, FastAPI, YOLOv11, YOLOv8-Pose, InsightFace, ByteTrack, MediaPipe |
| Backend | Java 17, Spring Boot 3.3.2, Spring Security, JJWT |
| Frontend | React 19, Vite, Tailwind CSS, Recharts |
| Database | MongoDB (sleepguardian db) |
| Android | React/Vite/Capacitor application with mobile language and notification features |
| Containerization | Compose and Dockerfiles exist on cloud-architecture; main does not contain those artifacts |

---

## 📄 Documentation Pages

```
SleepGuardian AI (Home)
├── Architecture & Design
├── Setup & Deployment Guide
├── Test Plan & Test Cases
│   └── Test Sets & Execution Tracker
├── Project Status & Remaining Work
├── Known Issues & Bug Log
├── Customer Connect & Stakeholder Validation
└── Project Links & Future Scope
```

The current Jira statuses and canonical issue keys are in [PROJECT_STATUS.md](PROJECT_STATUS.md). Setup steps are in [SETUP_GUIDE.md](SETUP_GUIDE.md), and the linked test-case baseline is in [TEST_SETS.md](TEST_SETS.md).

---

## 📅 Sprint Overview

| Sprint | Dates | Focus |
|---|---|---|
| Sprint 1 | Sep 1 – Sep 21 | Setup, Auth, DB design, CV pipeline base |
| Sprint 2 | Sep 22 – Oct 12 | Sleep engine, Face recognition, Weapon detection |
| Sprint 3 | Oct 13 – Nov 2 | Bug fixes (Fix 1–9), Dashboard, Reports |
| Sprint 4 | Nov 3 – Nov 23 | Testing, Customer validation, Documentation |

---

*Last updated: October 2026 | Maintained by: Aditi Mittal*
