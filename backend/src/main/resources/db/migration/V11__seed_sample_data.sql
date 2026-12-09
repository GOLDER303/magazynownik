INSERT INTO countries (code, name)
VALUES ('PL', 'Poland'),
       ('DE', 'Germany');

INSERT INTO cities (country_id, name)
SELECT countries.id, sample.name
FROM (VALUES ('PL', 'Wrocław'),
             ('PL', 'Warsaw'),
             ('DE', 'Berlin')) AS sample(country_code, name)
         JOIN countries ON countries.code = sample.country_code;

INSERT INTO addresses (city_id, postal_code, street, building_number, apartment_number)
SELECT cities.id, sample.postal_code, sample.street, sample.building_number, sample.apartment_number
FROM (VALUES ('Wrocław', '50-001', 'Rynek', '1', '2'),
             ('Warsaw', '00-001', 'Marszałkowska', '10', NULL),
             ('Berlin', '10115', 'Invalidenstraße', '20', NULL)) AS sample(city_name, postal_code, street, building_number, apartment_number)
         JOIN cities ON cities.name = sample.city_name;

INSERT INTO app_users (login, password_hash, first_name, last_name, contact_number, address_id, user_type)
SELECT sample.login,
       '$2a$10$cwxQzF9HOytcrQfCyHFwCuTiMa65lDkEY1Ug5jUnUIX/Dn.z0iz0W',
       sample.first_name,
       sample.last_name,
       sample.contact_number,
       addresses.id,
       sample.user_type::user_type
FROM (VALUES ('admin', 'Alex', 'Administrator', '+48100100100', 'Wrocław', '50-001', 'Rynek', '1', 'admin'),
             ('warehouseman', 'Wanda', 'Warehouse', '+48100100101', 'Warsaw', '00-001', 'Marszałkowska', '10', 'warehouseman'),
             ('worker', 'Wade', 'Worker', '+49100100102', 'Berlin', '10115', 'Invalidenstraße', '20', 'worker')) AS sample(login, first_name, last_name, contact_number, city_name, postal_code, street, building_number, user_type)
         JOIN cities ON cities.name = sample.city_name
         JOIN addresses ON addresses.city_id = cities.id
    AND addresses.postal_code = sample.postal_code
    AND addresses.street = sample.street
    AND addresses.building_number = sample.building_number;

INSERT INTO units (symbol, name, allows_fraction)
VALUES ('pcs', 'Pieces', false),
       ('kg', 'Kilogram', true),
       ('box', 'Box', false);

INSERT INTO section_types (code, name, can_be_root)
VALUES ('warehouse', 'Warehouse', true),
       ('room', 'Room', false),
       ('shelf', 'Shelf', false);

INSERT INTO sections_types_parents (child_type_id, parent_type_id)
SELECT child.id, parent.id
FROM section_types child
         CROSS JOIN section_types parent
WHERE (child.code = 'room' AND parent.code = 'warehouse')
   OR (child.code = 'shelf' AND parent.code = 'room');

INSERT INTO sections (section_name, section_type_id)
SELECT 'Main Warehouse', id
FROM section_types
WHERE code = 'warehouse';

INSERT INTO sections (parent_section_id, section_name, section_type_id)
SELECT parent.id, 'Room A', child_type.id
FROM sections parent
         JOIN section_types parent_type ON parent_type.id = parent.section_type_id
         JOIN section_types child_type ON child_type.code = 'room'
WHERE parent.section_name = 'Main Warehouse'
  AND parent_type.code = 'warehouse';

INSERT INTO sections (parent_section_id, section_name, section_type_id)
SELECT parent.id, 'Shelf A1', child_type.id
FROM sections parent
         JOIN section_types parent_type ON parent_type.id = parent.section_type_id
         JOIN section_types child_type ON child_type.code = 'shelf'
WHERE parent.section_name = 'Room A'
  AND parent_type.code = 'room';

INSERT INTO categories (name)
VALUES ('Electronics'),
       ('Tools'),
       ('Safety Supplies');

INSERT INTO item_models (category_id, name, short_name, kind, unit_id, min_quantity, description)
SELECT categories.id,
       sample.name,
       sample.short_name,
       sample.kind::item_kind,
       units.id,
       sample.min_quantity,
       sample.description
FROM (VALUES ('Laptop', 'LAPTOP', 'serializable', 'Electronics', 'pcs', 2.000, 'Portable workstation'),
             ('Cordless Drill', 'DRILL', 'returnable', 'Tools', 'pcs', 1.000, 'Rechargeable power drill'),
             ('Work Gloves', 'GLOVES', 'consumable', 'Safety Supplies', 'box', 5.000, 'Protective work gloves')) AS sample(name, short_name, kind, category_name, unit_symbol, min_quantity, description)
         JOIN categories ON categories.name = sample.category_name
         JOIN units ON units.symbol = sample.unit_symbol;

INSERT INTO items (item_model_id, section_id, serial_number, quantity)
SELECT item_models.id, sections.id, sample.serial_number, sample.quantity
FROM (VALUES ('Laptop', 'Shelf A1', 'LT-2025-001', 1.000),
             ('Cordless Drill', 'Shelf A1', NULL, 4.000),
             ('Work Gloves', 'Room A', NULL, 3.000)) AS sample(model_name, section_name, serial_number, quantity)
         JOIN item_models ON item_models.name = sample.model_name
         JOIN sections ON sections.section_name = sample.section_name;

INSERT INTO loans (issued_by_id, borrower_id, issued_at, due_date, status, remarks)
SELECT issuer.id, borrower.id, now() - interval '10 days', current_date - 3, 'partially_returned', 'Partially returned drill loan'
FROM app_users issuer
         CROSS JOIN app_users borrower
WHERE issuer.login = 'admin'
  AND borrower.login = 'worker';

INSERT INTO loans (issued_by_id, borrower_id, issued_at, due_date, status, remarks)
SELECT issuer.id, borrower.id, now() - interval '1 day', current_date + 14, 'open', 'Laptop loan'
FROM app_users issuer
         CROSS JOIN app_users borrower
WHERE issuer.login = 'admin'
  AND borrower.login = 'warehouseman';

INSERT INTO loan_lines (loan_id, item_id, qty_issued)
SELECT loans.id, items.id, sample.qty_issued
FROM (VALUES ('worker', 'Cordless Drill', 2.000),
             ('warehouseman', 'Laptop', 1.000)) AS sample(borrower_login, model_name, qty_issued)
         JOIN app_users borrower ON borrower.login = sample.borrower_login
         JOIN loans ON loans.borrower_id = borrower.id
         JOIN app_users issuer ON issuer.id = loans.issued_by_id AND issuer.login = 'admin'
         JOIN items ON items.item_model_id = (SELECT id FROM item_models WHERE name = sample.model_name);

INSERT INTO loan_returns (loan_line_id, qty, condition, returned_at, received_by_id, comment)
SELECT loan_lines.id, 1.000, 'ok', now() - interval '2 days', receiver.id, 'Returned one drill in good condition'
FROM loan_lines
         JOIN loans ON loans.id = loan_lines.loan_id
         JOIN app_users borrower ON borrower.id = loans.borrower_id
         JOIN app_users receiver ON receiver.login = 'warehouseman'
         JOIN items ON items.id = loan_lines.item_id
         JOIN item_models ON item_models.id = items.item_model_id
WHERE borrower.login = 'worker'
  AND item_models.name = 'Cordless Drill';