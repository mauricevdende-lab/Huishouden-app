-- Huishouden-app: gedeelde database
-- Plak dit hele bestand in Supabase: SQL Editor -> New query -> Run.
-- Je kunt het veilig vaker uitvoeren.

-- Huishoudens (één per stel), met een uitnodigingscode
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Ons huishouden',
  invite_code text not null unique default lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  created_at timestamptz not null default now()
);

-- Wie hoort bij welk huishouden (maximaal twee personen: a en b)
create table if not exists public.members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slot text not null check (slot in ('a', 'b')),
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id),
  unique (household_id, slot)
);

-- Alle gegevens: gerechten, klussen, planning, boodschappen en instellingen
create table if not exists public.items (
  household_id uuid not null references public.households(id) on delete cascade,
  kind text not null,
  id text not null,
  data jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (household_id, kind, id)
);

alter table public.households enable row level security;
alter table public.members enable row level security;
alter table public.items enable row level security;

-- Hulpfunctie: hoort de ingelogde persoon bij dit huishouden?
create or replace function public.is_member(hid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where household_id = hid and user_id = auth.uid());
$$;

-- Toegangsregels: alleen leden van een huishouden zien en wijzigen de gegevens
drop policy if exists "leden zien hun huishouden" on public.households;
create policy "leden zien hun huishouden" on public.households for select to authenticated using (public.is_member(id));

drop policy if exists "leden zien medeleden" on public.members;
create policy "leden zien medeleden" on public.members for select to authenticated using (public.is_member(household_id));

drop policy if exists "leden lezen items" on public.items;
create policy "leden lezen items" on public.items for select to authenticated using (public.is_member(household_id));
drop policy if exists "leden maken items" on public.items;
create policy "leden maken items" on public.items for insert to authenticated with check (public.is_member(household_id));
drop policy if exists "leden wijzigen items" on public.items;
create policy "leden wijzigen items" on public.items for update to authenticated using (public.is_member(household_id)) with check (public.is_member(household_id));
drop policy if exists "leden verwijderen items" on public.items;
create policy "leden verwijderen items" on public.items for delete to authenticated using (public.is_member(household_id));

-- Het huishouden van de ingelogde persoon (of niets)
create or replace function public.my_household()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('id', h.id, 'invite_code', h.invite_code, 'slot', m.slot)
  from public.members m join public.households h on h.id = m.household_id
  where m.user_id = auth.uid()
  order by m.joined_at
  limit 1;
$$;

-- Nieuw huishouden maken (of het bestaande teruggeven)
create or replace function public.create_household(p_name text default 'Ons huishouden')
returns json language plpgsql security definer set search_path = public as $$
declare
  existing json;
  h public.households;
begin
  if auth.uid() is null then raise exception 'not_logged_in'; end if;
  existing := public.my_household();
  if existing is not null then return existing; end if;
  insert into public.households (name) values (coalesce(nullif(trim(p_name), ''), 'Ons huishouden')) returning * into h;
  insert into public.members (household_id, user_id, slot) values (h.id, auth.uid(), 'a');
  return json_build_object('id', h.id, 'invite_code', h.invite_code, 'slot', 'a');
end;
$$;

-- Meedoen met een huishouden via de uitnodigingscode
create or replace function public.join_household(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare
  h public.households;
  s text;
  n int;
begin
  if auth.uid() is null then raise exception 'not_logged_in'; end if;
  select * into h from public.households where invite_code = lower(trim(p_code));
  if not found then raise exception 'code_not_found'; end if;
  select slot into s from public.members where household_id = h.id and user_id = auth.uid();
  if found then return json_build_object('id', h.id, 'invite_code', h.invite_code, 'slot', s); end if;
  select count(*) into n from public.members where household_id = h.id;
  if n >= 2 then raise exception 'household_full'; end if;
  s := case when exists (select 1 from public.members where household_id = h.id and slot = 'a') then 'b' else 'a' end;
  insert into public.members (household_id, user_id, slot) values (h.id, auth.uid(), s);
  return json_build_object('id', h.id, 'invite_code', h.invite_code, 'slot', s);
end;
$$;

-- Rechten: alleen ingelogde gebruikers, nooit anoniem
revoke all on public.households, public.members, public.items from anon;
grant select on public.households, public.members to authenticated;
grant select, insert, update, delete on public.items to authenticated;
revoke all on function public.is_member(uuid), public.my_household(), public.create_household(text), public.join_household(text) from public, anon;
grant execute on function public.is_member(uuid), public.my_household(), public.create_household(text), public.join_household(text) to authenticated;

-- Live bijwerken aanzetten voor de gegevens
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'items') then
    alter publication supabase_realtime add table public.items;
  end if;
end $$;
