-- A wish someone already bought (checked off by a giver or on the wish list
-- link). Never shown to the person who wished for it.
alter table public.wishes add column if not exists bought_at timestamptz;
