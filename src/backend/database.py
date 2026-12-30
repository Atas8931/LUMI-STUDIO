import os
from pathlib import Path

import psycopg
from dotenv import dotenv_values
from psycopg.rows import dict_row

ROOT = Path(__file__).resolve().parent
APP_ENV = os.getenv("APP_ENV", "development")
if APP_ENV not in {"development", "production"}:
    raise RuntimeError("APP_ENV 只支持 development 或 production")

filename = ".env" if APP_ENV == "production" else ".env.development.local"
config = dotenv_values(ROOT / filename, interpolate=False)
DATABASE_URL = os.getenv("DATABASE_URL", config.get("DATABASE_URL"))
if not DATABASE_URL:
    raise RuntimeError(f"请在环境变量或 {filename} 中配置 DATABASE_URL")

origins = os.getenv("ALLOWED_ORIGINS", config.get("ALLOWED_ORIGINS") or "")
ALLOWED_ORIGINS = [item.strip() for item in origins.split(",") if item.strip()]


def connect():
    return psycopg.connect(DATABASE_URL, connect_timeout=5, row_factory=dict_row)
