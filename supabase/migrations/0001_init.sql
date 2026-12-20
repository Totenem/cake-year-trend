-- Year Cake: group cakes without accounts.
-- Security model: tables are locked (RLS on, no policies, no grants). All access goes through
-- SECURITY DEFINER functions that validate input and check the creator PIN.
-- Cakes are only reachable by their unguessable slug; there is no way to list cakes.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.cakes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null default '',
  design jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.cake_secrets (
  cake_id uuid primary key references public.cakes(id) on delete cascade,
  pin_hash text not null
);

create table if not exists public.toppers (
  id uuid primary key default gen_random_uuid(),
  cake_id uuid not null references public.cakes(id) on delete cascade,
  author text not null default '',
  shape text not null,
  color text not null,
  stick text not null default '#f4a3b8',
  text text not null default '',
  image_path text,
  x real not null,
  y real not null,
  created_at timestamptz not null default now()
);
create index if not exists toppers_cake_idx on public.toppers(cake_id, created_at);

alter table public.cakes enable row level security;
alter table public.cake_secrets enable row level security;
alter table public.toppers enable row level security;
revoke all on public.cakes, public.cake_secrets, public.toppers from anon, authenticated;

-- ---------------------------------------------------------------- helpers
create or replace function public._cake_id(p_slug text) returns uuid
language sql security definer set search_path = public as
$$ select id from public.cakes where slug = p_slug $$;

create or replace function public._pin_ok(p_slug text, p_pin text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  select s.pin_hash into h from public.cake_secrets s
    join public.cakes c on c.id = s.cake_id where c.slug = p_slug;
  if h is null or p_pin is null then return false; end if;
  return h = extensions.crypt(p_pin, h);
end $$;

revoke all on function public._cake_id(text) from public, anon, authenticated;
revoke all on function public._pin_ok(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------- API
create or replace function public.create_cake(p_title text, p_design jsonb, p_pin text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_slug text; v_id uuid;
begin
  if p_pin is null or length(p_pin) < 4 or length(p_pin) > 32 then
    raise exception 'GRP-011: PIN must be 4-32 characters';
  end if;
  if length(coalesce(p_title, '')) > 60 then raise exception 'GRP-012: Title too long'; end if;
  if p_design is null or length(p_design::text) > 2000 then raise exception 'GRP-013: Invalid design'; end if;
  v_slug := lower(translate(substr(encode(extensions.gen_random_bytes(12), 'base64'), 1, 12), '+/=', 'xyz'));
  insert into public.cakes (slug, title, design) values (v_slug, coalesce(p_title, ''), p_design) returning id into v_id;
  insert into public.cake_secrets (cake_id, pin_hash) values (v_id, extensions.crypt(p_pin, extensions.gen_salt('bf')));
  return v_slug;
end $$;

create or replace function public.get_cake(p_slug text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c public.cakes;
begin
  select * into c from public.cakes where slug = p_slug;
  if not found then return null; end if;
  return jsonb_build_object(
    'title', c.title,
    'design', c.design,
    'toppers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'author', t.author, 'shape', t.shape, 'color', t.color, 'stick', t.stick,
        'text', t.text, 'image_path', t.image_path, 'x', t.x, 'y', t.y) order by t.created_at)
      from public.toppers t where t.cake_id = c.id), '[]'::jsonb)
  );
end $$;

create or replace function public.add_topper(
  p_slug text, p_author text, p_shape text, p_color text, p_stick text,
  p_text text, p_image_path text, p_x real, p_y real
) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  v_id := public._cake_id(p_slug);
  if v_id is null then raise exception 'GRP-032: Cake not found'; end if;
  if (select count(*) from public.toppers where cake_id = v_id) >= 40 then
    raise exception 'GRP-033: This cake is full';
  end if;
  if p_shape not in ('heart','star','circle','cloud','square','diamond','flag') then
    raise exception 'GRP-034: Invalid shape';
  end if;
  if p_color !~ '^#[0-9a-fA-F]{6}$' or p_stick !~ '^#[0-9a-fA-F]{6}$' then
    raise exception 'GRP-035: Invalid color';
  end if;
  if length(coalesce(p_text, '')) > 160 or length(coalesce(p_author, '')) > 40 then
    raise exception 'GRP-036: Text too long';
  end if;
  if coalesce(p_text, '') = '' and p_image_path is null then
    raise exception 'GRP-037: Add text or a photo';
  end if;
  if p_image_path is not null and (left(p_image_path, length(p_slug) + 1) <> p_slug || '/' or length(p_image_path) > 120) then
    raise exception 'GRP-038: Invalid image path';
  end if;
  insert into public.toppers (cake_id, author, shape, color, stick, text, image_path, x, y)
  values (v_id, coalesce(p_author, ''), p_shape, p_color, p_stick, coalesce(p_text, ''), p_image_path,
          least(greatest(p_x, 0), 100), least(greatest(p_y, 0), 100));
end $$;

create or replace function public.check_pin(p_slug text, p_pin text) returns boolean
language sql security definer set search_path = public, extensions as
$$ select public._pin_ok(p_slug, p_pin) $$;

create or replace function public.delete_topper(p_slug text, p_pin text, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public._pin_ok(p_slug, p_pin) then raise exception 'GRP-051: Wrong PIN'; end if;
  delete from public.toppers where id = p_id and cake_id = public._cake_id(p_slug);
end $$;

create or replace function public.move_topper(p_slug text, p_pin text, p_id uuid, p_x real, p_y real) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public._pin_ok(p_slug, p_pin) then raise exception 'GRP-061: Wrong PIN'; end if;
  update public.toppers set x = least(greatest(p_x, 0), 100), y = least(greatest(p_y, 0), 100)
    where id = p_id and cake_id = public._cake_id(p_slug);
end $$;

grant execute on function
  public.create_cake(text, jsonb, text),
  public.get_cake(text),
  public.add_topper(text, text, text, text, text, text, text, real, real),
  public.check_pin(text, text),
  public.delete_topper(text, text, uuid),
  public.move_topper(text, text, uuid, real, real)
to anon, authenticated;

-- ---------------------------------------------------------------- photo storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('topper-images', 'topper-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "topper images anon upload" on storage.objects;
create policy "topper images anon upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'topper-images');
