CREATE OR REPLACE FUNCTION fn_get_item_available_qty(p_item_id integer)
    RETURNS numeric
    LANGUAGE sql
    STABLE
AS
$$
SELECT i.quantity
           - CASE
                 WHEN im.kind = 'consumable' THEN 0
                 ELSE COALESCE((SELECT SUM(ll.qty_issued - COALESCE(r.qty_returned, 0))
                                FROM loan_lines ll
                                         JOIN loans l
                                              ON l.id = ll.loan_id
                                                  AND l.status IN ('open', 'partially_returned')
                                         LEFT JOIN LATERAL (
                                    SELECT SUM(lr.qty) AS qty_returned
                                    FROM loan_returns lr
                                    WHERE lr.loan_line_id = ll.id
                                    ) r ON true
                                WHERE ll.item_id = i.id), 0)
           END
FROM items i
         JOIN item_models im ON im.id = i.item_model_id
WHERE i.id = p_item_id;
$$;

CREATE OR REPLACE FUNCTION fn_get_section_path(
    p_section_id integer,
    p_separator text DEFAULT ' > '
)
    RETURNS text
    LANGUAGE sql
    STABLE
AS
$$
WITH RECURSIVE ancestry AS (SELECT s.id, s.parent_section_id, s.section_name, 1 AS depth
                            FROM sections s
                            WHERE s.id = p_section_id
                            UNION ALL
                            SELECT p.id, p.parent_section_id, p.section_name, a.depth + 1
                            FROM sections p
                                     JOIN ancestry a ON p.id = a.parent_section_id
                            WHERE a.depth < 50)
SELECT string_agg(section_name, p_separator ORDER BY depth DESC)
FROM ancestry;
$$;