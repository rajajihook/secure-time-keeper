import sqlite3
import unittest
from http.cookies import SimpleCookie

from server.app import AUTH, dispatch
from server.attendance import migrate, SCHEMA, MINUTE, HOUR
from unittest.mock import patch


class AttendanceTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.row_factory = sqlite3.Row
        self.db.executescript(AUTH + SCHEMA)
        migrate(self.db)
        for i,role,company in [(1,"employee","A"),(2,"employee","B"),(3,"admin","A"),(4,"superadmin","A")]:
            self.db.execute("INSERT INTO users(id,role,company,mode) VALUES(?,?,?,?)",(i,role,company,"periodic"))
            self.db.execute("INSERT INTO sessions VALUES(?,?,?)",(str(i),i,10**15))
        self.db.commit()
        self.data = {"id": 1, "device":"phone", "mode":"periodic", "photo": "/9j//9k=", "point": {
            "latitude": 20, "longitude": 72, "accuracy": 5}}

    def call(self, action, minutes=0, owner=1, **fields):
        with self.db, patch("server.app.time.time", return_value=1+minutes*60):
            return dispatch(self.db,action,{**self.data,"owner":owner,**fields},str(owner),[])

    def shift(self, action, hours=0, owner=1):
        return self.call(action,hours*60,owner)["shifts"]

    def test_account(self):
        headers = []
        fields = dict(name="Test", email="a@example.test", password="dummy-password-123")
        with self.db:
            user = dispatch(self.db, "signup", fields, "", headers)
        with self.assertRaises(ValueError):
            dispatch(self.db, "login", dict(fields, password="incorrect-password"), "", [])
        with self.db:
            self.assertEqual(user, dispatch(self.db, "login", fields, "", headers))
        token = SimpleCookie(headers[-1][1])["attend"].value
        self.assertEqual(user, dispatch(self.db, "me", {}, token, []))
        dispatch(self.db, "logout", {}, token, [])
        with self.assertRaises(PermissionError):
            dispatch(self.db, "shifts", {"owner": 1}, token, [])

    def test_invalid_location_rolls_back(self):
        self.data["point"]["longitude"] = 190
        with self.assertRaises(ValueError):
            self.shift("start")
        self.assertEqual([], self.shift("shifts"))

    def test_duplicate_and_isolation(self):
        self.shift("start")
        with self.assertRaises(ValueError):
            self.shift("start")
        with self.assertRaises(ValueError):
            self.shift("end", owner=2)
        self.assertEqual([], self.shift("shifts", owner=2))

    def test_no_pause_or_logout(self):
        self.call("start")
        for action in ("pause","resume","logout","point"):
            with self.assertRaises(ValueError):
                self.call(action,1)

    def test_end_requires_selfie_and_location(self):
        self.call("start")
        for fields in (dict(photo=""),dict(point=None),dict(device="other")):
            with self.assertRaises(ValueError):
                self.call("end",1,**fields)
        row=self.call("end",2)["shifts"][0]
        self.assertTrue(row["checkedOut"])
        self.assertEqual([p["kind"] for p in row["updates"]],["in","out"])

    def test_expiry(self):
        self.call("start")
        result=self.shift("shifts",15)[0]
        self.assertEqual(result["end"],1000+9*HOUR)
        self.assertFalse(result["checkedOut"])

    def test_team_scope(self):
        for user in (3,4):
            self.assertEqual([m["id"] for m in self.call("team",owner=user)["members"]],[1])
            with self.assertRaises(ValueError):
                self.call("assign",owner=user,employee=2,mode="off")
        for action in ("team","assign","locate"):
            with self.assertRaises(ValueError):
                self.call(action,employee=1)

    def test_mode_snapshot(self):
        self.call("assign",owner=3,employee=1,mode="off")
        with self.assertRaises(ValueError):
            self.call("start")
        self.call("start",mode="off",point=None)
        self.call("assign",owner=4,employee=1,mode="endpoints")
        with self.assertRaises(ValueError):
            self.call("locate",1,owner=3,employee=1)
        self.assertEqual(self.call("end",2,point=None)["shifts"][0]["updates"],[])
        self.call("start",3,mode="endpoints")
        with self.assertRaises(ValueError):
            self.call("batch",4,id=2,points=[])
        self.assertEqual(len(self.call("end",5,id=2)["shifts"][0]["updates"]),2)

    def test_requests(self):
        self.call("start")
        self.call("locate",1,owner=3,employee=1)
        self.assertEqual(self.call("shifts",1)["shifts"][0]["request"]["id"],1)
        with self.assertRaises(ValueError):
            self.call("locate",1,owner=4,employee=1)
        self.call("answer",1,request=1)
        with self.assertRaises(ValueError):
            self.call("answer",1,request=1)
        self.call("locate",2,owner=3,employee=1)
        with self.assertRaises(ValueError):
            self.call("answer",3,request=2)
        self.call("end",4)
        with self.assertRaises(ValueError):
            self.call("locate",5,owner=3,employee=1)

    def test_hourly_batch(self):
        self.call("start")
        def points(*minutes):
            return [dict(self.data["point"],timestamp=1000+t*MINUTE) for t in minutes]
        for group in [(5,), (7,12), (10,17), (7,62)]:
            with self.assertRaises(ValueError):
                self.call("batch",60,points=points(*group))
        self.assertEqual(len(self.call("shifts",60)["shifts"][0]["updates"]),1)
        for _ in range(2):
            self.call("batch",60,points=points(7,16,23,36,44,57))
        self.assertEqual(len(self.call("shifts",60)["shifts"][0]["updates"]),7)
        self.call("end",80)
        self.call("batch",100,points=points(68,))
        with self.assertRaises(ValueError):
            self.call("batch",100,points=points(81,))

    def test_native_required(self):
        self.call("assign",owner=3,employee=1,native=True)
        with self.assertRaises(ValueError):
            self.call("start")
        self.call("start",native=True)
