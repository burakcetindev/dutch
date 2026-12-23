-- Historical Docker installations stored UTC wall times without a zone.
-- Make those instants unambiguous for local CLI clients in other timezones.
DO $$
DECLARE column_name_to_fix TEXT;
BEGIN
  FOREACH column_name_to_fix IN ARRAY ARRAY['created_at', 'updated_at', 'last_reviewed'] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'vocabulary'
        AND column_name = column_name_to_fix AND data_type = 'timestamp without time zone'
    ) THEN
      EXECUTE format('ALTER TABLE vocabulary ALTER COLUMN %I TYPE TIMESTAMPTZ USING %I AT TIME ZONE ''UTC''', column_name_to_fix, column_name_to_fix);
    END IF;
  END LOOP;
END $$;
