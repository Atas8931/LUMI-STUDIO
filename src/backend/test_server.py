import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from uuid import uuid4

import psycopg
from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.conninfo import conninfo_to_dict, make_conninfo

import database
import migrate
from server import app


class HomeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        settings = conninfo_to_dict(database.DATABASE_URL)
        if database.APP_ENV != "development" or settings.get("host") not in {
            "localhost", "127.0.0.1", "::1"
        } or "hostaddr" in settings or "service" in settings:
            raise RuntimeError("仅允许在本机开发库运行测试")
        schema = "test_lumi_" + uuid4().hex
        identifier = sql.Identifier(schema)
        with database.connect() as conn:
            conn.execute(sql.SQL("CREATE SCHEMA {}").format(identifier))
        cls.addClassCleanup(cls.drop_schema, identifier)
        # 不将 public 加入搜索路径，防止未迁移时误操作开发数据。
        test_url = make_conninfo(database.DATABASE_URL, options=f"-c search_path={schema}")
        cls.enterClassContext(patch.object(database, "DATABASE_URL", test_url))
        with database.connect() as conn:
            if conn.execute("SELECT current_schema() AS name").fetchone()["name"] != schema:
                raise RuntimeError("未进入测试 schema")
        cls.initial = migrate.migrate()
        cls.client = cls.enterClassContext(TestClient(app))

    @staticmethod
    def drop_schema(identifier):
        with database.connect() as conn:
            conn.execute(sql.SQL("DROP SCHEMA {} CASCADE").format(identifier))

    def test_home_v2(self):
        response = self.client.get("/api/home")
        self.assertEqual(response.status_code, 200)
        home = response.json()
        self.assertEqual(home["studio"], {
            "name": "Lumi Studio", "tagline": "Life, in its quiet moments.",
            "selected_title": "精选作品", "selected_title_en": "Selected Works",
        })
        self.assertEqual([(link["href"], link["label"]) for link in home["navigation"]], [
            ("/", "首页"), ("/portfolio/", "作品集"), ("/about/", "关于我"), ("/contact/", "联系预约"),
        ])
        self.assertEqual([p["id"] for p in home["slides"]], ["wind", "hero", "travel"])
        self.assertEqual([p["id"] for p in home["selected"]], ["portrait", "boat", "mono"])
        self.assertEqual([p["category_en"] for p in home["selected"]], ["Portrait", "Travel", "Couple"])

    def test_portfolio(self):
        result = self.client.get("/api/photos").json()
        self.assertEqual(result["categories"], ["全部", "人像", "情侣", "旅行"])
        self.assertEqual(len(result["photos"]), 9)
        for category in result["categories"]:
            with self.subTest(category=category):
                filtered = self.client.get("/api/photos", params={"category": category}).json()
                expected = [p for p in result["photos"] if category in ("全部", p["category"])]
                self.assertEqual(filtered["photos"], expected)
                self.assertEqual(len(expected), 9 if category == "全部" else 3)

    def test_detail(self):
        for photo in self.client.get("/api/photos").json()["photos"]:
            self.assertEqual(self.client.get("/api/photos/" + photo["id"]).json(), photo)
            self.assertEqual(photo["src"], f"/photos/{photo['id']}.webp")

    def test_invalid_requests(self):
        self.assertEqual(self.client.get("/api/photos/not-found").status_code, 404)
        self.assertEqual(self.client.get("/api/photos", params={"category": "婚礼"}).status_code, 422)
        self.assertEqual(self.client.post("/api/home").status_code, 405)

    def test_migration_preserves_edits(self):
        self.assertIn("001_home_v2.sql", self.initial)
        with database.connect() as conn:
            conn.execute("UPDATE photos SET name = '改名' WHERE id = 'wind'")
        try:
            self.assertEqual(migrate.migrate(), [])
            self.assertEqual(self.client.get("/api/home").json()["slides"][0]["name"], "改名")
        finally:
            with database.connect() as conn:
                conn.execute("UPDATE photos SET name = '风经过的地方' WHERE id = 'wind'")

    def test_constraints(self):
        for query, error in [
            ("UPDATE photos SET w = 0 WHERE id = 'wind'", psycopg.errors.CheckViolation),
            ("INSERT INTO home_placements VALUES ('slides',4,'wind')", psycopg.errors.UniqueViolation),
            ("INSERT INTO home_placements VALUES ('slides',4,'missing')", psycopg.errors.ForeignKeyViolation),
        ]:
            with self.subTest(query=query), self.assertRaises(error), database.connect() as conn:
                conn.execute(query)

    def test_failed_migration_rolls_back(self):
        with TemporaryDirectory() as folder, patch.object(migrate, "MIGRATIONS", Path(folder)):
            Path(folder, "900_edit.sql").write_text("UPDATE studio SET name = '临时名称'")
            Path(folder, "901_invalid.sql").write_text("UPDATE photos SET h = -1")
            with self.assertRaises(psycopg.errors.CheckViolation):
                migrate.migrate()
        with database.connect() as conn:
            versions = conn.execute("SELECT filename FROM schema_migrations ORDER BY filename")
            self.assertEqual([row["filename"] for row in versions], self.initial)
            self.assertEqual(conn.execute("SELECT name FROM studio").fetchone()["name"], "Lumi Studio")

    def test_missing_slides(self):
        with database.connect() as conn:
            conn.execute("DELETE FROM home_placements WHERE section = 'slides'")
        try:
            self.assertEqual(self.client.get("/api/home").status_code, 503)
        finally:
            with database.connect() as conn:
                conn.execute("""INSERT INTO home_placements VALUES
                    ('slides',1,'wind'), ('slides',2,'hero'), ('slides',3,'travel')""")

    def test_database_unavailable(self):
        with patch.object(database, "connect", side_effect=psycopg.OperationalError("private")):
            with self.assertLogs("server", level="ERROR"):
                response = self.client.get("/api/home")
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("private", response.text)

    def test_cors_and_docs(self):
        self.assertEqual(self.client.get("/api/docs").status_code, 200)
        self.assertEqual(set(self.client.get("/api/openapi.json").json()["paths"]), {
            "/api/home", "/api/photos", "/api/photos/{photo_id}",
        })
        for origin in database.ALLOWED_ORIGINS:
            response = self.client.options("/api/home", headers={
                "Origin": origin, "Access-Control-Request-Method": "GET",
            })
            self.assertEqual(response.headers["access-control-allow-origin"], origin)
        response = self.client.get("/api/home", headers={"Origin": "https://invalid.example"})
        self.assertNotIn("access-control-allow-origin", response.headers)
