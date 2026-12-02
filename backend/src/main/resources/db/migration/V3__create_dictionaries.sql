CREATE TABLE units
(
    id              integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    symbol          varchar(10) NOT NULL,
    name            varchar(50) NOT NULL,
    allows_fraction boolean     NOT NULL DEFAULT false,
    is_active       boolean     NOT NULL DEFAULT true,
    CONSTRAINT uq_unit_symbol UNIQUE (symbol)
);


CREATE TABLE section_types
(
    id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code        varchar(30) NOT NULL,
    name        varchar(80) NOT NULL,
    can_be_root boolean     NOT NULL DEFAULT false,
    is_active   boolean     NOT NULL DEFAULT true,
    CONSTRAINT uq_section_type_code UNIQUE (code)
);

CREATE TABLE sections_types_parents
(
    child_type_id  integer NOT NULL REFERENCES section_types (id),
    parent_type_id integer NOT NULL REFERENCES section_types (id),
    PRIMARY KEY (child_type_id, parent_type_id)
);
CREATE INDEX idx_section_type_parent_parent ON sections_types_parents (parent_type_id);