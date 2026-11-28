-- Organiser accounts (Supabase Auth) and wish lists.

alter table public.draws
  add column owner_id uuid references auth.users (id) on delete set null;

create index draws_owner_id_idx on public.draws (owner_id);

-- Gift ideas a participant adds for themselves. Their giver sees them.
create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  draw_id uuid not null references public.draws (id) on delete cascade,
  participant_id uuid not null references public.participants (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 200),
  url text check (char_length(url) <= 2000),
  title text check (char_length(title) <= 300),
  image_url text check (char_length(image_url) <= 2000),
  price text check (char_length(price) <= 40),
  created_at timestamptz not null default now()
);

create index wishes_participant_id_idx on public.wishes (participant_id);

alter table public.wishes enable row level security;
revoke all on public.wishes from anon, authenticated;
grant all on public.wishes to service_role;
