-- users table
create table if not exists users (
  id uuid default gen_random_uuid() primary key,
  email varchar(255) not null unique,
  password_hash varchar(255) not null,
  full_name varchar(255),
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- notes table
create table if not exists notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references users(id) on delete cascade,
  title varchar(255) not null,
  content text,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- create indexes for better query performance
create index if not exists idx_notes_user_id on notes(user_id);
create index if not exists idx_users_email on users(email);
create index if not exists idx_notes_created_at on notes(created_at desc);

-- DISABLE Row Level Security (this backend uses custom JWT auth, not Supabase Auth)
-- RLS policies using auth.uid() don't work with custom auth via anon key
alter table users disable row level security;
alter table notes disable row level security;
