import base64
import math

MINUTE = 60000
HOUR = 60 * MINUTE
LIMIT = 9 * HOUR
WINDOW = 10 * MINUTE
GAP = 6 * MINUTE
MODES = ("off", "endpoints", "periodic")

SCHEMA = """
CREATE TABLE IF NOT EXISTS shifts(
 id INTEGER PRIMARY KEY, owner INTEGER, start INTEGER, end INTEGER,
 paused INTEGER, breaks INTEGER DEFAULT 0, photo BLOB,
 mode TEXT DEFAULT 'endpoints', checkout BLOB, device TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS one_open ON shifts(owner) WHERE end IS NULL;
CREATE TABLE IF NOT EXISTS points(
 shift INTEGER, timestamp INTEGER, latitude REAL, longitude REAL, accuracy REAL,
 kind TEXT DEFAULT 'legacy', received INTEGER);
CREATE INDEX IF NOT EXISTS by_shift ON points(shift,timestamp);
CREATE TABLE IF NOT EXISTS requests(
 id INTEGER PRIMARY KEY, shift INTEGER, requester INTEGER, asked INTEGER, answered INTEGER);
CREATE TABLE IF NOT EXISTS assignments(
 id INTEGER PRIMARY KEY, employee INTEGER, actor INTEGER, changed INTEGER, mode TEXT, native INTEGER);
"""


def migrate(db):
    additions = {
        "users": {"role": "TEXT DEFAULT 'employee'", "company": "TEXT",
                  "mode": "TEXT DEFAULT 'off'", "native": "INTEGER DEFAULT 0"},
        "shifts": {"mode": "TEXT DEFAULT 'endpoints'", "checkout": "BLOB", "device": "TEXT"},
        "points": {"kind": "TEXT DEFAULT 'legacy'", "received": "INTEGER"}
    }
    for table, fields in additions.items():
        existing = {r[1] for r in db.execute(f"PRAGMA table_info({table})")}
        for field, definition in fields.items():
            if field not in existing:
                db.execute(f"ALTER TABLE {table} ADD COLUMN {field} {definition}")
    db.execute("UPDATE shifts SET paused=NULL WHERE paused IS NOT NULL AND end IS NULL")


def expire(db, now):
    db.execute("UPDATE shifts SET end=start+? WHERE end IS NULL AND start<=?", (LIMIT, now-LIMIT))


def selfie(data):
    raw = data.get("photo")
    photo = base64.b64decode(raw, validate=True) if isinstance(raw, str) else b""
    if not photo.startswith(b"\xff\xd8\xff") or not photo.endswith(b"\xff\xd9"):
        raise ValueError("Take a JPEG selfie")
    return photo


def record(db, shift, now, point, kind, captured=None):
    if not isinstance(point, dict):
        raise ValueError("Location required")
    values = [point.get(k) for k in ("latitude", "longitude", "accuracy")]
    if any(type(v) not in (int, float) or not math.isfinite(v) for v in values):
        raise ValueError("Invalid coordinates")
    lat, lon, accuracy = values
    if abs(lat) > 90 or abs(lon) > 180 or accuracy < 0:
        raise ValueError("Invalid location")
    db.execute("""INSERT INTO points(shift,timestamp,latitude,longitude,accuracy,kind,received)
                  VALUES(?,?,?,?,?,?,?)""", (shift, captured or now, *values, kind, now))


def batch(db, shift, points, now):
    if not isinstance(points, list) or len(points) > LIMIT // WINDOW:
        raise ValueError("Invalid batch")
    times = {r[0] for r in db.execute(
        "SELECT timestamp FROM points WHERE shift=? AND kind='scheduled'", (shift["id"],))}
    accepted = []
    for p in points:
        t = p.get("timestamp") if isinstance(p, dict) else None
        if type(t) is not int or not shift["start"]+GAP <= t <= min(now, shift["end"] or now):
            raise ValueError("Reading outside shift")
        if t not in times:
            slot = (t-shift["start"]) // WINDOW
            if slot >= LIMIT // WINDOW or any(abs(t-other) < GAP or
                    (other-shift["start"]) // WINDOW == slot for other in times):
                raise ValueError("Invalid reading interval")
            record(db, shift["id"], now, p, "scheduled", t)
            times.add(t)
        accepted.append(t)
    return {"accepted": accepted}


def attendance(db, user, action, data, now):
    owner = user["id"]
    current = db.execute("SELECT * FROM shifts WHERE owner=? AND end IS NULL", (owner,)).fetchone()
    device = data.get("device")
    if not isinstance(device, str) or len(device) > 100:
        raise ValueError("Device identifier required")
    if action == "start":
        if current:
            raise ValueError("Already checked in")
        mode = user["mode"]
        if data.get("mode") != mode:
            raise ValueError("Your tracking setting changed. Review it before checking in.")
        if mode == "periodic" and (not device or (user["native"] and data.get("native") is not True)):
            raise ValueError("Use the mobile app for this shift")
        shift = db.execute("INSERT INTO shifts(owner,start,photo,mode,device) VALUES(?,?,?,?,?)",
                           (owner, now, selfie(data), mode, device)).lastrowid
        if mode != "off":
            record(db, shift, now, data.get("point"), "in")
    elif action in ("batch", "answer"):
        row = db.execute("SELECT * FROM shifts WHERE owner=? AND id=?", (owner, data.get("id"))).fetchone()
        if not row or row["mode"] != "periodic" or row["device"] != device:
            raise ValueError("This device cannot send these readings")
        if action == "batch":
            return batch(db, row, data.get("points"), now)
        if row["end"] or not db.execute("""UPDATE requests SET answered=? WHERE shift=? AND id=?
                AND answered IS NULL AND asked>?""", (now, row["id"], data.get("request"), now-MINUTE)).rowcount:
            raise ValueError("Request expired")
        record(db, row["id"], now, data.get("point"), "requested")
        return {"saved": True}
    elif action == "end":
        if not current or current["id"] != data.get("id"):
            raise ValueError("Shift already closed. Check history.")
        if current["mode"] == "periodic" and current["device"] != device:
            raise ValueError("Check out on your original device")
        if current["mode"] != "off":
            record(db, current["id"], now, data.get("point"), "out")
        db.execute("UPDATE shifts SET end=?,checkout=? WHERE id=?", (now, selfie(data), current["id"]))
    elif action != "shifts":
        raise ValueError("Unknown action")

    shifts = [dict(row) for row in db.execute(
        """SELECT id,start,end,breaks,mode,checkout IS NOT NULL AS checkedOut,
           device=? AS here FROM shifts WHERE owner=? ORDER BY id DESC""", (device, owner))]
    for shift in shifts:
        shift["updates"] = [dict(row) for row in db.execute(
            """SELECT timestamp,latitude,longitude,accuracy,kind FROM points
               WHERE shift=? ORDER BY timestamp""", (shift["id"],))]
        if not shift["end"] and shift["here"] and shift["mode"] == "periodic":
            pending = db.execute("""SELECT r.id,u.name FROM requests r JOIN users u ON u.id=r.requester
                WHERE shift=? AND answered IS NULL AND asked>?""", (shift["id"], now-MINUTE)).fetchone()
            if pending:
                shift["request"] = dict(pending)
    return {"shifts": shifts, "now": now, "mode": user["mode"], "native": bool(user["native"])}
