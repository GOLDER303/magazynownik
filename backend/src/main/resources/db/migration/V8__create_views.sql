CREATE OR REPLACE VIEW v_available_stock AS
SELECT i.id                                         AS item_id,
       im.id                                        AS item_model_id,
       im.name                                      AS model_name,
       im.short_name                                AS model_short_name,
       im.kind                                      AS kind,
       u.symbol                                     AS unit_symbol,
       i.serial_number                              AS serial_number,
       s.id                                         AS section_id,
       s.section_name                               AS section_name,
       i.quantity                                   AS qty_total,
       i.quantity - fn_get_item_available_qty(i.id) AS qty_on_loan,
       fn_get_item_available_qty(i.id)              AS qty_available
FROM items i
         JOIN item_models im ON im.id = i.item_model_id
         JOIN units u ON u.id = im.unit_id
         JOIN sections s ON s.id = i.section_id
WHERE i.is_active;

CREATE OR REPLACE VIEW v_overdue_loans AS
SELECT l.id                                                                 AS loan_id,
       l.status                                                             AS status,
       l.issued_at                                                          AS issued_at,
       l.due_date                                                           AS due_date,
       (CURRENT_DATE - l.due_date)                                          AS days_overdue,
       b.id                                                                 AS borrower_id,
       b.first_name                                                         AS borrower_first_name,
       b.last_name                                                          AS borrower_last_name,
       b.contact_number                                                     AS borrower_contact,
       iss.first_name || ' ' || iss.last_name                               AS issued_by_name,
       (SELECT COUNT(*)::integer
        FROM loan_lines ll
                 JOIN items i ON i.id = ll.item_id
                 JOIN item_models im ON im.id = i.item_model_id
        WHERE ll.loan_id = l.id
          AND im.kind <> 'consumable'
          AND ll.qty_issued > COALESCE((SELECT SUM(lr.qty)
                                        FROM loan_returns lr
                                        WHERE lr.loan_line_id = ll.id), 0)) AS open_lines
FROM loans l
         JOIN app_users b ON b.id = l.borrower_id
         JOIN app_users iss ON iss.id = l.issued_by_id
WHERE l.status IN ('open', 'partially_returned')
  AND l.due_date IS NOT NULL
  AND l.due_date < CURRENT_DATE;



CREATE OR REPLACE VIEW v_low_stock_alerts AS
SELECT im.id                                                 AS item_model_id,
       im.name                                               AS model_name,
       im.short_name                                         AS model_short_name,
       c.name                                                AS category_name,
       u.symbol                                              AS unit_symbol,
       im.min_quantity                                       AS min_quantity,
       COALESCE(SUM(vas.qty_total), 0)                       AS qty_total,
       COALESCE(SUM(vas.qty_available), 0)                   AS qty_available,
       im.min_quantity - COALESCE(SUM(vas.qty_available), 0) AS qty_missing
FROM item_models im
         JOIN categories c ON c.id = im.category_id
         JOIN units u ON u.id = im.unit_id
         LEFT JOIN v_available_stock vas ON vas.item_model_id = im.id
WHERE im.is_active
GROUP BY im.id, im.name, im.short_name, im.min_quantity, c.name, u.symbol
HAVING COALESCE(SUM(vas.qty_available), 0) < im.min_quantity;



CREATE OR REPLACE VIEW v_section_tree AS
WITH RECURSIVE tree AS (SELECT s.id,
                               s.parent_section_id,
                               s.section_name,
                               s.section_type_id,
                               s.is_active,
                               0                    AS depth,
                               s.section_name::text AS path,
                               ARRAY [s.id]         AS path_ids
                        FROM sections s
                        WHERE s.parent_section_id IS NULL

                        UNION ALL

                        SELECT c.id,
                               c.parent_section_id,
                               c.section_name,
                               c.section_type_id,
                               c.is_active,
                               t.depth + 1,
                               t.path || ' > ' || c.section_name,
                               t.path_ids || c.id
                        FROM sections c
                                 JOIN tree t ON c.parent_section_id = t.id
                        WHERE NOT (c.id = ANY (t.path_ids)) -- guard against a cycle
)
SELECT t.id                AS section_id,
       t.parent_section_id AS parent_section_id,
       t.section_name      AS section_name,
       st.code             AS section_type_code,
       st.name             AS section_type_name,
       t.is_active         AS is_active,
       t.depth             AS depth,
       t.path              AS path,
       t.path_ids          AS path_ids
FROM tree t
         JOIN section_types st ON st.id = t.section_type_id;
