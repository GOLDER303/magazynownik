CREATE OR REPLACE FUNCTION fn_validate_item_serial()
    RETURNS trigger
    LANGUAGE plpgsql
AS
$$
DECLARE
    v_kind item_kind;
BEGIN
    SELECT kind
    INTO v_kind
    FROM item_models
    WHERE id = NEW.item_model_id;

    IF v_kind = 'serializable'
        AND (NEW.serial_number IS NULL OR btrim(NEW.serial_number) = '') THEN
        RAISE EXCEPTION 'Numer seryjny jest wymagany dla tego modelu'
            USING ERRCODE = 'check_violation';
    END IF;

    IF v_kind = 'consumable' AND NEW.serial_number IS NOT NULL THEN
        RAISE EXCEPTION 'Materiał zużywalny nie może mieć numeru seryjnego'
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_item_serial
    BEFORE INSERT OR UPDATE OF item_model_id, serial_number
    ON items
    FOR EACH ROW
EXECUTE FUNCTION fn_validate_item_serial();


CREATE OR REPLACE FUNCTION fn_validate_section_nesting()
    RETURNS trigger
    LANGUAGE plpgsql
AS
$$
DECLARE
    v_can_be_root    boolean;
    v_child_name     text;
    v_parent_type_id integer;
    v_parent_name    text;
    v_cycle          boolean;
BEGIN
    SELECT can_be_root, name
    INTO v_can_be_root, v_child_name
    FROM section_types
    WHERE id = NEW.section_type_id;

    IF NEW.parent_section_id IS NULL THEN
        -- Rule 1: root section
        IF NOT v_can_be_root THEN
            RAISE EXCEPTION 'Ten typ sekcji nie może być sekcją główną'
                USING ERRCODE = 'check_violation';
        END IF;
    ELSE
        -- Rule 2: allowed type nesting
        SELECT st.id, st.name
        INTO v_parent_type_id, v_parent_name
        FROM sections p
                 JOIN section_types st ON st.id = p.section_type_id
        WHERE p.id = NEW.parent_section_id;

        IF NOT EXISTS (SELECT 1
                       FROM sections_types_parents
                       WHERE child_type_id = NEW.section_type_id
                         AND parent_type_id = v_parent_type_id) THEN
            RAISE EXCEPTION 'Sekcja typu % nie może znajdować się w sekcji typu %',
                v_child_name, v_parent_name
                USING ERRCODE = 'check_violation';
        END IF;

        -- Rule 3: no cycles (only when the parent changes)
        IF TG_OP = 'UPDATE'
            AND NEW.parent_section_id IS DISTINCT FROM OLD.parent_section_id THEN
            WITH RECURSIVE ancestors AS (SELECT s.id, s.parent_section_id
                                         FROM sections s
                                         WHERE s.id = NEW.parent_section_id
                                         UNION
                                         SELECT s.id, s.parent_section_id
                                         FROM sections s
                                                  JOIN ancestors a ON s.id = a.parent_section_id)
            SELECT EXISTS (SELECT 1 FROM ancestors WHERE id = NEW.id)
            INTO v_cycle;

            IF v_cycle THEN
                RAISE EXCEPTION 'Przeniesienie utworzyłoby cykl w drzewie sekcji'
                    USING ERRCODE = 'check_violation';
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_section_nesting
    BEFORE INSERT OR UPDATE OF parent_section_id, section_type_id
    ON sections
    FOR EACH ROW
EXECUTE FUNCTION fn_validate_section_nesting();