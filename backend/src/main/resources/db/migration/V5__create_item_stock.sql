CREATE TABLE items
(
    id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_model_id integer        NOT NULL REFERENCES item_models (id),
    section_id    integer        NOT NULL REFERENCES sections (id),
    serial_number varchar(100),
    quantity      decimal(12, 3) NOT NULL DEFAULT 0,
    is_active     boolean        NOT NULL DEFAULT true,
    version       bigint         NOT NULL DEFAULT 0,
    created_at    timestamp      NOT NULL DEFAULT now(),
    CONSTRAINT uq_item_model_serial UNIQUE (item_model_id, serial_number),
    CONSTRAINT ck_item_quantity CHECK (quantity >= 0)
);
CREATE INDEX idx_item_section_id ON items (section_id);

CREATE UNIQUE INDEX uq_item_stock_per_section
    ON items (item_model_id, section_id) WHERE serial_number IS NULL;