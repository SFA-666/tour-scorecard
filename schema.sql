-- Tour Scorecard database. Run once in Supabase: SQL Editor > New query > paste ALL of this > Run.

create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text unique not null default substr(md5(random()::text), 1, 6),
  campus_name text not null default 'Washington State University, Pullman',
  campus_lat numeric default 46.7304,
  campus_lng numeric default -117.1601,
  owner uuid not null default auth.uid(),
  created_at timestamptz default now()
);
create table members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  user_id uuid not null default auth.uid(),
  display_name text not null,
  created_at timestamptz default now(),
  unique (group_id, user_id)
);
create table criteria (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  name text not null,
  sort int not null default 100,
  created_at timestamptz default now()
);
-- Each member's private priorities (0-5) and deal-breakers.
create table weights (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  member_id uuid not null references members on delete cascade,
  criterion_id uuid not null references criteria on delete cascade,
  weight int not null default 3 check (weight between 0 and 5),
  dealbreaker boolean not null default false,
  unique (member_id, criterion_id)
);
create table apartments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  name text not null,
  address text,
  rent numeric check (rent >= 0),
  bedrooms int check (bedrooms > 0),
  tour_date date,
  listing_url text,
  lat numeric, lng numeric, distance_mi numeric,
  status text not null default 'to tour' check (status in ('to tour','finalist','rejected','chosen')),
  added_by uuid references members on delete set null,
  created_at timestamptz default now()
);
-- One row per member per apartment once they submit their scorecard (unlocks everyone else's scores).
create table submissions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  apartment_id uuid not null references apartments on delete cascade,
  member_id uuid not null references members on delete cascade,
  notes text,
  photo_url text,
  created_at timestamptz default now(),
  unique (apartment_id, member_id)
);
create table scores (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  apartment_id uuid not null references apartments on delete cascade,
  member_id uuid not null references members on delete cascade,
  criterion_id uuid not null references criteria on delete cascade,
  score int not null check (score between 1 and 5),
  unique (apartment_id, member_id, criterion_id)
);
create table votes (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  apartment_id uuid not null references apartments on delete cascade,
  member_id uuid not null references members on delete cascade,
  unique (apartment_id, member_id)
);
create table decisions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups on delete cascade,
  apartment_id uuid references apartments on delete set null,
  snapshot jsonb not null,
  created_at timestamptz default now()
);

-- ---------- helper functions ----------
create function is_member(gid uuid) returns boolean
language sql security definer set search_path = public stable as
$$ select exists (select 1 from members where group_id = gid and user_id = auth.uid()) $$;

create function is_me(mid uuid) returns boolean
language sql security definer set search_path = public stable as
$$ select exists (select 1 from members where id = mid and user_id = auth.uid()) $$;

create function has_submitted(aid uuid) returns boolean
language sql security definer set search_path = public stable as
$$ select exists (select 1 from submissions s join members m on m.id = s.member_id
                  where s.apartment_id = aid and m.user_id = auth.uid()) $$;

create function create_group(gname text, dname text) returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid; i int := 0; c text;
begin
  insert into groups (name, owner) values (gname, auth.uid()) returning id into gid;
  insert into members (group_id, user_id, display_name) values (gid, auth.uid(), dname);
  foreach c in array array['Rent / price','Location & commute','Noise','Natural light','Kitchen',
                           'Bedroom size','Laundry','Safety','Landlord / management'] loop
    i := i + 1;
    insert into criteria (group_id, name, sort) values (gid, c, i);
  end loop;
  return gid;
end $$;

create function join_group(code text, dname text) returns uuid
language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  select id into gid from groups where invite_code = lower(trim(code));
  if gid is null then raise exception 'Invalid invite code'; end if;
  insert into members (group_id, user_id, display_name) values (gid, auth.uid(), dname)
    on conflict (group_id, user_id) do nothing;
  return gid;
end $$;

-- Personal fit score (0-100) for every member who scored an apartment, using THEIR OWN weights.
-- Weights stay private: only the resulting fit score is returned, and only for apartments
-- the caller has already scored (blind scoring).
create function group_fit(gid uuid)
returns table (apartment_id uuid, member_id uuid, fit numeric, dealbreakers text[])
language plpgsql security definer set search_path = public stable as $$
begin
  if not is_member(gid) then raise exception 'Not a member of this group'; end if;
  return query
  select s.apartment_id, s.member_id,
         round(100.0 * sum(coalesce(w.weight,3) * s.score) / nullif(sum(coalesce(w.weight,3) * 5), 0), 1),
         coalesce(array_agg(c.name order by c.sort) filter (where w.dealbreaker and s.score <= 2), '{}')
  from scores s
  join criteria c on c.id = s.criterion_id
  left join weights w on w.member_id = s.member_id and w.criterion_id = s.criterion_id
  where s.group_id = gid
    and exists (select 1 from submissions x where x.apartment_id = s.apartment_id and x.member_id = s.member_id)
    and has_submitted(s.apartment_id)
  group by s.apartment_id, s.member_id;
end $$;

grant execute on function is_member, is_me, has_submitted, create_group, join_group, group_fit to authenticated;

-- ---------- row-level security ----------
alter table groups enable row level security;
alter table members enable row level security;
alter table criteria enable row level security;
alter table weights enable row level security;
alter table apartments enable row level security;
alter table submissions enable row level security;
alter table scores enable row level security;
alter table votes enable row level security;
alter table decisions enable row level security;

create policy g_sel on groups for select using (is_member(id));
create policy g_upd on groups for update using (is_member(id));
create policy m_sel on members for select using (is_member(group_id));
create policy c_all on criteria for all using (is_member(group_id)) with check (is_member(group_id));
-- weights: you can only ever see or change your own
create policy w_all on weights for all using (is_me(member_id)) with check (is_me(member_id) and is_member(group_id));
create policy a_all on apartments for all using (is_member(group_id)) with check (is_member(group_id));
-- blind scoring: see your own rows always; see others' only after you've submitted for that apartment
create policy sub_sel on submissions for select using (is_member(group_id) and (is_me(member_id) or has_submitted(apartment_id)));
create policy sub_ins on submissions for insert with check (is_me(member_id) and is_member(group_id));
create policy sub_upd on submissions for update using (is_me(member_id));
create policy sub_del on submissions for delete using (is_me(member_id));
create policy s_sel on scores for select using (is_member(group_id) and (is_me(member_id) or has_submitted(apartment_id)));
create policy s_ins on scores for insert with check (is_me(member_id) and is_member(group_id));
create policy s_upd on scores for update using (is_me(member_id));
create policy s_del on scores for delete using (is_me(member_id));
create policy v_sel on votes for select using (is_member(group_id));
create policy v_ins on votes for insert with check (is_me(member_id) and is_member(group_id));
create policy v_del on votes for delete using (is_me(member_id));
create policy d_all on decisions for all using (is_member(group_id)) with check (is_member(group_id));

-- ---------- photo storage ----------
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict (id) do nothing;
create policy photos_upload on storage.objects for insert to authenticated with check (bucket_id = 'photos');
create policy photos_read on storage.objects for select using (bucket_id = 'photos');
