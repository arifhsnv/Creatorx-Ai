-- ================================
-- UUID Extension aktivləşdir
-- ================================
create extension if not exists "pgcrypto";

-- ================================
-- Əvvəlki cədvəlləri sil (reset)
-- ================================
drop table if exists email_journey_state cascade;
drop table if exists email_suppressions cascade;
drop table if exists email_events cascade;
drop table if exists email_queue cascade;
drop table if exists email_templates cascade;
drop table if exists app_events cascade;
drop table if exists publishes cascade;
drop table if exists projects cascade;
drop table if exists profiles cascade;

-- ================================
-- Users cədvəli
-- ================================
create table profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  full_name text not null,
  timezone text not null,
  marketing_opt_in boolean not null default true,
  created_at timestamptz not null default now()
);

-- ================================
-- Projects cədvəli
-- ================================
create table projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- ================================
-- Publishes cədvəli
-- ================================
create table publishes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

-- ================================
-- App events cədvəli
-- ================================
create table app_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null,
  meta jsonb not null default '{}',
  occurred_at timestamptz not null default now()
);

-- ================================
-- Email templates cədvəli
-- ================================
create table email_templates (
  key text not null,
  variant text not null default 'default',
  subject text not null,
  html text not null,
  updated_at timestamptz not null default now(),
  primary key (key, variant)
);

-- ================================
-- Email queue cədvəli və email_status tipi
-- ================================
DO $$
BEGIN
   IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'email_status') THEN
      CREATE TYPE email_status AS ENUM ('pending','sending','sent','failed','canceled');
   END IF;
END$$;

create table email_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  template_key text not null,
  variant text not null default 'default',
  payload jsonb not null default '{}',
  send_after timestamptz not null,
  status email_status not null default 'pending',
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  foreign key (template_key, variant) references email_templates(key, variant)
);

-- ================================
-- Email events cədvəli
-- ================================
create table email_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  provider_id text,
  type text not null,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ================================
-- Suppressions cədvəli
-- ================================
create table email_suppressions (
  user_id uuid primary key references profiles(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);

-- ================================
-- Journey state cədvəli
-- ================================
create table email_journey_state (
  user_id uuid primary key references profiles(id) on delete cascade,
  journey_key text not null,
  step_no int not null default 0,
  last_advanced_at timestamptz not null default now(),
  data jsonb not null default '{}'
);

-- ================================
-- Batch claim helper funksiyası
-- ================================
create or replace function claim_email_batch(batch_size int)
returns setof email_queue
language sql as $$
with cte as (
  select id from email_queue
  where status = 'pending'
  and send_after <= now()
  order by send_after asc
  limit batch_size
  for update skip locked
)
update email_queue q
set status = 'sending'
from cte
where q.id = cte.id
returning q.*;
$$;

-- ================================
-- Seed email templates
-- ================================
insert into email_templates (key, variant, subject, html) values
('welcome_day0', 'A', 'Welcome to CreatorX — make your first video today', '<p>Hello {{name}}, welcome!</p>'),
('welcome_day0', 'B', 'You’re in! 1 prompt → your first video', '<p>Hello {{name}}, welcome!</p>'),
('welcome_day2', 'default', 'Need a hand? 3 prompts that always work', '<p>{{name}}, try these prompts!</p>'),
('welcome_day6', 'default', 'Publish checklist: thumbnails, pacing, SEO', '<p>{{name}}, here is your checklist!</p>'),
('congrats_first_publish', 'default', '🎉 Nice! Your first CreatorX publish', '<p>Congrats {{name}}!</p>');
