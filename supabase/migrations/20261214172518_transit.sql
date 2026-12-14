create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create function private.touch() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 80),
  preferred_language text not null default 'ar' check (preferred_language in ('ar','fr','en')),
  role text not null default 'PASSENGER' check (role in ('PASSENGER','DRIVER','ADMIN')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
create trigger touch before update on public.profiles for each row execute function private.touch();

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null, name_fr text not null, name_en text not null, center extensions.geography(point,4326) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.cities enable row level security;
revoke all on public.cities from public, anon, authenticated;
create trigger touch before update on public.cities for each row execute function private.touch();

create table public.transport_operators (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.transport_operators enable row level security;
revoke all on public.transport_operators from public, anon, authenticated;
create trigger touch before update on public.transport_operators for each row execute function private.touch();

create table public.drivers (
  id uuid primary key references public.profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.drivers enable row level security;
revoke all on public.drivers from public, anon, authenticated;
create trigger touch before update on public.drivers for each row execute function private.touch();

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null references public.transport_operators,
  code text not null, unique(operator_id,code),
  kind text default 'bus' not null check(kind in ('bus','metro','tram','train','other')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.vehicles enable row level security;
revoke all on public.vehicles from public, anon, authenticated;
create trigger touch before update on public.vehicles for each row execute function private.touch();

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null references public.transport_operators,
  city_id uuid not null references public.cities,
  number text not null, name_ar text not null, name_fr text not null, name_en text not null,
  origin text not null, destination text not null, direction text not null,
  active boolean not null default true, unique(operator_id,city_id,number,direction),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.routes enable row level security;
revoke all on public.routes from public, anon, authenticated;
create trigger touch before update on public.routes for each row execute function private.touch();
create index on public.routes(city_id);

create table public.route_shapes (
  id uuid primary key default gen_random_uuid(),
  route_id uuid unique not null references public.routes on delete cascade,
  path extensions.geometry(linestring,4326) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.route_shapes enable row level security;
revoke all on public.route_shapes from public, anon, authenticated;
create trigger touch before update on public.route_shapes for each row execute function private.touch();

create table public.stops (
  id uuid primary key default gen_random_uuid(),
  city_id uuid not null references public.cities, name_ar text not null, name_fr text not null, name_en text not null,
  location extensions.geography(point,4326) not null, accessible boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.stops enable row level security;
revoke all on public.stops from public, anon, authenticated;
create trigger touch before update on public.stops for each row execute function private.touch();
create index on public.stops(city_id);

create table public.route_stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes on delete cascade,
  stop_id uuid not null references public.stops, position integer not null check(position>0),
  unique(route_id,position),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.route_stops enable row level security;
revoke all on public.route_stops from public, anon, authenticated;
create trigger touch before update on public.route_stops for each row execute function private.touch();
create index on public.route_stops(stop_id);

create table public.service_calendars (
  id uuid primary key default gen_random_uuid(),
  from_date date not null, to_date date not null check(to_date>=from_date),
  weekdays bit(7) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.service_calendars enable row level security;
revoke all on public.service_calendars from public, anon, authenticated;
create trigger touch before update on public.service_calendars for each row execute function private.touch();

create table public.driver_assignments (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers,
  vehicle_id uuid not null references public.vehicles,
  route_id uuid not null references public.routes,
  valid_from timestamptz not null default now(), valid_until timestamptz,
  check(valid_until>valid_from), unique(id,vehicle_id,driver_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.driver_assignments enable row level security;
revoke all on public.driver_assignments from public, anon, authenticated;
create trigger touch before update on public.driver_assignments for each row execute function private.touch();
create index on public.driver_assignments(driver_id);
create index on public.driver_assignments(vehicle_id);
create index on public.driver_assignments(route_id);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null, vehicle_id uuid not null, driver_id uuid not null,
  foreign key(assignment_id,vehicle_id,driver_id) references public.driver_assignments(id,vehicle_id,driver_id),
  calendar_id uuid references public.service_calendars,
  started_at timestamptz not null default now(), ended_at timestamptz check(ended_at>=started_at),
  unique(id,vehicle_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.trips enable row level security;
revoke all on public.trips from public, anon, authenticated;
create trigger touch before update on public.trips for each row execute function private.touch();
create index on public.trips(calendar_id);

create table public.live_positions (
  vehicle_id uuid primary key references public.vehicles,
  route_id uuid not null references public.routes,
  trip_id uuid not null, foreign key(trip_id,vehicle_id) references public.trips(id,vehicle_id),
  latitude double precision not null check(latitude between -90 and 90),
  longitude double precision not null check(longitude between -180 and 180),
  heading real check(heading>=0 and heading<360),
  speed_kmh real check(speed_kmh between 0 and 150), accuracy_m real not null check(accuracy_m between 0 and 100),
  recorded_at timestamptz not null, source text not null check(source in ('driver_phone','simulator','device','operator')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.live_positions enable row level security;
revoke all on public.live_positions from public, anon, authenticated;
create trigger touch before update on public.live_positions for each row execute function private.touch();
create index on public.live_positions(route_id);

create table public.position_history (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips,
  location extensions.geography(point,4326) not null,
  recorded_at timestamptz not null, unique(trip_id,recorded_at),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.position_history enable row level security;
revoke all on public.position_history from public, anon, authenticated;
create trigger touch before update on public.position_history for each row execute function private.touch();

create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  stop_id uuid references public.stops on delete cascade, route_id uuid references public.routes on delete cascade,
  check(num_nonnulls(route_id,stop_id)=1), unique(user_id,stop_id), unique(user_id,route_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.favorites enable row level security;
revoke all on public.favorites from public, anon, authenticated;
create trigger touch before update on public.favorites for each row execute function private.touch();
create index on public.favorites(stop_id);
create index on public.favorites(route_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete set null, body text not null check(length(trim(body)) between 1 and 1000),
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.reports enable row level security;
revoke all on public.reports from public, anon, authenticated;
create trigger touch before update on public.reports for each row execute function private.touch();
create index on public.reports(user_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  message text not null, read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
create trigger touch before update on public.notifications for each row execute function private.touch();
create index on public.notifications(user_id);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles on delete set null,
  operation text not null, resource text not null, resource_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from public, anon, authenticated;
create trigger touch before update on public.audit_logs for each row execute function private.touch();
create index on public.audit_logs(actor_id);

create index on public.trips(assignment_id);
create index on public.trips(driver_id);
create index on public.trips(vehicle_id);
create unique index active_driver on public.trips(driver_id) where ended_at is null;
create unique index active_vehicle on public.trips(vehicle_id) where ended_at is null;
create index on public.live_positions(trip_id);
create index on public.stops using gist(location);
create index on public.route_shapes using gist(path);
create index on public.position_history(recorded_at);
create index on public.live_positions using gist((extensions.st_setsrid(extensions.st_makepoint(longitude, latitude),4326)::extensions.geography));

create function private.on_signup() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,display_name,preferred_language)
  values (new.id,coalesce(nullif(left(trim(new.raw_user_meta_data->>'display_name'),80),''),'Passenger'),
    case when new.raw_user_meta_data->>'language' in ('ar','en','fr') then new.raw_user_meta_data->>'language' else 'ar' end);
  return new;
end $$;
revoke execute on function private.on_signup() from public, anon, authenticated;
create trigger create_passenger after insert on auth.users for each row execute function private.on_signup();

create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt())->>'aal'='aal2',false)
    and exists(select 1 from public.profiles where id=(select auth.uid()) and role='ADMIN')
$$;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

grant select on public.profiles,public.drivers,public.driver_assignments,public.trips,public.audit_logs to authenticated;
grant update(display_name,preferred_language) on public.profiles to authenticated;
grant insert(id) on public.drivers to authenticated;
create policy own_profile on public.profiles for select to authenticated using(id=(select auth.uid()) or (select private.is_admin()));
create policy edit_profile on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy apply on public.drivers for insert to authenticated with check(id=(select auth.uid()) and status='pending');
create policy own_application on public.drivers for select to authenticated using(id=(select auth.uid()) or (select private.is_admin()));
create policy assignments on public.driver_assignments for select to authenticated using(driver_id=(select auth.uid()) or (select private.is_admin()));
create policy journeys on public.trips for select to authenticated using(driver_id=(select auth.uid()) or (select private.is_admin()));
create policy audit on public.audit_logs for select to authenticated using((select private.is_admin()));

grant select on public.cities to authenticated;
create policy read_transit on public.cities for select to authenticated using((select auth.uid()) is not null);
grant select on public.transport_operators to authenticated;
create policy read_transit on public.transport_operators for select to authenticated using((select auth.uid()) is not null);
grant select on public.routes to authenticated;
create policy read_transit on public.routes for select to authenticated using((select auth.uid()) is not null);
grant select on public.stops to authenticated;
create policy read_transit on public.stops for select to authenticated using((select auth.uid()) is not null);
grant select on public.route_stops to authenticated;
create policy read_transit on public.route_stops for select to authenticated using((select auth.uid()) is not null);
grant select on public.route_shapes to authenticated;
create policy read_transit on public.route_shapes for select to authenticated using((select auth.uid()) is not null);
grant select on public.service_calendars to authenticated;
create policy read_transit on public.service_calendars for select to authenticated using((select auth.uid()) is not null);
grant select on public.live_positions to authenticated;
create policy read_transit on public.live_positions for select to authenticated using((select auth.uid()) is not null);

grant select on public.vehicles to authenticated;
create policy fleet on public.vehicles for select to authenticated using((select private.is_admin()) or
  exists(select from public.driver_assignments a where a.vehicle_id=vehicles.id and a.driver_id=(select auth.uid())));
grant select,delete on public.favorites to authenticated;
grant insert(user_id,route_id,stop_id) on public.favorites to authenticated;
create policy own_favorites on public.favorites to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
grant select on public.reports,public.notifications to authenticated;
grant insert(user_id,body) on public.reports to authenticated;
grant update(read_at) on public.notifications to authenticated;
create policy own_notifications on public.notifications to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy read_reports on public.reports for select to authenticated using(user_id=(select auth.uid()) or (select private.is_admin()));
create policy submit on public.reports for insert to authenticated with check(user_id=(select auth.uid()));
