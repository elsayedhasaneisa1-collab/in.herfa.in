-- Retired: the updated schema.sql includes all required additive migrations.
-- Never promote all admins to owners. Run create-owner.sql explicitly instead.
-- This compatibility file is intentionally non-mutating.
SELECT 'Apply schema.sql, remove-demo.sql, then create-owner.sql for the first owner.' AS next_step;
