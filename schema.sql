-- PROPOSED SCHEMA ONLY. FounderReach does NOT use a database today.
-- The running app keeps the profile, drafts and tracker in the browser (localStorage) and reads startups from data/startups.json.
-- This file shows how the same data could move to PostgreSQL (for example Supabase) if the app ever needs accounts and sync.
-- It has not been run against a database.

create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now()
);

create table profiles (
  user_id uuid primary key references users(id) on delete cascade,
  full_name text not null,
  phone text,
  education text not null default '',
  skills text[] not null default '{}',
  projects jsonb not null default '[]',           -- [{ title, description }]
  experience jsonb not null default '[]',
  career_interests text[] not null default '{}',
  preferred_role text not null default '',
  preferred_location text not null default '',
  preferred_stages text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table startups (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  company_name text not null,
  description text not null,
  website text not null,
  sector text not null,
  headquarters text not null,
  startup_stage text not null default 'Unknown',
  skills text[] not null default '{}',
  source_urls text[] not null check (cardinality(source_urls) > 0),
  source_notes text not null,
  last_verified_at date
);

create table founders (
  id uuid primary key default gen_random_uuid(),
  startup_id text not null references startups(id) on delete cascade,
  name text not null,
  role text not null,
  linkedin_url text,
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  email_verification_status text not null default 'unknown'
    check (email_verification_status in ('unknown','syntax_valid','mx_valid','verified','invalid')),
  email_verified_at timestamptz,
  check (email is not null or email_verification_status = 'unknown')
);

create table match_results (
  user_id uuid not null references users(id) on delete cascade,
  startup_id text not null references startups(id) on delete cascade,
  score smallint not null check (score between 0 and 100),
  breakdown jsonb not null,                        -- the six weighted factors and their notes
  computed_at timestamptz not null default now(),
  primary key (user_id, startup_id)
);

create table email_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  startup_id text not null references startups(id),
  style text not null check (style in ('professional','friendly')),
  subject text not null check (subject <> '' and subject !~ '[\r\n]'),
  body text not null check (body <> ''),
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table outreach_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  draft_id uuid references email_drafts(id) on delete set null,
  startup_id text not null references startups(id),
  status text not null default 'Draft'
    check (status in ('Draft','Reviewed','Test Sent','Contacted','Replied','Interview','Rejected','Archived')),
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table activity_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references users(id) on delete cascade,
  record_id uuid references outreach_records(id) on delete cascade,
  action text not null,                            -- e.g. 'status_changed', 'note_edited'
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index on founders (startup_id);
create index on match_results (user_id, score desc);
create index on email_drafts (user_id, updated_at desc);
create index on outreach_records (user_id, status);
create index on activity_logs (user_id, created_at desc);
