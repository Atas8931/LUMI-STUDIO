import database

MIGRATIONS = database.ROOT / "migrations"


def migrate():
    applied = []
    with database.connect() as conn:
        # 同一数据库并发启动迁移时，先拿事务锁再检查版本。
        conn.execute("SELECT pg_advisory_xact_lock(hashtext('lumi-studio:migrations'))")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS schema_migrations (
                filename text PRIMARY KEY,
                applied_at timestamptz NOT NULL DEFAULT now()
            )
        """)
        done = {row["filename"] for row in conn.execute("SELECT filename FROM schema_migrations")}
        for path in sorted(MIGRATIONS.glob("*.sql")):
            if path.name in done:
                continue
            conn.execute(path.read_text(encoding="utf-8"))
            conn.execute("INSERT INTO schema_migrations (filename) VALUES (%s)", (path.name,))
            applied.append(path.name)
    return applied


if __name__ == "__main__":
    print("已执行迁移", migrate() or "无待执行脚本")
