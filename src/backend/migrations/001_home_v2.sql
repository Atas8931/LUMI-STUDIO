CREATE TABLE studio (
    id smallint PRIMARY KEY CHECK (id = 1),
    name text NOT NULL CHECK (btrim(name) <> ''),
    tagline text NOT NULL CHECK (btrim(tagline) <> ''),
    selected_title text NOT NULL,
    selected_title_en text NOT NULL
);

CREATE TABLE navigation (
    href text PRIMARY KEY CHECK (href ~ '^/([a-z0-9-]+/)*$'),
    label text NOT NULL CHECK (btrim(label) <> ''),
    position smallint NOT NULL UNIQUE CHECK (position > 0)
);

CREATE TABLE categories (
    name text PRIMARY KEY,
    name_en text NOT NULL UNIQUE,
    position smallint NOT NULL UNIQUE CHECK (position > 0)
);

CREATE TABLE photos (
    id text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9_-]*$'),
    name text NOT NULL CHECK (btrim(name) <> ''),
    category text NOT NULL REFERENCES categories(name) ON UPDATE CASCADE,
    alt text NOT NULL CHECK (btrim(alt) <> ''),
    w integer NOT NULL CHECK (w > 0),
    h integer NOT NULL CHECK (h > 0),
    position integer NOT NULL UNIQUE CHECK (position > 0)
);

-- 轮播和精选分别排序，两处都可以引用同一张作品。
CREATE TABLE home_placements (
    section text NOT NULL CHECK (section IN ('slides', 'selected')),
    position smallint NOT NULL CHECK (position > 0),
    photo_id text NOT NULL REFERENCES photos(id) ON UPDATE CASCADE,
    PRIMARY KEY (section, position),
    UNIQUE (section, photo_id)
);

INSERT INTO studio (id, name, tagline, selected_title, selected_title_en)
VALUES (1, 'Lumi Studio', 'Life, in its quiet moments.', '精选作品', 'Selected Works');

INSERT INTO navigation (href, label, position) VALUES
    ('/', '首页', 1), ('/portfolio/', '作品集', 2),
    ('/about/', '关于我', 3), ('/contact/', '联系预约', 4);

INSERT INTO categories (name, name_en, position) VALUES
    ('人像', 'Portrait', 1), ('情侣', 'Couple', 2), ('旅行', 'Travel', 3);

INSERT INTO photos (id, name, category, alt, w, h, position) VALUES
    ('portrait', '树影里的夏天', '人像', '白衣女孩在树荫下回眸，阳光透过枝叶落在肩上', 1024, 1280, 1),
    ('mono', '和你去看海', '情侣', '海风里相拥大笑的两个人，黑白照片', 1536, 1024, 2),
    ('boat', '潮汐之间', '旅行', '波光里的小船', 1024, 1536, 3),
    ('wind', '风经过的地方', '人像', '夕阳下，海边草坡上的女孩迎着风闭上双眼', 1672, 941, 4),
    ('train', '两个人的雨季', '情侣', '隔着沾满雨滴的车窗，两个人相视而笑', 1024, 1536, 5),
    ('travel', '风吹过湖岸', '旅行', '远山与蓝色湖水之间，一位旅人走过金色草坡', 1280, 960, 6),
    ('snow', '冬日来信', '旅行', '白雪覆盖的山下有一间小屋', 1122, 1402, 7),
    ('hero', '海岸誓言', '情侣', '站在海崖上的恋人，风将头纱吹向海面', 1536, 1024, 8),
    ('window', '午后光线', '人像', '一束光照在短发女子的侧脸上，黑白肖像', 1122, 1402, 9);

INSERT INTO home_placements (section, position, photo_id) VALUES
    ('slides', 1, 'wind'), ('slides', 2, 'hero'), ('slides', 3, 'travel'),
    ('selected', 1, 'portrait'), ('selected', 2, 'boat'), ('selected', 3, 'mono');
