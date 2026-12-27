create table if not exists stores (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  intro text,
  logo_url text,
  banner_url text,
  stripe_account_id text,
  booking_url text,
  membership_intro text,
  contact_email text,
  created_at timestamptz not null default now()
);

create table if not exists store_products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  kind text not null check (kind in ('digital', 'membership', 'external')),
  title text not null,
  description text,
  price_cents integer not null default 0,
  image_url text,
  file_path text,
  external_url text,
  stripe_price_id text,
  active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists store_sessions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  title text not null,
  starts_at timestamptz,
  zoom_url text,
  details text,
  recording_url text,
  created_at timestamptz not null default now()
);

alter table stores enable row level security;
alter table store_products enable row level security;
alter table store_sessions enable row level security;

insert into storage.buckets (id, name, public) values ('store-files', 'store-files', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('store-images', 'store-images', true) on conflict (id) do nothing;

alter table stores add column if not exists hero_title text;
alter table stores add column if not exists hero_subtitle text;
alter table stores add column if not exists quote text;
alter table stores add column if not exists quote_by text;
alter table stores add column if not exists hero_front_url text;
alter table stores add column if not exists hero_tagline text;

insert into stores (slug, name, intro, banner_url, hero_front_url, hero_title, hero_subtitle, hero_tagline)
values ('dorraine-ministry','Dorraine Ministry','This store was born from a quiet whisper and a deep well of love.','/stores/dorraine-ministry/hero-back.jpg','/stores/dorraine-ministry/hero-front.webp','Faith, a Way','of Life','Know who you are in Christ, and grow confident in your own walk with God.')
on conflict (slug) do nothing;

insert into store_products (store_id, kind, title, price_cents, image_url, active, position)
select (select id from stores where slug='dorraine-ministry'), 'external', t, p, i, true, n from (values
  ('PRAYER OF FIRE', 1599, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/IMG_7793_ad89f61a-5cdb-45ef-ae30-d0a6555e9726.jpg', 1),
  ('Peace & Gratitude Workshop - 7 Weeks Workshop', 8999, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/IMG_7642_1.jpg', 2),
  ('Life Is Word Bible Study Journal', 1599, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Life-Is-Word-Bible-Study-Journal.jpg', 3),
  ('45 DAYS OF PEACE & GRATITUDE IN CHRIST', 1599, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/45-DAYS-OF-PEACE-_-GRATITUDE-IN-CHRIST.jpg', 4),
  ('A Scripture-Filled Journal to Ignite Your Love for God''s Word', 1499, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/A-Scripture-Filled-Journal-to-Ignite-Your-Love-for-God_s-Word.jpg', 5),
  ('The Ultimate Sermon Note-Taking Journal', 1359, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/The-Ultimate-Sermon-Note-Taking-Journal.jpg', 6),
  ('A Journal for Your Journey with the Living God', 2200, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Journey-with-the-Living-God.png', 7),
  ('"I Am a Prayer Warrior Too" – A Prayer Journal for Little Boys', 1200, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Prayer-Journal-for-Little-Boys.png', 8),
  ('"I Can Pray" – A Confidence-Building Prayer Journal for Little Girls', 1200, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Prayer-Journal-for-Little-Girls.png', 9),
  ('A Prayer Journal Designed to Deepen Your Connection with God', 1299, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Journal-Designed-to-Deepen.png', 10),
  ('Draw Me Closer - Scripture Illustration Color Journal', 1799, 'https://cdn.shopify.com/s/files/1/0754/7856/5104/files/Dorraine-mockup.png', 11)
) as v(t, p, i, n)
where not exists (select 1 from store_products sp join stores st on st.id=sp.store_id where st.slug='dorraine-ministry');

alter table stores add column if not exists owner_email text;

create table if not exists store_members (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  email text not null,
  name text,
  role text,
  tags text[] not null default '{}',
  last_seen timestamptz,
  created_at timestamptz not null default now(),
  unique (store_id, email)
);
alter table store_members enable row level security;

-- Community: posts (with carousels), likes, saves and comments; the owner chooses who can post.
alter table stores add column if not exists who_can_post text not null default 'owner';
create table if not exists store_posts (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  author_email text not null,
  caption text,
  media jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create table if not exists store_post_likes (post_id uuid not null references store_posts(id) on delete cascade, email text not null, primary key (post_id, email));
create table if not exists store_post_saves (post_id uuid not null references store_posts(id) on delete cascade, email text not null, primary key (post_id, email));
create table if not exists store_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references store_posts(id) on delete cascade,
  email text not null,
  body text not null,
  created_at timestamptz not null default now()
);
alter table store_posts enable row level security;
alter table store_post_likes enable row level security;
alter table store_post_saves enable row level security;
alter table store_post_comments enable row level security;

alter table stores add column if not exists live_url text;
alter table stores add column if not exists live_since timestamptz;
alter table stores add column if not exists allow_gift boolean default false;
alter table stores add column if not exists page jsonb;
alter table store_products add column if not exists access text not null default 'paid';
alter table store_products add column if not exists stock int;
alter table store_products add column if not exists collection text;
alter table store_products add column if not exists category text;
alter table store_products add column if not exists vendor text;
alter table store_products add column if not exists sku text;
alter table store_products add column if not exists cost_cents int;
alter table store_products add column if not exists low_stock_at int;
alter table store_products add column if not exists barcode text;
alter table store_products add column if not exists location text;
alter table store_products add column if not exists variants jsonb;
create table if not exists store_clients (id uuid primary key default gen_random_uuid(), store_id uuid not null references stores(id) on delete cascade, name text not null, email text, phone text, notes text, created_at timestamptz not null default now());
alter table store_clients enable row level security;
alter table store_products add column if not exists sale_cents int;
alter table stores add column if not exists emails jsonb;
alter table stores add column if not exists returns_policy text;
alter table stores add column if not exists collect_tax boolean default false;

-- Members can sign in with a password (stored only as a salted hash).
alter table store_members add column if not exists password_hash text;

-- Community back office: a content planner for posts, events members can say they're coming to,
-- the community's own settings and emails.
alter table store_posts add column if not exists publish_at timestamptz;
alter table store_posts add column if not exists pinned boolean not null default false;
alter table store_posts add column if not exists hidden boolean not null default false;
alter table store_posts add column if not exists draft boolean not null default false;
alter table store_sessions add column if not exists place text;
alter table store_sessions add column if not exists reminder_sent_at timestamptz;
create table if not exists store_rsvps (session_id uuid not null references store_sessions(id) on delete cascade, email text not null, created_at timestamptz not null default now(), primary key (session_id, email));
alter table store_rsvps enable row level security;
alter table stores add column if not exists community jsonb;
alter table store_members add column if not exists miss_sent_at timestamptz;
alter table store_members add column if not exists ended_sent_at timestamptz;

-- How often a membership charges (once, week, month, 3month, 6month, year). Blank means every month.
alter table store_products add column if not exists billing text;

-- Store owners' passwords for signing in to their back office. Only salted hashes, only readable by the server.
create table if not exists store_owner_auth (
  store_id uuid primary key references stores(id) on delete cascade,
  password_hash text not null,
  updated_at timestamptz default now()
);
alter table store_owner_auth enable row level security;

-- Two-step sign-in (authenticator app) for store owners; secrets are stored encrypted.
alter table store_owner_auth alter column password_hash drop not null;
alter table store_owner_auth add column if not exists totp_secret text;
alter table store_owner_auth add column if not exists totp_pending text;

-- Booking (Dec 2026): services, team, appointments, client notes and photos, service plans, VIP.
create table if not exists store_services (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  category text not null default 'Services',
  name text not null,
  description text,
  minutes int not null default 60,
  price_cents int not null default 0,
  vip_price_cents int,
  deposit_cents int not null default 0,
  active boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);
alter table store_services enable row level security;
create table if not exists store_staff (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  name text not null,
  role text,
  email text,
  phone text,
  photo_url text,
  is_owner boolean not null default false,
  hours jsonb,
  service_ids uuid[] not null default '{}',
  active boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);
alter table store_staff enable row level security;
create table if not exists store_appointments (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  service_id uuid references store_services(id) on delete set null,
  staff_id uuid references store_staff(id) on delete set null,
  client_id uuid references store_clients(id) on delete set null,
  service_name text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'confirmed',
  price_cents int not null default 0,
  deposit_cents int not null default 0,
  paid_cents int not null default 0,
  stripe_session text,
  hold_until timestamptz,
  source text not null default 'owner',
  notes text,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now()
);
alter table store_appointments enable row level security;
create index if not exists store_appointments_when on store_appointments (store_id, starts_at);
create table if not exists store_client_notes (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  client_id uuid not null references store_clients(id) on delete cascade,
  kind text not null default 'note',
  body text not null,
  created_at timestamptz not null default now()
);
alter table store_client_notes enable row level security;
create table if not exists store_client_photos (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  client_id uuid not null references store_clients(id) on delete cascade,
  url text not null,
  caption text,
  created_at timestamptz not null default now()
);
alter table store_client_photos enable row level security;
create table if not exists store_service_plans (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  name text not null,
  description text,
  price_cents int not null default 0,
  every text not null default 'month',
  includes jsonb not null default '[]',
  active boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);
alter table store_service_plans enable row level security;
alter table store_clients add column if not exists tier text;
alter table store_clients add column if not exists photo_url text;
alter table store_clients add column if not exists referred_by uuid references store_clients(id) on delete set null;
alter table store_appointments add column if not exists booked_by uuid references store_clients(id) on delete set null;
-- Salon supplies she uses (not for sale), counted inside Booking.
create table if not exists store_supplies (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  name text not null,
  category text,
  count int not null default 0,
  low_at int not null default 2,
  created_at timestamptz not null default now()
);
alter table store_supplies enable row level security;
alter table store_supplies add column if not exists cost_cents int;
-- Each time she restocks: how many and what she paid, so her expenses add up on their own.
create table if not exists store_supply_buys (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  supply_id uuid references store_supplies(id) on delete set null,
  name text not null,
  qty int not null default 1,
  total_cents int not null default 0,
  bought_at timestamptz not null default now()
);
alter table store_supply_buys enable row level security;
alter table store_services add column if not exists image_url text;

-- Design Studio templates: a finished store page saved by the Marvberry team (photos taken out),
-- so new owners can start from it. Only the server reads and writes these.
create table if not exists studio_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'beauty',
  studio jsonb not null,
  from_store uuid,
  created_at timestamptz not null default now()
);
alter table studio_templates enable row level security;

-- How a words-only community post is set: editorial, statement, ink, sand or frame.
alter table store_posts add column if not exists look text;

-- Community groups: members see every group; the owner decides whether each is open or by request.
create table if not exists store_groups (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  name text not null,
  about text,
  access text not null default 'request' check (access in ('open', 'request')),
  position int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists store_group_members (
  group_id uuid not null references store_groups(id) on delete cascade,
  email text not null,
  status text not null default 'pending' check (status in ('pending', 'in')),
  created_at timestamptz not null default now(),
  primary key (group_id, email)
);
alter table store_posts add column if not exists group_id uuid references store_groups(id) on delete cascade;
alter table store_groups enable row level security;
alter table store_group_members enable row level security;

-- How a store shows up on Google: search title and description, site icon, address, phone and hours.
alter table stores add column if not exists seo jsonb;

-- The team's Design Studio: templates can be hidden from owners while they're being made.
alter table studio_templates add column if not exists published boolean not null default true;
alter table studio_templates add column if not exists updated_at timestamptz not null default now();
