from server.attendance import MINUTE, MODES


def team(db, user, action, data, now):
    if user["role"] not in ("admin", "superadmin") or not user["company"]:
        raise ValueError("Administrator access required")
    company = user["company"]
    if action != "team":
        target = data.get("employee")
        if not db.execute("SELECT id FROM users WHERE company=? AND id=? AND role='employee'",
                          (company, target)).fetchone():
            raise ValueError("Employee unavailable")
        if action == "assign":
            mode = data.get("mode")
            if mode not in MODES:
                raise ValueError("Unknown setting")
            native = int(mode == "periodic" and data.get("native") is True)
            db.execute("UPDATE users SET mode=?,native=? WHERE id=?", (mode, native, target))
            db.execute("INSERT INTO assignments(employee,actor,changed,mode,native) VALUES(?,?,?,?,?)",
                       (target, user["id"], now, mode, native))
        elif action == "locate":
            shift = db.execute("""SELECT id FROM shifts WHERE owner=? AND mode='periodic'
                                  AND end IS NULL""", (target,)).fetchone()
            if not shift:
                raise ValueError("Only available during a periodic shift")
            if db.execute("SELECT id FROM requests WHERE shift=? AND asked>?",
                          (shift["id"], now-MINUTE)).fetchone():
                raise ValueError("Please wait one minute between requests")
            db.execute("INSERT INTO requests(shift,requester,asked) VALUES(?,?,?)",
                       (shift["id"], user["id"], now))
    members = []
    for employee in db.execute("""SELECT id,name,email,mode,native FROM users
                              WHERE company=? AND role='employee' ORDER BY name""", (company,)):
        member = dict(employee)
        shift = db.execute("""SELECT id,start,end,mode,checkout IS NOT NULL AS checkedOut FROM shifts
                              WHERE owner=? ORDER BY id DESC LIMIT 1""", (member["id"],)).fetchone()
        if shift:
            member["shift"] = dict(shift)
            if shift["mode"] != "off":
                last = db.execute("""SELECT timestamp,latitude,longitude,accuracy,kind FROM points
                                  WHERE shift=? ORDER BY timestamp DESC,rowid DESC LIMIT 1""",
                                  (shift["id"],)).fetchone()
                if last:
                    member["last"] = dict(last)
            if shift["mode"] == "periodic" and not shift["end"]:
                request = db.execute("""SELECT asked,answered FROM requests WHERE shift=?
                                       ORDER BY id DESC LIMIT 1""", (shift["id"],)).fetchone()
                if request:
                    member["status"] = ("Received" if request["answered"] else
                                        "Waiting" if request["asked"] > now-MINUTE else "No response")
        members.append(member)
    return {"members": members, "company": company}
