-- Web parity, part 1 (web drizzle 0003): practitioner role.
-- Kept in its own migration because a new enum value must be committed before
-- function bodies in the next migration can reference it.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'practitioner';
