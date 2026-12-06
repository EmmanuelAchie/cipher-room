create table rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  status text not null default 'lobby',  -- lobby, playing, won, lost
  duration_seconds int not null default 900,
  started_at timestamptz,
  hints_used int not null default 0,
  created_at timestamptz default now()
);

create table players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  name text not null,
  clue_role text,                         -- which clues this player sees
  joined_at timestamptz default now()
);

create table puzzle_progress (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  puzzle_id text not null,
  solved boolean not null default false,
  solved_at timestamptz,
  unique (room_id, puzzle_id)
);

-- Turn on realtime for the tables that need live updates
alter publication supabase_realtime add table rooms, players, puzzle_progress;



create or replace function start_game(room_code text)
returns void language sql as $$
  update rooms
  set status = 'playing', started_at = now()
  where code = room_code and status = 'lobby';
$$;

create or replace function server_now()
returns timestamptz language sql as $$
  select now();
$$;



create or replace function start_game(room_code text)
returns void language plpgsql as $$
declare rid uuid;
begin
  update rooms
  set status = 'playing', started_at = now()
  where code = room_code and status = 'lobby'
  returning id into rid;

  if rid is not null then
    update players p
    set clue_role = case when t.rn % 2 = 1 then 'A' else 'B' end
    from (
      select id, row_number() over (order by joined_at) as rn
      from players where room_id = rid
    ) t
    where p.id = t.id;
  end if;
end;
$$;

alter table rooms add column if not exists finished_at timestamptz;

create or replace function end_if_expired(room_code text)
returns text language plpgsql as $$
declare
  r rooms%rowtype;
  deadline timestamptz;
begin
  select * into r from rooms where code = room_code;
  if not found then return null; end if;

  if r.status = 'playing' then
    deadline := r.started_at + r.duration_seconds * interval '1 second';
    if now() >= deadline then
      update rooms
      set status = 'lost', finished_at = deadline
      where id = r.id and status = 'playing';
      return 'lost';
    end if;
  end if;

  return r.status;
end;
$$;

create or replace function submit_answer(room_code text, p_puzzle_id text, guess text)
returns boolean language plpgsql as $$
declare
  r rooms%rowtype;
  correct text;
  prereq text;
  total_puzzles int := 2;  -- update this when you add puzzles
  solved_count int;
begin
  select * into r from rooms where code = room_code and status = 'playing';
  if not found then return false; end if;

  -- Time already up? End the game and reject the answer.
  if now() >= r.started_at + r.duration_seconds * interval '1 second' then
    perform end_if_expired(room_code);
    return false;
  end if;

  correct := case p_puzzle_id
    when 'raven-key' then 'RAVEN'
    when 'candle-dial' then '7341'
    else null
  end;

  prereq := case p_puzzle_id
    when 'candle-dial' then 'raven-key'
    else null
  end;

  if correct is null then return false; end if;

  if prereq is not null and not exists (
    select 1 from puzzle_progress
    where room_id = r.id and puzzle_id = prereq and solved
  ) then
    return false;
  end if;

  if upper(trim(guess)) <> correct then return false; end if;

  insert into puzzle_progress (room_id, puzzle_id, solved, solved_at)
  values (r.id, p_puzzle_id, true, now())
  on conflict (room_id, puzzle_id)
  do update set solved = true, solved_at = now();

  select count(*) into solved_count
  from puzzle_progress where room_id = r.id and solved;

  if solved_count >= total_puzzles then
    update rooms set status = 'won', finished_at = now()
    where id = r.id and status = 'playing';
  end if;

  return true;
end;
$$;





-- Hints
create table if not exists hints (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  puzzle_id text not null,
  status text not null default 'requested',  -- requested, sent
  message text,
  requested_at timestamptz default now(),
  sent_at timestamptz
);

alter table hints enable row level security;
create policy "prototype open access" on hints for all using (true) with check (true);
alter publication supabase_realtime add table hints;

create or replace function request_hint(room_code text, p_puzzle_id text)
returns void language plpgsql as $$
declare r rooms%rowtype;
begin
  select * into r from rooms where code = room_code and status = 'playing';
  if not found then return; end if;

  if exists (
    select 1 from hints
    where room_id = r.id and puzzle_id = p_puzzle_id and status = 'requested'
  ) then
    return;
  end if;

  insert into hints (room_id, puzzle_id) values (r.id, p_puzzle_id);
end;
$$;

create or replace function send_hint(p_hint_id uuid, hint_message text)
returns void language plpgsql as $$
declare h hints%rowtype;
begin
  update hints
  set status = 'sent', message = hint_message, sent_at = now()
  where id = p_hint_id
    and status = 'requested'
    and exists (
      select 1 from rooms
      where rooms.id = hints.room_id and rooms.status = 'playing'
    )
  returning * into h;

  if found then
    update rooms set hints_used = hints_used + 1 where id = h.room_id;
  end if;
end;
$$;

-- Leaderboard: won games only, ranked client-side by adjusted_seconds
create or replace view leaderboard as
select
  r.code,
  (select string_agg(p.name, ', ' order by p.joined_at)
   from players p where p.room_id = r.id) as team,
  e.elapsed_seconds,
  r.hints_used,
  e.elapsed_seconds + r.hints_used * 60 as adjusted_seconds,
  r.finished_at
from rooms r
cross join lateral (
  select extract(epoch from (r.finished_at - r.started_at))::int as elapsed_seconds
) e
where r.status = 'won'
  and r.started_at is not null
  and r.finished_at is not null;

grant select on leaderboard to anon, authenticated;