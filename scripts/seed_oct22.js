// ─────────────────────────────────────────────────────────────
//  Sleep Guardian — Seed script for Oct 22, 2026
//  Run with:  mongosh "mongodb://localhost:27017/sleepguardian" seed_oct22.js
//  (Adjust the connection string if your DB name / host differs)
// ─────────────────────────────────────────────────────────────

const DATE        = "2026-10-22";
const TZ_OFFSET   = 5.5 * 3600 * 1000;   // IST = UTC+5:30 in ms

// ── Helper: IST datetime string → UTC ISODate ──
function ist(isoLocal) {
  return new Date(new Date(isoLocal).getTime() - TZ_OFFSET);
}

// ─────────────────────────────────────────────────────────────
//  STEP 1 — Resolve person IDs
// ─────────────────────────────────────────────────────────────
const persons = db.persons.find({}, { _id: 1, name: 1 }).toArray();
if (persons.length === 0) {
  print("❌  No persons found. Make sure the DB name is correct.");
  quit(1);
}

print(`\n✅  Found ${persons.length} person(s):`);
persons.forEach((p, i) => print(`   [${i}] ${p._id} — ${p.name}`));

// ─────────────────────────────────────────────────────────────
//  STEP 2 — Demo profiles (matches demoResidents.js logic)
//  Profile index = last char code of personId % 2
// ─────────────────────────────────────────────────────────────
const PROFILES = [
  {
    // Profile A  (index 0)
    sleepStartIST : "2026-10-22T22:10:00",
    wakeTimeIST   : "2026-10-23T05:33:00",
    durationSecs  : 26594,
    durationMins  : 443,
    interruptions : 2,
    movementAvg   : 0.021,
    efficiencyPct : 92.4,
    // 14 movement events spread across the session (minutes offset from sleep start)
    movOffsets    : [15,42,78,112,155,198,240,285,320,365,410,450,490,530],
    movScores     : [0.018,0.025,0.019,0.022,0.015,0.028,0.021,0.024,0.017,0.023,0.019,0.026,0.020,0.018],
  },
  {
    // Profile B  (index 1)
    sleepStartIST : "2026-10-22T23:15:00",
    wakeTimeIST   : "2026-10-23T06:03:00",
    durationSecs  : 24512,
    durationMins  : 408,
    interruptions : 1,
    movementAvg   : 0.018,
    efficiencyPct : 89.1,
    movOffsets    : [22,58,105,165,222,290,345,405,460,510,560],
    movScores     : [0.016,0.021,0.017,0.020,0.015,0.019,0.022,0.018,0.016,0.020,0.017],
  },
];

function profileFor(personId) {
  const code = personId.charCodeAt(personId.length - 1);
  return PROFILES[code % 2];
}

// ─────────────────────────────────────────────────────────────
//  STEP 3 — Insert data for each person
// ─────────────────────────────────────────────────────────────
const now = new Date();

persons.forEach(person => {
  const pid  = person._id.toString();
  const prof = profileFor(pid);

  const sleepStart = ist(prof.sleepStartIST);
  const wakeTime   = ist(prof.wakeTimeIST);

  // ── 3a: Upsert sleep session ──────────────────────────────
  const existingSession = db.sleep_sessions.findOne({ personId: pid, sleepStart: sleepStart });
  let sessionId;

  if (existingSession) {
    sessionId = existingSession._id.toString();
    print(`\n⚠️   Session already exists for ${person.name} on ${DATE} — skipping session insert.`);
  } else {
    sessionId = new ObjectId().toString();
    db.sleep_sessions.insertOne({
      _id            : sessionId,
      personId       : pid,
      cameraId       : null,
      sleepStart     : sleepStart,
      wakeTime       : wakeTime,
      durationSeconds: NumberLong(prof.durationSecs),
      status         : "COMPLETED",
      interruptionCount: prof.interruptions,
      sourceEventId  : null,
      wakeEventId    : null,
      createdAt      : sleepStart,
      updatedAt      : wakeTime,
    });
    print(`\n✅  Inserted sleep session for ${person.name}  (${sleepStart.toISOString()} → ${wakeTime.toISOString()})`);
  }

  // ── 3b: Insert movement logs ──────────────────────────────
  const existingMov = db.movement_logs.findOne({ personId: pid, sleepSessionId: sessionId });
  if (existingMov) {
    print(`⚠️   Movement logs already exist for session ${sessionId} — skipping.`);
  } else {
    const movDocs = prof.movOffsets.map((minOffset, i) => ({
      _id            : new ObjectId().toString(),
      eventId        : `seed-oct22-${pid.slice(-4)}-${i}`,
      personId       : pid,
      cameraId       : null,
      sleepSessionId : sessionId,
      timestamp      : new Date(sleepStart.getTime() + minOffset * 60000),
      movementScore  : prof.movScores[i],
      movementType   : "MINOR",
      durationSeconds: 2.0 + (i % 3) * 0.5,
      createdAt      : now,
    }));
    db.movement_logs.insertMany(movDocs);
    print(`✅  Inserted ${movDocs.length} movement logs for ${person.name}`);
  }

  // ── 3c: Upsert daily_report ───────────────────────────────
  const existing = db.daily_reports.findOne({ personId: pid, date: DATE });
  if (existing) {
    db.daily_reports.updateOne(
      { _id: existing._id },
      { $set: {
          durationMinutes : NumberLong(prof.durationMins),
          interruptions   : NumberLong(prof.interruptions),
          movementAvg     : prof.movementAvg,
          efficiencyPct   : prof.efficiencyPct,
          updatedAt       : now,
      }}
    );
    print(`✅  Updated daily_report for ${person.name} on ${DATE}`);
  } else {
    db.daily_reports.insertOne({
      personId       : pid,
      date           : DATE,
      durationMinutes: NumberLong(prof.durationMins),
      interruptions  : NumberLong(prof.interruptions),
      movementAvg    : prof.movementAvg,
      efficiencyPct  : prof.efficiencyPct,
      createdAt      : now,
      updatedAt      : now,
    });
    print(`✅  Inserted daily_report for ${person.name} on ${DATE}`);
  }
});

// ─────────────────────────────────────────────────────────────
//  STEP 4 — Verify
// ─────────────────────────────────────────────────────────────
print("\n── Verification ────────────────────────────────────────");
const reports = db.daily_reports.find({ date: DATE }).toArray();
print(`daily_reports for ${DATE}: ${reports.length} document(s)`);
reports.forEach(r => {
  const name = db.persons.findOne({ _id: r.personId }, { name: 1 })?.name || r.personId;
  print(`  ${name}: ${r.durationMinutes} min sleep, ${r.interruptions} interruptions, ${r.efficiencyPct}% efficiency`);
});

print("\n✅  Done. Navigate to /reports → Individual → Daily → select Oct 22 to verify.");
