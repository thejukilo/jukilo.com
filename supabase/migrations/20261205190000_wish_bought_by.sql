-- Who ticked a wish off (a random id kept in that phone's cookie), so only
-- they can untick it again.
alter table public.wishes add column if not exists bought_by text;
