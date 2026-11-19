# Cloud Architecture and Deployment Readiness

## Current Report-Accepted Scope

Cloud Docker/Compose/configuration foundation [SG-85](https://megaproject-sleepguardian.atlassian.net/browse/SG-85) is Done on B.Tech report/owner acceptance. The production/runtime criteria below remain open under [SG-91](https://megaproject-sleepguardian.atlassian.net/browse/SG-91), with extension tests [SG-89](https://megaproject-sleepguardian.atlassian.net/browse/SG-89) Not executed. Earlier In Review labels or pending mobile-baseline delivery references below are historical where superseded. No actual deployment is claimed. See [Report Delivery Baseline](../project-management/REPORT_DELIVERY_BASELINE_2026_11_19.md).

**Reviewed:** 2026-11-19. **Jira:** [SG-85](https://megaproject-sleepguardian.atlassian.net/browse/SG-85), In Review.

## Branch Scope

[main at 3114fbb](https://github.com/sanskar0609/sleep-guardian/tree/3114fbb) and [cloud-architecture at 3662388](https://github.com/sanskar0609/sleep-guardian/tree/3662388) were fetched separately. Cloud changes are not merged into the default branch. The branch is available in the sibling `sleep-guardian-cloud-review/` review worktree; the original checkout and user edits were preserved.

## Architecture

```text
CCTV / recorded video -> FastAPI AI -> Spring Boot API -> MongoDB
                            ^               |
                            |               +-> Firebase FCM -> Android client
                            +---------------+<- React web / Android REST clients

Container proposal: MongoDB + AI + backend + React/Nginx
External requirements: private camera connectivity, secrets, TLS, Firebase setup
```

## Implemented Artifacts

| Artifact | Repository evidence | Meaning |
|---|---|---|
| Four-service orchestration | [docker-compose.yml](https://github.com/sanskar0609/sleep-guardian/blob/3662388/docker-compose.yml) | MongoDB 7, FastAPI, backend and frontend services with shared network; proposed startup topology, not availability evidence |
| Container builds | AI, backend and frontend Dockerfiles and dockerignore files | Build definitions present; builds were not executed as part of this audit |
| Frontend routing/config | Nginx SPA fallback, Vite environment URLs, build:prod scripts | Branch removes several localhost assumptions; production endpoints still require configuration |
| Backend production configuration | application-prod.properties, configurable CORS and health controller | Deployment controls and health code present; production secret validity and health unverified |
| AI event routing | Configurable backend URL/key and CORS | Supports container/service addressing; camera access and inference depend on runtime |
| Deployment documentation | [CLOUD_DEPLOYMENT_GUIDE.md](https://github.com/sanskar0609/sleep-guardian/blob/3662388/CLOUD_DEPLOYMENT_GUIDE.md) | Provider/deployment instructions; example URLs and capacity suggestions are not measured deployments |

## Required Before Deployment Approval

- Build images, start services in an isolated environment, verify model weights and health checks, and capture logs with secrets redacted.
- Remove development secret fallbacks, externalize/rotate SMTP and Firebase credentials, and verify shared AI/backend key consistency. Track SMTP work under [SG-83](https://megaproject-sleepguardian.atlassian.net/browse/SG-83).
- Restrict CORS and database exposure. The reviewed Compose file publishes MongoDB port 27017 and uses wildcard origins; it is not a hardened public-internet configuration.
- Establish HTTPS, authenticated camera connectivity/private networking, backups and recovery, retention/privacy controls and monitoring.
- Verify Android FCM delivery, recipient routing, foreground/background behavior and acknowledgement with a real device ([SG-86](https://megaproject-sleepguardian.atlassian.net/browse/SG-86)).
- Measure FPS, event latency, CPU/GPU/memory use and concurrent streams. Do not present guide estimates as benchmark results.

## Verification Boundary

No live cloud host, public deployment URL, container build, service startup, GPU load test, or third-party secret rotation is claimed by this review. A report's AWS diagram is a proposed topology, not provisioned AWS infrastructure. Local CPU development remains separate from camera-side/edge inference research.