CREATE TABLE countries
(
    id   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code char(2)     NOT NULL,
    name varchar(80) NOT NULL,
    CONSTRAINT uq_country_code UNIQUE (code)
);

CREATE TABLE cities
(
    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    country_id integer      NOT NULL REFERENCES countries (id),
    name       varchar(100) NOT NULL,
    CONSTRAINT uq_city_country_name UNIQUE (country_id, name)
);

CREATE TABLE addresses
(
    id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    city_id          integer     NOT NULL REFERENCES cities (id),
    postal_code      varchar(10) NOT NULL,
    street           varchar(150),
    building_number  varchar(20) NOT NULL,
    apartment_number varchar(20)
);
CREATE INDEX idx_address_city_id ON addresses (city_id);

CREATE TABLE app_users
(
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    login          varchar(50)  NOT NULL,
    password_hash  varchar(255) NOT NULL,
    first_name     varchar(80)  NOT NULL,
    second_name    varchar(80),
    last_name      varchar(80)  NOT NULL,
    contact_number varchar(20),
    address_id     integer      NOT NULL REFERENCES addresses (id),
    user_type      user_type    NOT NULL,
    is_active      boolean      NOT NULL DEFAULT true,
    created_at     timestamp    NOT NULL DEFAULT now(),
    CONSTRAINT uq_app_user_login UNIQUE (login)
);

CREATE INDEX idx_app_user_address_id ON app_users (address_id);