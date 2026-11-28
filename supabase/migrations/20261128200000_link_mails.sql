-- How many times a person had their own link emailed (limits abuse of the send button).
alter table public.participants add column if not exists link_mails integer not null default 0;
