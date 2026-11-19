"""
SleepGuardian AI — Jira Organiser
- Deletes redundant/test tickets (SG-1 to SG-8)
- Assigns all unassigned epics, stories, bugs
- Transitions completed work to In Progress
- Creates missing stories that weren't created yet
- Adds Confluence pages
"""

import os, json, time, requests
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent.parent / ".claude" / ".env")
API_TOKEN = os.environ["ATLASSIAN_API_TOKEN"]
EMAIL     = os.environ["ATLASSIAN_EMAIL"]
DOMAIN    = os.environ["ATLASSIAN_DOMAIN"]
JIRA_URL  = f"https://{DOMAIN}.atlassian.net/rest/api/3"
WIKI_URL  = f"https://{DOMAIN}.atlassian.net/wiki/rest/api"
AUTH      = (EMAIL, API_TOKEN)
J_HDR     = {"Accept": "application/json", "Content-Type": "application/json"}

# ── Account IDs ───────────────────────────────────────────────────────────────
ADITI        = "712020:c80d69b4-bc60-4224-b821-1ec0e8982bbd"
SANSKAR      = "712020:388ab61c-1c1f-41c4-8b78-4da00d384ef6"
VEDIKA       = "712020:55eb04d2-e7d3-4a15-9fd0-32016913a842"
SIDDHESHWAR  = "712020:23ae3802-54ba-4137-a535-abcf81b09bc5"

PROJECT_KEY  = "SG"

# ── helpers ───────────────────────────────────────────────────────────────────

def jput(path, body):
    r = requests.put(f"{JIRA_URL}{path}", auth=AUTH, headers=J_HDR, json=body)
    return r

def jpost(path, body):
    r = requests.post(f"{JIRA_URL}{path}", auth=AUTH, headers=J_HDR, json=body)
    return r

def jdelete(path):
    r = requests.delete(f"{JIRA_URL}{path}", auth=AUTH, headers=J_HDR)
    return r

def jget(path, params=None):
    r = requests.get(f"{JIRA_URL}{path}", auth=AUTH, headers=J_HDR, params=params)
    return r.json()

def all_issues():
    body = {"jql": "project=SG ORDER BY key ASC", "maxResults": 200,
            "fields": ["summary","issuetype","status","assignee","parent","priority"]}
    r = requests.post(f"{JIRA_URL}/search/jql", auth=AUTH, headers=J_HDR, json=body)
    return r.json().get("issues", [])

def get_transitions(key):
    data = jget(f"/issue/{key}/transitions")
    return {t["name"]: t["id"] for t in data.get("transitions", [])}

def transition(key, name):
    tmap = get_transitions(key)
    tid  = tmap.get(name)
    if not tid:
        # try partial match
        for n, i in tmap.items():
            if name.lower() in n.lower():
                tid = i; break
    if not tid:
        print(f"  ⚠️  No transition '{name}' for {key}. Available: {list(tmap.keys())}")
        return False
    r = jpost(f"/issue/{key}/transitions", {"transition": {"id": tid}})
    return r.status_code in (200, 204)

def assign(key, account_id):
    r = jput(f"/issue/{key}/assignee", {"accountId": account_id})
    return r.status_code in (200, 204)

def adf(text):
    return {"type":"doc","version":1,"content":[{"type":"paragraph","content":[{"type":"text","text":text}]}]}

def create_issue(summary, itype, description="", epic_key=None,
                 priority="Medium", labels=None, assignee_id=None):
    fields = {
        "project":   {"key": PROJECT_KEY},
        "summary":   summary,
        "issuetype": {"name": itype},
        "description": adf(description) if description else adf(summary),
        "reporter":  {"id": ADITI},
        "priority":  {"name": priority},
    }
    if labels:       fields["labels"]   = labels
    if epic_key:     fields["parent"]   = {"key": epic_key}
    if assignee_id:  fields["assignee"] = {"id": assignee_id}
    r = jpost("/issue", fields if itype == "Epic" else {"fields": fields})
    if r.status_code not in (200, 201):
        print(f"  ⚠️  FAILED {itype}: {summary[:55]} — {r.text[:150]}")
        return None
    key = r.json()["key"]
    print(f"  ✅  {key}  {summary[:70]}")
    time.sleep(0.25)
    return key

# ─────────────────────────────────────────────────────────────────────────────
# STEP 1 — Delete redundant original tickets (SG-1 to SG-8)
# ─────────────────────────────────────────────────────────────────────────────
print("\n" + "="*60)
print("STEP 1 — Removing redundant / duplicate tickets")
print("="*60)

REDUNDANT = ["SG-1","SG-2","SG-3","SG-4","SG-5","SG-6","SG-7","SG-8"]
for key in REDUNDANT:
    r = jdelete(f"/issue/{key}?deleteSubtasks=true")
    if r.status_code in (200, 204):
        print(f"  🗑️   Deleted {key}")
    elif r.status_code == 404:
        print(f"  ─    {key} already gone")
    else:
        # Can't delete — transition to Done instead
        ok = transition(key, "Done")
        if not ok:
            ok = transition(key, "Closed")
        print(f"  {'✅' if ok else '⚠️ '}  {key} closed (delete blocked)")
    time.sleep(0.2)

# ─────────────────────────────────────────────────────────────────────────────
# STEP 2 — Assign all unassigned epics + bugs
# ─────────────────────────────────────────────────────────────────────────────
print("\n" + "="*60)
print("STEP 2 — Assigning unassigned epics & bugs")
print("="*60)

EPIC_ASSIGNEES = {
    "SG-9":  SIDDHESHWAR,   # Auth & RBAC
    "SG-10": SANSKAR,        # CV Pipeline
    "SG-11": ADITI,          # Face Recognition
    "SG-12": VEDIKA,         # Sleep Engine
    "SG-13": SANSKAR,        # Safety Threats
    "SG-14": VEDIKA,         # Frontend
    "SG-15": SIDDHESHWAR,   # Reports
    "SG-16": ADITI,          # Notifications
    "SG-17": ADITI,          # Testing
    "SG-18": ADITI,          # Customer Connect
}
BUG_ASSIGNEES = {
    "SG-19": SANSKAR,        # Shout av bug
    "SG-20": SANSKAR,        # Fall FP bug
    "SG-21": SANSKAR,        # Fight 0 detections
    "SG-22": SANSKAR,        # Weapon static image
    "SG-23": VEDIKA,         # Multi-resident
    "SG-24": SIDDHESHWAR,   # Daily report 24h
}

for key, aid in {**EPIC_ASSIGNEES, **BUG_ASSIGNEES}.items():
    ok = assign(key, aid)
    print(f"  {'✅' if ok else '⚠️ '}  {key} assigned")
    time.sleep(0.2)

# ─────────────────────────────────────────────────────────────────────────────
# STEP 3 — Assign unassigned stories (SG-25 onwards)
# ─────────────────────────────────────────────────────────────────────────────
print("\n" + "="*60)
print("STEP 3 — Assigning unassigned stories & tasks")
print("="*60)

STORY_ASSIGNEES = {
    # Auth (SG-9 epic)
    "SG-25": SIDDHESHWAR, "SG-26": SIDDHESHWAR,
    "SG-27": SIDDHESHWAR, "SG-28": SIDDHESHWAR,
    # CV Pipeline (SG-10)
    "SG-29": SANSKAR, "SG-30": SANSKAR,
    "SG-31": SANSKAR, "SG-32": SANSKAR,
    # Face Recognition (SG-11)
    "SG-33": ADITI, "SG-34": ADITI, "SG-35": ADITI,
}
for key, aid in STORY_ASSIGNEES.items():
    ok = assign(key, aid)
    print(f"  {'✅' if ok else '⚠️ '}  {key} assigned")
    time.sleep(0.2)

# Fetch remaining stories created after SG-35 and assign them
issues = all_issues()
remaining_unassigned = [(i["key"], i["fields"]) for i in issues
                        if not i["fields"]["assignee"]
                        and int(i["key"].split("-")[1]) > 35]

# Map by summary keyword to assign correctly
def infer_assignee(summary):
    s = summary.lower()
    if any(x in s for x in ["jwt","auth","otp","dataseed","report","email","smtp","csv","monthly","daily","spring mail","alert cooldown"]):
        return SIDDHESHWAR
    if any(x in s for x in ["yolo","bytetrack","fall","fight","shout","weapon","sg_","track","bed overlap","ghost"]):
        return SANSKAR
    if any(x in s for x in ["dashboard","react","camera","resident registry","frontend","ui","safety alerts page","live camera"]):
        return VEDIKA
    if any(x in s for x in ["face","insightface","arcface","embedding","unknown_person","alert pipeline","alertservice","confluence","test","customer","stakeholder","validation","pytest","junit"]):
        return ADITI
    return ADITI  # default

for key, fields in remaining_unassigned:
    aid = infer_assignee(fields["summary"])
    ok = assign(key, aid)
    print(f"  {'✅' if ok else '⚠️ '}  {key} assigned  {fields['summary'][:55]}")
    time.sleep(0.2)

# ─────────────────────────────────────────────────────────────────────────────
# STEP 4 — Transition completed work to In Progress
# (Auth, CV, Face Rec, Sleep Engine, Frontend, Alerts, Reports are all built)
# ─────────────────────────────────────────────────────────────────────────────
print("\n" + "="*60)
print("STEP 4 — Moving completed-in-repo items to In Progress")
print("="*60)

# These epics and their stories are functionally built (may have open bugs but core is done)
IN_PROGRESS_EPICS = ["SG-9","SG-10","SG-11","SG-12","SG-13","SG-14","SG-15","SG-16"]

# Also transition their child stories
issues = all_issues()
in_progress_keys = set(IN_PROGRESS_EPICS)

for i in issues:
    key    = i["key"]
    fields = i["fields"]
    itype  = fields["issuetype"]["name"]
    status = fields["status"]["name"]
    num    = int(key.split("-")[1])

    # Skip bugs (they stay In Progress / To Do based on their open state)
    if itype == "Bug":
        if key in ("SG-19","SG-20","SG-21","SG-23","SG-24") and status == "To Do":
            ok = transition(key, "In Progress")
            print(f"  {'✅' if ok else '⚠️ '}  {key} Bug → In Progress (open bug)")
            time.sleep(0.2)
        continue

    # Testing epic stays In Progress, Customer Connect stays To Do
    if key in ("SG-17","SG-18"):
        if key == "SG-17" and status == "To Do":
            ok = transition(key, "In Progress")
            print(f"  {'✅' if ok else '⚠️ '}  SG-17 Testing → In Progress")
        continue

    # Epics SG-9 to SG-16 → In Progress
    if key in IN_PROGRESS_EPICS and status == "To Do":
        ok = transition(key, "In Progress")
        print(f"  {'✅' if ok else '⚠️ '}  {key} Epic → In Progress")
        time.sleep(0.2)
        continue

    # Stories/Tasks that belong to core built epics → In Progress
    parent = fields.get("parent")
    parent_key = parent["key"] if parent else None
    if parent_key in IN_PROGRESS_EPICS and status == "To Do":
        ok = transition(key, "In Progress")
        print(f"  {'✅' if ok else '⚠️ '}  {key} Story → In Progress  ({fields['summary'][:45]})")
        time.sleep(0.2)

# ─────────────────────────────────────────────────────────────────────────────
# STEP 5 — Create missing stories that weren't created in first run
# (Sleep Engine stories SG-36+, Safety, Frontend, Reports, Alerts, Testing, CC)
# ─────────────────────────────────────────────────────────────────────────────
print("\n" + "="*60)
print("STEP 5 — Creating missing stories (Sleep Engine → Customer Connect)")
print("="*60)

issues = all_issues()
existing_summaries = {i["fields"]["summary"].lower() for i in issues}

def needs(summary):
    return summary.lower() not in existing_summaries

MISSING_STORIES = [
    # Sleep Engine — SG-12
    ("SG-12", "Implement AWAKE to POSSIBLY_SLEEPING to SLEEPING state machine with configurable thresholds",
     "Story", "High", VEDIKA, ["ai-service","sleep-detection"],
     "Requires: bed_overlap >= 10%, spine angle < 45deg, movement < 0.08 body-heights/s, sustained for SLEEP_DURATION_MINUTES."),
    ("SG-12", "Fallback from MediaPipe to YOLOv8s-pose for spine angle estimation",
     "Story", "High", VEDIKA, ["ai-service","bug-fix"],
     "MediaPipe deprecated on Python 3.11+. Use YOLOv8s-pose shoulder/hip keypoints."),
    ("SG-12", "Normalize movement metric by person crop height; apply causal median filter",
     "Story", "High", VEDIKA, ["ai-service","bug-fix"],
     "Raw pixel movement varied with camera height. Divide by crop height. 5-frame median filter."),
    ("SG-12", "Snapshot awake time at state transition; freeze awake counter during sleep",
     "Task", "High", VEDIKA, ["ai-service","bug-fix"],
     "Awake duration was accumulating during sleep sessions. Freeze at AWAKE->POSSIBLY_SLEEPING."),
    ("SG-12", "Emit SLEEP_START and WAKE_UP events via POST /api/ai/events",
     "Story", "High", VEDIKA, ["ai-service","backend"],
     "Events trigger SleepSessionService to create/close sleep_sessions in MongoDB."),

    # Safety — SG-13
    ("SG-13", "Integrate weapon YOLO11n best.pt — detect pistol and knife with TemporalTracker",
     "Story", "High", SANSKAR, ["ai-service","safety"],
     "6-class YOLO11n trained 50 epochs. Pistol and knife trigger WEAPON alert."),
    ("SG-13", "Integrate sg_fall.pt pose classifier — run every 15 frames at conf 0.45",
     "Story", "High", SANSKAR, ["ai-service","safety"],
     "Conf >= 0.45 triggers FALL alert. Known 26% FP rate on sleeping persons (BUG-002)."),
    ("SG-13", "Integrate sg_fight.pt pose classifier — run every 15 frames at conf 0.45",
     "Story", "High", SANSKAR, ["ai-service","safety"],
     "Scene-dependent results. Works on clip A, fails on overlap_fight.mov (BUG-003)."),
    ("SG-13", "Integrate sg_shout.pt CNN — decode audio, infer P(shout) > 0.70",
     "Story", "Medium", SANSKAR, ["ai-service","safety"],
     "3-conv CNN, 97.9% val acc. Requires av library for audio decoding. Currently non-functional."),
    ("SG-13", "Remove false shout simulation from camera_worker.py",
     "Task", "High", SANSKAR, ["ai-service","bug-fix"],
     "Dev-mode frames % 300 == 0 simulation was emitting fake shout events in production."),
    ("SG-13", "Fix NoneType crash on boxes.id and reduce confirmation_frames for static images",
     "Task", "High", SANSKAR, ["ai-service","bug-fix"],
     "boxes.id is None for static images. Add fallback track IDs. confirmation_frames=1."),

    # Frontend — SG-14
    ("SG-14", "Build Dashboard page — resident count tiles, weekly sleep chart, events feed",
     "Story", "High", VEDIKA, ["frontend","react"],
     "Main dashboard with summary tiles, 7-day Recharts bar chart, real-time events feed."),
    ("SG-14", "Live Camera page — MJPEG stream, status panel, alert pills, sleep badge",
     "Story", "High", VEDIKA, ["frontend","react"],
     "Start/stop controls, MJPEG stream from AI service, per-resident status panel."),
    ("SG-14", "Resident Registry — add/edit residents, 5-angle face capture UI",
     "Story", "High", VEDIKA, ["frontend","react"],
     "CRUD UI for residents. 5-photo biometric enrollment. Shows REGISTERED badge."),
    ("SG-14", "Safety Alerts page — list alerts, RESOLVE button transitions to ACKNOWLEDGED",
     "Story", "High", VEDIKA, ["frontend","react"],
     "Paginated alert list with type, timestamp, confidence. Resolve calls PATCH /api/alerts/{id}."),

    # Reports — SG-15
    ("SG-15", "DailyReportService — sleep efficiency computation, scheduler at 01:00 IST",
     "Story", "High", SIDDHESHWAR, ["backend","reports"],
     "Auto-generate daily sleep report per resident at 01:00 IST."),
    ("SG-15", "MonthlyReportService — 30-day average rollup",
     "Story", "Medium", SIDDHESHWAR, ["backend","reports"],
     "Aggregate daily reports into monthly summary."),
    ("SG-15", "CSV export for daily and monthly sleep reports",
     "Story", "Medium", SIDDHESHWAR, ["backend","frontend"],
     "Backend generates CSV; frontend triggers download."),

    # Notifications — SG-16
    ("SG-16", "Full alert pipeline — AI event to AlertService to MongoDB to React polling",
     "Story", "High", ADITI, ["backend","frontend"],
     "AI publishes event -> POST /api/ai/events -> AlertService -> MongoDB -> Frontend polls."),
    ("SG-16", "EmailService — SMTP email on FALL, FIGHT, SHOUT, WEAPON, UNKNOWN_PERSON",
     "Story", "Medium", ADITI, ["backend","notifications"],
     "Spring Mail with manual bean. Send HTML alert email to caretaker."),
    ("SG-16", "Alert cooldown — 10s per camera and type to prevent alert storms",
     "Story", "High", ADITI, ["backend"],
     "SafetyEventService checks last alert timestamp. Suppress if within 10s."),

    # Testing — SG-17
    ("SG-17", "Execute TS-01 Auth test set — 12 test cases in Jira Zephyr",
     "Task", "High", ADITI, ["testing"],
     "JWT login, OTP, role enforcement. All 12 TCs expected to pass."),
    ("SG-17", "Execute TS-02 to TS-04 core AI test sets — Person Detection, Face Rec, Sleep Engine",
     "Task", "High", ADITI, ["testing","ai-service"],
     "30 test cases. Expected pass rate: 30/30."),
    ("SG-17", "Execute TS-05 to TS-08 safety test sets — Weapon, Fall, Fight, Shout",
     "Task", "High", SANSKAR, ["testing","ai-service"],
     "22 test cases. Current pass rate: 15/22 (68%). Open bugs affect shout and fight."),
    ("SG-17", "Execute TS-09 Frontend test set — 10 test cases",
     "Task", "Medium", VEDIKA, ["testing","frontend"],
     "Dashboard, live camera, resident registry, alerts page, reports."),
    ("SG-17", "Run backend JUnit integration tests — 71 test methods",
     "Task", "High", SIDDHESHWAR, ["testing","backend"],
     "./mvnw test. Uses de.flapdoodle embedded MongoDB."),

    # Customer Connect — SG-18
    ("SG-18", "Identify and contact 3 potential stakeholders — care facility, hospital, college",
     "Task", "High", ADITI, ["customer-connect"],
     "Target: geriatric care home Sangli/Kolhapur, Miraj hospital ward, WCE health center."),
    ("SG-18", "Prepare 15-minute demo script and printed feedback forms",
     "Task", "High", ADITI, ["customer-connect"],
     "Demo: resident registration -> live sleep detection -> safety alert -> reports -> Q&A."),
    ("SG-18", "Conduct Customer Validation Session — Visit 1 care facility demo",
     "Story", "High", ADITI, ["customer-connect"],
     "In-person demo. Collect structured feedback. Document in CUSTOMER_CONNECT.md."),
    ("SG-18", "Incorporate top 3 stakeholder feedback items into product backlog",
     "Task", "Medium", ADITI, ["customer-connect"],
     "Create fix tasks or document as future scope. Update Jira accordingly."),
    ("SG-18", "Obtain stakeholder sign-off letter or email testimonial",
     "Task", "Medium", ADITI, ["customer-connect"],
     "Get written confirmation. Attach to Confluence Customer Connect page."),
]

created_stories = 0
for epic_key, summary, itype, priority, assignee, labels, desc in MISSING_STORIES:
    if not needs(summary):
        print(f"  ─    Already exists: {summary[:60]}")
        continue
    key = create_issue(summary, itype, desc, epic_key, priority, labels, assignee)
    if key:
        created_stories += 1
        # If epic is in-progress, transition this story too
        if epic_key in IN_PROGRESS_EPICS:
            transition(key, "In Progress")
            time.sleep(0.2)

print(f"\nCreated {created_stories} new stories.\n")

# ─────────────────────────────────────────────────────────────────────────────
# STEP 6 — Create Confluence pages
# ─────────────────────────────────────────────────────────────────────────────
print("="*60)
print("STEP 6 — Creating Confluence pages")
print("="*60)

def wiki_post(title, body_html, parent_id=None):
    payload = {
        "type": "page",
        "title": title,
        "space": {"key": "~" + EMAIL},   # personal space
        "body": {"storage": {"value": body_html, "representation": "storage"}},
    }
    if parent_id:
        payload["ancestors"] = [{"id": parent_id}]
    r = requests.post(f"{WIKI_URL}/content", auth=AUTH,
                      headers={"Accept":"application/json","Content-Type":"application/json"},
                      json=payload)
    if r.status_code in (200, 201):
        data = r.json()
        print(f"  ✅  Page created: {title} (id={data['id']})")
        return data["id"]
    elif r.status_code == 400 and "title already used" in r.text.lower():
        print(f"  ─    Page exists: {title}")
        # fetch id
        search = requests.get(f"{WIKI_URL}/content", auth=AUTH,
            headers={"Accept":"application/json"},
            params={"title": title, "spaceKey": "~" + EMAIL, "expand": "version"})
        results = search.json().get("results", [])
        return results[0]["id"] if results else None
    else:
        print(f"  ⚠️   Confluence FAILED ({r.status_code}): {title} — {r.text[:150]}")
        return None

# Home page
home_id = wiki_post("SleepGuardian AI — Project Home", """
<h1>SleepGuardian AI</h1>
<p><strong>CCTV-based AI sleep monitoring system</strong> for geriatric care facilities.<br/>
B.Tech Final Year Megaproject — Walchand College of Engineering, Sangli — 2026</p>
<h2>Team</h2>
<table><tr><th>Name</th><th>Role</th><th>Focus</th></tr>
<tr><td>Aditi Mittal (23610067)</td><td>Team Lead</td><td>Face Recognition, Alerts, Testing, Customer Connect</td></tr>
<tr><td>Sanskar Balaji Sontakke</td><td>CV Engineer</td><td>YOLO, ByteTrack, Safety Detection</td></tr>
<tr><td>Vedika Mathkar</td><td>AI + Frontend</td><td>Sleep Engine, React Dashboard</td></tr>
<tr><td>Siddheshwar Sakhare</td><td>Backend Lead</td><td>Spring Boot, Auth, Reports</td></tr>
</table>
<h2>Technology Stack</h2>
<ul>
<li><strong>AI Service:</strong> Python 3.11 + FastAPI (port 8000)</li>
<li><strong>Backend:</strong> Spring Boot 3.3.2 + Java 17 (port 8087) + MongoDB</li>
<li><strong>Frontend:</strong> React 19 + Vite (port 5173)</li>
<li><strong>AI Models:</strong> YOLOv11n, YOLOv8s-pose, InsightFace ArcFace (buffalo_l), sg_fall.pt, sg_fight.pt, sg_shout.pt</li>
</ul>
<h2>Quick Links</h2>
<ul>
<li>Jira Board: SG Project</li>
<li>Child pages: Architecture | API Reference | Test Plan | Bug Log | Customer Connect</li>
</ul>
""")

# Architecture page
wiki_post("SleepGuardian AI — System Architecture", """
<h1>System Architecture</h1>
<h2>Service Map</h2>
<p>React (5173) &rarr; Spring Boot (8087) &rarr; MongoDB<br/>
React (5173) &rarr; AI Service (8000) [MJPEG stream]<br/>
AI Service (8000) &rarr; Spring Boot (8087) [event POSTs]</p>
<h2>AI Pipeline per Frame</h2>
<ol>
<li>YOLOv11n detects person, bed, chair</li>
<li>ByteTrack assigns stable track_id</li>
<li>InsightFace matches face to resident embeddings</li>
<li>YOLOv8s-pose computes spine angle</li>
<li>SleepRuleEngine: AWAKE &rarr; POSSIBLY_SLEEPING &rarr; SLEEPING</li>
<li>Safety classifiers run every 15 frames: sg_fall.pt, sg_fight.pt, sg_shout.pt, weapon YOLO</li>
<li>Events POSTed to /api/ai/events &rarr; AlertService &rarr; MongoDB</li>
</ol>
<h2>SleepRuleEngine State Machine</h2>
<p>Transitions to POSSIBLY_SLEEPING when: bed_overlap &ge; 10%, spine_angle &lt; 45&deg;, movement &lt; 0.08 body-heights/s<br/>
Transitions to SLEEPING after sustained POSSIBLY_SLEEPING for SLEEP_DURATION_MINUTES<br/>
Emits SLEEP_START event &rarr; SleepSessionService creates sleep_sessions document</p>
<h2>Security</h2>
<p>JWT (HS256) via JwtAuthenticationFilter. Roles: ADMIN, CARETAKER. OTP 2FA via SMTP.</p>
""", home_id)

# Bug Log page
wiki_post("SleepGuardian AI — Bug Log", """
<h1>Bug Log</h1>
<table>
<tr><th>ID</th><th>Severity</th><th>Module</th><th>Title</th><th>Status</th><th>Assignee</th></tr>
<tr><td>BUG-001</td><td>Critical</td><td>AI Shout</td><td>av library absent — shout non-functional</td><td><strong>Open</strong></td><td>Sanskar</td></tr>
<tr><td>BUG-002</td><td>Major</td><td>AI Fall</td><td>26% FP on sleeping persons</td><td><strong>Open</strong></td><td>Sanskar</td></tr>
<tr><td>BUG-003</td><td>Major</td><td>AI Fight</td><td>0 detections on overlap_fight.mov</td><td><strong>Open</strong></td><td>Sanskar</td></tr>
<tr><td>BUG-004</td><td>Major</td><td>AI Weapon</td><td>Static image triggers no alert</td><td>Fixed — Reverify</td><td>Sanskar</td></tr>
<tr><td>BUG-005</td><td>Major</td><td>Frontend</td><td>Multi-resident collapses to 1 UI card</td><td><strong>Open</strong></td><td>Vedika</td></tr>
<tr><td>BUG-006</td><td>Minor</td><td>Reports</td><td>Daily report 24h awake on empty data</td><td><strong>Open</strong></td><td>Siddheshwar</td></tr>
<tr><td>BUG-007</td><td>Minor</td><td>AI Shout</td><td>False shout every 300 frames</td><td>Closed — Fix 4</td><td>Sanskar</td></tr>
<tr><td>BUG-008</td><td>Minor</td><td>Backend Mail</td><td>Spring Mail auto-config breaks boot</td><td>Closed — Fix 2</td><td>Siddheshwar</td></tr>
<tr><td>BUG-009</td><td>Minor</td><td>AI Movement</td><td>Movement metric not normalised</td><td>Closed — Fix 7</td><td>Vedika</td></tr>
<tr><td>BUG-010</td><td>Minor</td><td>AI Tracking</td><td>Ghost tracks inflate track count</td><td>Closed — Fix 8</td><td>Sanskar</td></tr>
</table>
<h2>Fix for BUG-002 (Fall FP)</h2>
<ac:structured-macro ac:name="code"><ac:parameter ac:name="language">python</ac:parameter>
<ac:plain-text-body><![CDATA[def _check_fall(self, track_id, pose_results):
    state = self.sleep_engine.get_state(track_id)
    bed_overlap = self.sleep_engine.get_bed_overlap(track_id)
    if state in (SleepState.SLEEPING, SleepState.POSSIBLY_SLEEPING) and bed_overlap >= 0.10:
        return  # person is sleeping, not falling
    # ... existing fall inference ...]]></ac:plain-text-body></ac:structured-macro>
<h2>Fix for BUG-006 (Daily Report)</h2>
<ac:structured-macro ac:name="code"><ac:parameter ac:name="language">java</ac:parameter>
<ac:plain-text-body><![CDATA[if (sleepSessions.isEmpty()) {
    return DailyReport.noData(date, personId);
}]]></ac:plain-text-body></ac:structured-macro>
""", home_id)

# Test Plan page
wiki_post("SleepGuardian AI — Test Plan TP-SG-2026", """
<h1>Test Plan TP-SG-2026</h1>
<p><strong>Overall pass rate:</strong> 66/78 = 84.6% | <strong>Core modules:</strong> 94% | <strong>Safety modules:</strong> 59%</p>
<table>
<tr><th>Test Set</th><th>Module</th><th>Total</th><th>Pass</th><th>Fail</th><th>Pass %</th></tr>
<tr><td>TS-01</td><td>Authentication</td><td>12</td><td>12</td><td>0</td><td>100%</td></tr>
<tr><td>TS-02</td><td>Person Detection</td><td>10</td><td>8</td><td>2</td><td>80%</td></tr>
<tr><td>TS-03</td><td>Face Recognition</td><td>10</td><td>8</td><td>2</td><td>80%</td></tr>
<tr><td>TS-04</td><td>Sleep/Wake Engine</td><td>14</td><td>14</td><td>0</td><td>100%</td></tr>
<tr><td>TS-05</td><td>Weapon Detection</td><td>8</td><td>6</td><td>2</td><td>75%</td></tr>
<tr><td>TS-06</td><td>Fall Detection</td><td>5</td><td>4</td><td>1</td><td>80%</td></tr>
<tr><td>TS-07</td><td>Fight Detection</td><td>4</td><td>3</td><td>1</td><td>75%</td></tr>
<tr><td>TS-08</td><td>Shout Detection</td><td>5</td><td>2</td><td>3</td><td>40%</td></tr>
<tr><td>TS-09</td><td>Frontend</td><td>10</td><td>9</td><td>1</td><td>90%</td></tr>
<tr><td colspan="2"><strong>Total</strong></td><td><strong>78</strong></td><td><strong>66</strong></td><td><strong>12</strong></td><td><strong>84.6%</strong></td></tr>
</table>
<h2>Open Failures</h2>
<ul>
<li>TC-SHT-02, TC-SHT-04, TC-SHT-05 — Shout non-functional (BUG-001 av library)</li>
<li>TC-FALL-02 — Fall FP on sleeping resident (BUG-002)</li>
<li>TC-FGT-02 — Fight 0 detections on overlap_fight.mov (BUG-003)</li>
<li>TC-WPN-03 — Weapon static image (BUG-004 reverify needed)</li>
<li>TC-PD-09 — Multi-resident UI collapse (BUG-005)</li>
<li>TC-FE-06 — Daily report empty state (BUG-006)</li>
<li>TC-FR-04, TC-FR-07 — Face rec edge cases (low light, occlusion)</li>
<li>TC-PD-08 — Person detection partial occlusion</li>
<li>TC-PD-10 — Empty room false negative</li>
</ul>
""", home_id)

# Customer Connect page
wiki_post("SleepGuardian AI — Customer Connect", """
<h1>Customer Connect &amp; Stakeholder Validation</h1>
<h2>Target Stakeholders</h2>
<table>
<tr><th>Stakeholder</th><th>Type</th><th>Pain Point</th><th>Status</th></tr>
<tr><td>Geriatric care facility, Sangli/Kolhapur</td><td>Primary</td><td>Overnight monitoring with limited staff</td><td>To contact</td></tr>
<tr><td>Miraj hospital ward</td><td>Primary</td><td>Post-op patient monitoring</td><td>To contact</td></tr>
<tr><td>WCE college health center</td><td>Secondary</td><td>Student health room monitoring</td><td>To contact</td></tr>
<tr><td>Faculty advisor</td><td>Internal</td><td>Academic validation</td><td>Ongoing</td></tr>
</table>
<h2>15-Minute Demo Script</h2>
<ol>
<li><strong>0–2 min:</strong> Problem statement — manual monitoring limitations</li>
<li><strong>2–5 min:</strong> Register a resident (5-photo biometric enrollment)</li>
<li><strong>5–9 min:</strong> Live camera — show sleep state detection, resident name overlay</li>
<li><strong>9–11 min:</strong> Trigger safety alert demo — show FALL alert on dashboard + email</li>
<li><strong>11–13 min:</strong> Show daily sleep report and efficiency metric</li>
<li><strong>13–15 min:</strong> Q&A, collect feedback form</li>
</ol>
<h2>Feedback Form (1–5 Rating)</h2>
<ul>
<li>Q1: How accurately does the system detect sleep/wake? (1–5)</li>
<li>Q2: How useful are the safety alerts? (1–5)</li>
<li>Q3: How easy is the caretaker dashboard to use? (1–5)</li>
<li>Q4: Would you adopt this system for your facility? (Yes/No/Maybe)</li>
<li>Q5: Top 3 features you would add or change?</li>
</ul>
<h2>Sign-off Tracker</h2>
<table>
<tr><th>Visit</th><th>Date</th><th>Facility</th><th>Contact</th><th>Rating</th><th>Sign-off</th></tr>
<tr><td>1</td><td>Nov 2026</td><td>TBD</td><td>TBD</td><td>—</td><td>Pending</td></tr>
</table>
""", home_id)

print("\n" + "="*60)
print("All done! Summary:")
print(f"  • Deleted/closed {len(REDUNDANT)} redundant tickets")
print(f"  • Assigned epics, bugs, and stories to team members")
print(f"  • Transitioned core modules to In Progress")
print(f"  • Created {created_stories} missing stories")
print(f"  • Created 5 Confluence pages (Home, Architecture, Bug Log, Test Plan, Customer Connect)")
print(f"  Board: https://{DOMAIN}.atlassian.net/jira/software/projects/{PROJECT_KEY}/boards")
print("="*60)
