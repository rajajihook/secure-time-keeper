"""Local operator tool. Confirm identities before linking accounts."""
import argparse
import sqlite3

from server.app import DATABASE, init

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("email")
    parser.add_argument("company")
    parser.add_argument("role", choices=["employee", "admin", "superadmin"])
    args = parser.parse_args()
    init()
    with sqlite3.connect(DATABASE) as db:
        changed = db.execute("""UPDATE users SET company=?,role=? WHERE email=? AND company IS NULL
                             AND id NOT IN (SELECT owner FROM shifts WHERE end IS NULL)""",
                             (args.company.strip(), args.role, args.email.strip().lower()))
        if not changed.rowcount or not args.company.strip():
            raise SystemExit("Use an existing, unassigned account with no open shift and a company name.")
