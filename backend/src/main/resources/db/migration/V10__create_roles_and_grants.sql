DO
$$
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'admin') THEN
            CREATE ROLE admin LOGIN PASSWORD '${admin_password}'
                NOSUPERUSER NOCREATEDB NOCREATEROLE;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'warehouseman') THEN
            CREATE ROLE warehouseman LOGIN PASSWORD '${warehouseman_password}'
                NOSUPERUSER NOCREATEDB NOCREATEROLE;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'user') THEN
            CREATE ROLE "user" LOGIN PASSWORD '${user_password}'
                NOSUPERUSER NOCREATEDB NOCREATEROLE;
        END IF;
    END
$$;

DO
$$
    BEGIN
        EXECUTE format('GRANT CONNECT ON DATABASE %I TO admin, warehouseman, "user"',
                       current_database());
    END
$$;

GRANT USAGE ON SCHEMA public TO admin, warehouseman, "user";

GRANT ALL ON TABLE
    addresses,
    cities,
    countries,
    app_users
    TO admin;

GRANT ALL ON TABLE
    loans,
    loan_lines,
    loan_returns,
    items,
    item_models,
    categories,
    units,
    sections,
    section_types,
    sections_types_parents
    TO warehouseman;

GRANT SELECT ON TABLE app_users TO warehouseman;

GRANT SELECT ON TABLE
    app_users,
    loans,
    loan_lines,
    items,
    item_models,
    categories,
    units
    TO "user";

GRANT SELECT ON
    v_available_stock,
    v_overdue_loans,
    v_low_stock_alerts,
    v_section_tree
    TO warehouseman;