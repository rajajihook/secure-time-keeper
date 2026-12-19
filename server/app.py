import hashlib
import json
import os
import re
import secrets
import sqlite3
import time
from contextlib import closing
from http.cookies import SimpleCookie
from pathlib import Path
from wsgiref.simple_server import make_server

from server.attendance import attendance, SCHEMA, migrate, expire
from server.team import team

DATABASE = Path(os.getenv("ATTENDIFY_DB", Path.home() / ".attendify" / "attendance.db"))
AUTH = """
CREATE TABLE IF NOT EXISTS users(
 id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE, salt BLOB, password BLOB);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, owner INTEGER, expires INTEGER);
"""


def init():
    DATABASE.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(DATABASE)) as db:
        db.executescript(AUTH + SCHEMA)
        migrate(db)
        db.commit()


def dispatch(db, action, data, token, headers):
    now = int(time.time() * 1000)
    if action in ("signup", "login"):
        if not all(isinstance(data.get(k, ""), str) for k in ("email", "name", "password")):
            raise ValueError("Invalid account details")
        email = data.get("email", "").strip().lower()
        name = data.get("name", "").strip()
        password = data.get("password", "")
        if len(email) > 254 or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
            raise ValueError("Enter a valid email")
        if not 12 <= len(password) <= 256:
            raise ValueError("Use 12–256 characters for your password")
        user = db.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
        salt = user["salt"] if user else secrets.token_bytes(16)
        digest = hashlib.scrypt(password.encode(), salt=salt, n=32768, r=8, p=3, maxmem=67108864)
        if action == "signup":
            if user or not 1 <= len(name) <= 80:
                raise ValueError("Check your name or sign in with your existing email")
            owner = db.execute("INSERT INTO users(name,email,salt,password) VALUES(?,?,?,?)",
                               (name, email, salt, digest)).lastrowid
        else:
            if not user or not secrets.compare_digest(user["password"], digest):
                raise ValueError("Incorrect email or password")
            owner = user["id"]
        token = secrets.token_hex(32)
        db.execute("DELETE FROM sessions WHERE expires<=?", (now,))
        db.execute("INSERT INTO sessions VALUES(?,?,?)", (token, owner, now + 86400000))
        headers.append(("Set-Cookie", f"attend={token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=86400; Secure"))
    if not db.in_transaction:
        db.execute("BEGIN IMMEDIATE")
    expire(db, now)
    if action == "logout":
        if db.execute("""SELECT 1 FROM shifts JOIN sessions USING(owner)
                          WHERE token=? AND expires>? AND end IS NULL""", (token, now)).fetchone():
            raise ValueError("Check out before signing out")
        db.execute("DELETE FROM sessions WHERE token=?", (token,))
        headers.append(("Set-Cookie", "attend=; Max-Age=0; Path=/api; HttpOnly; SameSite=Strict; Secure"))
        return None
    user = db.execute("""SELECT id,name,email,role,company,mode,native FROM users JOIN sessions ON owner=id
                         WHERE token=? AND expires>?""", (token, now)).fetchone()
    if action in ("me", "signup", "login"):
        return dict(user) if user else None
    if not user:
        raise PermissionError()
    if data.get("owner") != user["id"]:
        raise ValueError("Account changed. Reload this page.")
    if action in ("team", "assign", "locate"):
        return team(db, user, action, data, now)
    return attendance(db, user, action, data, now)


def app(env, respond):
    headers = [("Content-Type", "application/json"), ("Cache-Control", "no-store")]
    status = "200 OK"
    try:
        size = int(env.get("CONTENT_LENGTH") or 0)
        if (env["REQUEST_METHOD"] != "POST" or env.get("CONTENT_TYPE") != "application/json"
                or not 0 < size <= 3000000):
            raise ValueError("Expected JSON under 3 MB")
        data = json.loads(env["wsgi.input"].read(size))
        if not isinstance(data, dict):
            raise ValueError("Invalid request")
        cookie = SimpleCookie(env.get("HTTP_COOKIE", "")).get("attend")
        with closing(sqlite3.connect(DATABASE)) as db, db:
            db.row_factory = sqlite3.Row
            result = dispatch(db, env["PATH_INFO"].removeprefix("/api/"), data,
                              cookie.value if cookie else "", headers)
    except PermissionError:
        status, result = "401 Unauthorized", {"error": "Please sign in again"}
    except (ValueError, OverflowError, sqlite3.IntegrityError) as exc:
        status, result = "400 Bad Request", {"error": str(exc)}
    respond(status, headers)
    return [json.dumps(result).encode()]


if __name__ == "__main__":
    init()
    make_server("127.0.0.1", 8787, app).serve_forever()
