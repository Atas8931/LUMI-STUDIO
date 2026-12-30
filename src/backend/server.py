import logging
from typing import Annotated

import psycopg
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

import database

app = FastAPI(
    title="Lumi Studio",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    swagger_ui_oauth2_redirect_url=None,
    redoc_url=None,
    responses={503: {"description": "数据库或首页内容暂不可用"}},
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=database.ALLOWED_ORIGINS,
    allow_methods=["GET"],
)


class Studio(BaseModel):
    name: str
    tagline: str
    selected_title: str
    selected_title_en: str


class Link(BaseModel):
    href: str
    label: str


class Photo(BaseModel):
    id: str
    name: str
    category: str
    category_en: str
    alt: str
    w: int
    h: int
    src: str


class Home(BaseModel):
    studio: Studio
    navigation: list[Link]
    slides: list[Photo]
    selected: list[Photo]


class Portfolio(BaseModel):
    categories: list[str]
    photos: list[Photo]


@app.exception_handler(psycopg.Error)
async def database_error(request: Request, exc: psycopg.Error):
    logging.getLogger(__name__).error("数据库访问失败 %s %s", request.url.path, type(exc).__name__)
    return JSONResponse(status_code=503, content={"detail": "作品服务暂不可用"})


def read_database():
    with database.connect() as conn:
        conn.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
        yield conn


DB = Annotated[psycopg.Connection, Depends(read_database)]

PHOTO_QUERY = """
    SELECT p.id, p.name, p.category, c.name_en AS category_en, p.alt, p.w, p.h,
           '/photos/' || p.id || '.webp' AS src
    FROM photos p JOIN categories c ON c.name = p.category
"""


@app.get("/api/home", summary="获取首页")
def home(conn: DB) -> Home:
    studio = conn.execute("""
        SELECT name, tagline, selected_title, selected_title_en FROM studio WHERE id = 1
    """).fetchone()
    navigation = conn.execute("SELECT href, label FROM navigation ORDER BY position").fetchall()
    sections = {"slides": [], "selected": []}
    for row in conn.execute("""
        SELECT hp.section, photo.*
        FROM home_placements hp
        JOIN (""" + PHOTO_QUERY + """) photo ON photo.id = hp.photo_id
        ORDER BY hp.section, hp.position
    """):
        sections[row.pop("section")].append(row)
    if not studio or not navigation or not all(sections.values()):
        raise HTTPException(503, "首页内容不完整")
    return Home(studio=studio, navigation=navigation, **sections)


@app.get("/api/photos", summary="按作品集顺序浏览或分类筛选")
def photos(
    conn: DB,
    category: Annotated[str, Query(description="全部、人像、情侣或旅行")] = "全部",
) -> Portfolio:
    categories = ["全部"] + [
        row["name"] for row in conn.execute("SELECT name FROM categories ORDER BY position")
    ]
    if category not in categories:
        raise HTTPException(422, "未知作品分类")
    if category == "全部":
        rows = conn.execute(PHOTO_QUERY + " ORDER BY p.position")
    else:
        rows = conn.execute(PHOTO_QUERY + " WHERE p.category = %s ORDER BY p.position", (category,))
    return Portfolio(categories=categories, photos=rows.fetchall())


@app.get("/api/photos/{photo_id}", summary="获取单张作品", responses={404: {"description": "作品不存在"}})
def photo(photo_id: str, conn: DB) -> Photo:
    row = conn.execute(PHOTO_QUERY + " WHERE p.id = %s", (photo_id,)).fetchone()
    if not row:
        raise HTTPException(404, "作品不存在")
    return Photo(**row)
