CREATE TABLE loans
(
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    issued_by_id integer     NOT NULL REFERENCES app_users (id),
    borrower_id  integer     NOT NULL REFERENCES app_users (id),
    issued_at    timestamp   NOT NULL DEFAULT now(),
    due_date     date,
    settled_at   timestamp,
    status       loan_status NOT NULL DEFAULT 'open',
    remarks      text
);
CREATE INDEX idx_loan_borrower_id ON loans (borrower_id);
CREATE INDEX idx_loan_issued_by_id ON loans (issued_by_id);
CREATE INDEX idx_loan_status ON loans (status);

CREATE TABLE loan_lines
(
    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    loan_id    integer        NOT NULL REFERENCES loans (id),
    item_id    integer        NOT NULL REFERENCES items (id),
    qty_issued decimal(12, 3) NOT NULL,
    CONSTRAINT uq_loan_line_loan_item UNIQUE (loan_id, item_id),
    CONSTRAINT ck_loan_line_qty CHECK (qty_issued > 0)
);
CREATE INDEX idx_loan_line_item_id ON loan_lines (item_id);

CREATE TABLE loan_returns
(
    id             integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    loan_line_id   integer          NOT NULL REFERENCES loan_lines (id),
    qty            decimal(12, 3)   NOT NULL,
    condition      return_condition NOT NULL DEFAULT 'ok',
    returned_at    timestamp        NOT NULL DEFAULT now(),
    received_by_id integer          NOT NULL REFERENCES app_users (id),
    comment        text,
    CONSTRAINT ck_loan_return_qty CHECK (qty > 0)
);
CREATE INDEX idx_loan_return_line_id ON loan_returns (loan_line_id);
CREATE INDEX idx_loan_return_received_by ON loan_returns (received_by_id);