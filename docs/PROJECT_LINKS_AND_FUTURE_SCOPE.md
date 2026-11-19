# Project Links and Future Scope

> **Current report-accepted baseline:** Core prototype and baseline QA tasks, Android/FCM delivery and cloud foundation SG-85 are Done on submitted B.Tech report/owner acceptance. Full cloud deployment SG-91, multi-camera/room monitoring SG-90, cross-camera identity SG-88 and extension testing SG-89 remain To Do. Earlier source-audit In Review labels below are historical where superseded. No historical failed/partial case is changed to PASS. See [Report Delivery Baseline](../project-management/REPORT_DELIVERY_BASELINE_2026_11_19.md).

## Project Links

| Resource | Link |
|---|---|
| GitHub repository | [sleep-guardian](https://github.com/sanskar0609/sleep-guardian) |
| Jira project | [Sleep Guardian — SG](https://megaproject-sleepguardian.atlassian.net/browse/SG) |
| Confluence space | [Sleep Guardian — SG](https://megaproject-sleepguardian.atlassian.net/wiki/spaces/SG/overview) |
| Atlassian MCP server | [mcp-atlassian](https://github.com/sooperset/mcp-atlassian) — used from VS Code for Jira searches, cleanup, assignments, status changes, and test tracking; local server config is `.vscode/mcp.json` |
| Figma design | [SleepGuardian Figma](https://www.figma.com/design/dJRsbInWGFGdRAjamFbgkf/Untitled?node-id=1-2&t=2GTQ9NI8iKjZ9zyT-1) |
| LA1/2 presentation | [Canva presentation](https://canva.link/m50wp3thfkcluc1) |
| Synopsis | [Overleaf synopsis](https://www.overleaf.com/6293318225gqqqkfcwkssh#865b93) |
| Jira test plan | [TP-SG-2026 — SG-73](https://megaproject-sleepguardian.atlassian.net/browse/SG-73) |
| Project status | [PROJECT_STATUS.md](PROJECT_STATUS.md) |
| Setup guide | [SETUP_GUIDE.md](SETUP_GUIDE.md) |
| Test cases | [TEST_SETS.md](TEST_SETS.md) |

The project pages were published to Confluence through the local REST publisher. The Atlassian MCP tools available in this workflow exposed Jira operations, not Confluence page operations.

## Future Scope and Achieved Work - Reviewed 19 November 2026

Audit: [Implementation Audit](IMPLEMENTATION_AUDIT_2026_11_19.md). Main is `3114fbb`; cloud preparation is on the separate `cloud-architecture` branch at `3662388`. Screenshots are evidence of captured states, not proof of a new test execution.

| Topic | Achieved / current status | Remaining work and Jira |
|---|---|---|
| AI cameras | Camera ingestion and server-side inference exist. Cloud/container preparation does not establish inference inside a camera. | Edge-camera hardware, privacy, model compatibility and benchmarking remain research. |
| Patent | No filing or completed prior-art review was verified. | Consult the guide/IP office; do not describe the project as patented. |
| Where AI adds value | Person/bed detection, face matching, pose/sleep rules and threat-model integrations exist. | Clinical accuracy, model limitations and threshold justification still require evidence. |
| Marathi and multilingual GUI | English, Marathi and Hindi dictionaries, i18next wiring and language selection implemented; Marathi dashboard screenshot supplied. | [SG-84](https://megaproject-sleepguardian.atlassian.net/browse/SG-84): implementation Done; full translation/accessibility audit remains separate. |
| Simpler GUI | Web/mobile screenshots demonstrate the current dashboard, resident, alert and settings workflows. | No controlled usability comparison was supplied; link caretaker feedback actions through [SG-65](https://megaproject-sleepguardian.atlassian.net/browse/SG-65). |
| SMS/mobile notifications | Android app, Capacitor notifications, FCM backend and alarm code exist. | [SG-87](https://megaproject-sleepguardian.atlassian.net/browse/SG-87): app In Review. [SG-86](https://megaproject-sleepguardian.atlassian.net/browse/SG-86): device delivery/recipient tests In Progress. SMS is still future scope. |
| Evidence-based sleep thresholds | Report includes a literature review and current configuration exposes thresholds. | No reproducible paper-to-threshold validation matrix verified; do not call the heuristics clinically validated. |
| More code-based tests | Existing automated suites and Jira QA/test-set records exist. | [SG-73](https://megaproject-sleepguardian.atlassian.net/browse/SG-73): record fresh executions; add multilingual, mobile/push and cloud acceptance coverage. Historical pass rates are not new results. |
| Optimization | No measured before/after runtime benchmark verified. | Profile latency, FPS, CPU/GPU, memory and concurrent streams before claiming optimization. |
| Customer validation | Two organizations visited; site photographs and signed/stamped feedback letter supplied. | Visit [SG-64](https://megaproject-sleepguardian.atlassian.net/browse/SG-64) and testimonial [SG-66](https://megaproject-sleepguardian.atlassian.net/browse/SG-66) achieved. Three-stakeholder target [SG-62](https://megaproject-sleepguardian.atlassian.net/browse/SG-62) and feedback action traceability [SG-65](https://megaproject-sleepguardian.atlassian.net/browse/SG-65) remain open. |
| Cloud architecture | Compose, Dockerfiles, Nginx, production profile, health endpoint and deployment guide exist on `cloud-architecture`. | [SG-85](https://megaproject-sleepguardian.atlassian.net/browse/SG-85): In Review. No deployed environment, production hardening or load-test result verified. |