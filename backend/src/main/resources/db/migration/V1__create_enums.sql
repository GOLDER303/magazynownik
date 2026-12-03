CREATE TYPE user_type AS ENUM ('admin', 'warehouseman', 'worker');

CREATE TYPE item_kind AS ENUM ('serializable', 'returnable', 'consumable');

CREATE TYPE loan_status AS ENUM ('open', 'partially_returned', 'settled', 'cancelled');

CREATE TYPE return_condition AS ENUM ('ok', 'damaged', 'lost');