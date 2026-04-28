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
  pinned boolean default false,
  archived boolean default false,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

-- create indexes for better query performance
create index if not exists idx_notes_user_id on notes(user_id);
create index if not exists idx_users_email on users(email);
create index if not exists idx_notes_created_at on notes(created_at desc);

-- enable row level security
alter table users enable row level security;
alter table notes enable row level security;

-- users can only see their own data (using custom JWT userId claim)
create policy "users_can_read_own_data" on users
  for select using ((auth.jwt() ->> 'userId')::uuid = id);

-- users can update their own data (using custom JWT userId claim)
create policy "users_can_update_own_data" on users
  for update using ((auth.jwt() ->> 'userId')::uuid = id);

-- users can only see their own notes (using custom JWT userId claim)
create policy "users_can_read_own_notes" on notes
  for select using ((auth.jwt() ->> 'userId')::uuid = user_id);

-- users can create notes (using custom JWT userId claim)
create policy "users_can_create_notes" on notes
  for insert with check ((auth.jwt() ->> 'userId')::uuid = user_id);

-- users can update their own notes (using custom JWT userId claim)
create policy "users_can_update_own_notes" on notes
  for update using ((auth.jwt() ->> 'userId')::uuid = user_id);

-- users can delete their own notes (using custom JWT userId claim)
create policy "users_can_delete_own_notes" on notes
  for delete using ((auth.jwt() ->> 'userId')::uuid = user_id);
