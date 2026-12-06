-- The order a participant puts their wishes in (lowest first). Null for wishes
-- that were never moved: those follow, oldest first.
alter table public.wishes add column if not exists position integer;
