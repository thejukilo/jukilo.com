-- Name draw (Secret Santa) schema.
--
-- All access goes through the Next.js server with the secret (service role) key.
-- Row Level Security is enabled with no policies, so the public anon key
-- cannot read or write any of these tables.

create table public.draws (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  budget text check (char_length(budget) <= 60),
  event_date date,
  message text check (char_length(message) <= 1000),
  admin_token text not null unique,
  drawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  draw_id uuid not null references public.draws (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  reveal_token text not null unique,
  viewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (draw_id, name)
);

create index participants_draw_id_idx on public.participants (draw_id);

-- giver may not draw receiver. Store both directions for a two-way rule.
create table public.exclusions (
  draw_id uuid not null references public.draws (id) on delete cascade,
  giver_id uuid not null references public.participants (id) on delete cascade,
  receiver_id uuid not null references public.participants (id) on delete cascade,
  primary key (draw_id, giver_id, receiver_id),
  check (giver_id <> receiver_id)
);

create table public.assignments (
  draw_id uuid not null references public.draws (id) on delete cascade,
  giver_id uuid not null references public.participants (id) on delete cascade,
  receiver_id uuid not null references public.participants (id) on delete cascade,
  primary key (draw_id, giver_id),
  unique (draw_id, receiver_id),
  check (giver_id <> receiver_id)
);

alter table public.draws enable row level security;
alter table public.participants enable row level security;
alter table public.exclusions enable row level security;
alter table public.assignments enable row level security;

revoke all on public.draws, public.participants, public.exclusions, public.assignments
  from anon, authenticated;

-- Replace a draw's assignments in one transaction (used for draw and re-draw).
create or replace function public.save_assignments(p_draw_id uuid, p_pairs jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  delete from assignments where draw_id = p_draw_id;
  insert into assignments (draw_id, giver_id, receiver_id)
  select p_draw_id, (pair ->> 'giver')::uuid, (pair ->> 'receiver')::uuid
  from jsonb_array_elements(p_pairs) as pair;
  update participants set viewed_at = null where draw_id = p_draw_id;
  update draws set drawn_at = now() where id = p_draw_id;
end;
$$;

revoke all on function public.save_assignments(uuid, jsonb) from public, anon, authenticated;
grant all on public.draws, public.participants, public.exclusions, public.assignments to service_role;
grant execute on function public.save_assignments(uuid, jsonb) to service_role;
