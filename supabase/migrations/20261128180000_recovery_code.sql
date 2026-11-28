-- A short code organisers can type to find their draw back without email.
alter table public.draws add column recovery_code text unique;
