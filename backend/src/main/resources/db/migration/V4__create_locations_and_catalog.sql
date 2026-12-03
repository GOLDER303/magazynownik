CREATE TABLE sections
(
    id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_section_id integer REFERENCES sections (id),
    section_name      varchar(100) NOT NULL,
    section_type_id   integer      NOT NULL REFERENCES section_types (id),
    is_active         boolean      NOT NULL DEFAULT true,
    CONSTRAINT ck_section_not_own_parent CHECK (parent_section_id IS NULL OR parent_section_id <> id)
);
CREATE INDEX idx_section_parent ON sections (parent_section_id);
CREATE INDEX idx_section_type_id ON sections (section_type_id);

CREATE TABLE categories
(
    id        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    parent_id integer REFERENCES categories (id),
    name      varchar(100) NOT NULL,
    is_active boolean      NOT NULL DEFAULT true,
    CONSTRAINT ck_category_not_own_parent CHECK (parent_id IS NULL OR parent_id <> id),
    CONSTRAINT uq_category_parent_name UNIQUE NULLS NOT DISTINCT (parent_id, name)
);

CREATE TABLE item_models
(
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id  integer        NOT NULL REFERENCES categories (id),
    name         varchar(150)   NOT NULL,
    short_name   varchar(50)    NOT NULL,
    kind         item_kind      NOT NULL,
    unit_id      integer        NOT NULL REFERENCES units (id),
    min_quantity decimal(12, 3) NOT NULL DEFAULT 0,
    description  text,
    is_active    boolean        NOT NULL DEFAULT true,
    CONSTRAINT uq_item_model_name UNIQUE (name),
    CONSTRAINT uq_item_model_short_name UNIQUE (short_name),
    CONSTRAINT ck_item_model_min_qty CHECK (min_quantity >= 0)
);
CREATE INDEX idx_item_model_category_id ON item_models (category_id);
CREATE INDEX idx_item_model_unit_id ON item_models (unit_id);