-- Safe to run again: every statement only creates what is missing.
create table if not exists settings (key text primary key, value text not null);

create table if not exists images (id text primary key, created_at timestamptz not null default now());

create table if not exists watches (
  id serial primary key,
  slug text not null unique,
  name text not null,
  brand text not null,
  reference text not null default '',
  gender text not null default 'men' check (gender in ('men', 'women', 'unisex')),
  price integer not null check (price > 0),
  mrp integer,
  warranty text not null default '',
  bill boolean not null default false,
  description text not null default '',
  specs text not null default '',
  status text not null default 'in_shop' check (status in ('in_shop', 'on_order', 'sold', 'hidden')),
  order_days integer,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists watch_images (
  watch_id integer not null references watches (id) on delete cascade,
  image_id text not null,
  position integer not null,
  primary key (watch_id, image_id)
);

create table if not exists collections (
  id serial primary key,
  slug text not null unique,
  title text not null,
  description text not null default '',
  image_id text,
  visible boolean not null default true
);

create table if not exists collection_watches (
  collection_id integer not null references collections (id) on delete cascade,
  watch_id integer not null references watches (id) on delete cascade,
  primary key (collection_id, watch_id)
);

-- collection_id has no foreign key on purpose: deleting a collection switches its offer off
-- in code, so an offer can never widen to every watch by itself.
create table if not exists promos (
  id serial primary key,
  title text not null,
  body text not null default '',
  percent integer not null default 0,
  collection_id integer,
  image_id text,
  starts_on text not null,
  ends_on text not null,
  active boolean not null default true
);

-- A list of watches someone sent or shared. It never holds a name or phone number.
create table if not exists carts (
  code text primary key,
  items jsonb not null,
  ref text not null default '',
  sent boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
create index if not exists carts_created on carts (created_at desc);

-- Daily counts of what people do, without saying who.
create table if not exists stats (
  day text not null,
  kind text not null,
  key text not null,
  n integer not null default 0,
  primary key (day, kind, key)
);

create table if not exists limits (
  key text not null,
  slot bigint not null,
  n integer not null default 0,
  expires_at timestamptz not null,
  primary key (key, slot)
);

-- Added for the shop's own bookkeeping. `cost` is private and never leaves the admin.
alter table watches add column if not exists pieces integer not null default 1 check (pieces >= 0);
alter table watches add column if not exists cost integer;
-- In the Bin since then. It is emptied after 30 days.
alter table watches add column if not exists deleted_at timestamptz;

alter table carts add column if not exists status text not null default 'new' check (status in ('new', 'talking', 'sold', 'lost'));
alter table carts add column if not exists note text not null default '';

-- One row for each piece sold. The title and price stay as they were on that day.
create table if not exists sales (
  id serial primary key,
  watch_id integer,
  title text not null,
  price integer not null check (price > 0),
  cost integer,
  took integer not null default 0,
  source text not null default 'shop',
  note text not null default '',
  sold_on text not null
);
create index if not exists sales_day on sales (sold_on desc);

-- Where the dial is in a photo, and what the photo shows.
alter table images add column if not exists frame text not null default '';
alter table watch_images add column if not exists kind text not null default '';

-- 2026-12-26: one short video for each watch. The number is that of its still picture in `images`; the film is stored beside it.
alter table watches add column if not exists video text not null default '';
