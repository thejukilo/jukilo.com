-- One group link per draw: everyone opens the same link and taps their own name.
alter table public.draws add column group_token text unique;

-- A name is "claimed" by the first phone that taps it. An optional 4-digit pin
-- (stored hashed) opens it on another phone; pin_fails limits guessing.
alter table public.participants
  add column claimed_at timestamptz,
  add column pin_hash text,
  add column pin_fails integer not null default 0;
