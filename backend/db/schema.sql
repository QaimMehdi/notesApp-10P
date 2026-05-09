-- users table
create table if not exists users (
  id uuid default gen_random_uuid() primary key,
  email varchar(255) not null unique,
  password_hash varchar(255), -- Made nullable
  full_name varchar(255),
  auth_user_id uuid unique,
  created_at timestamp default now(),
  updated_at timestamp default now()
);

create index if not exists idx_users_auth_user_id on users(auth_user_id);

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

-- users can only see their own data (using Supabase auth user id)
create policy "users_can_read_own_data" on users
  for select using (auth_user_id = auth.uid());

-- allow first-time linkage for migrated users by matching auth email
create policy "users_can_read_own_email_row" on users
  for select using (lower(email) = lower(auth.jwt() ->> 'email'));

-- users can update their own data (using Supabase auth user id)
create policy "users_can_update_own_data" on users
  for update using (auth_user_id = auth.uid());

-- allow linking legacy rows that have no auth_user_id yet
create policy "users_can_link_legacy_row" on users
  for update
  using (
    auth_user_id is null
    and lower(email) = lower(auth.jwt() ->> 'email')
  )
  with check (auth_user_id = auth.uid());

-- allow trigger to insert new users
create policy "users_can_insert_via_trigger" on users
  for insert with check (true);

-- users can only see their own notes (using Supabase auth user id)
create policy "users_can_read_own_notes" on notes
  for select using (exists (
    select 1
    from users
    where users.id = user_id
      and users.auth_user_id = auth.uid()
  ));

-- users can create notes (using Supabase auth user id)
create policy "users_can_create_notes" on notes
  for insert with check (exists (
    select 1
    from users
    where users.id = user_id
      and users.auth_user_id = auth.uid()
  ));

-- users can update their own notes (using Supabase auth user id)
create policy "users_can_update_own_notes" on notes
  for update using (exists (
    select 1
    from users
    where users.id = user_id
      and users.auth_user_id = auth.uid()
  ));

-- users can delete their own notes (using Supabase auth user id)
create policy "users_can_delete_own_notes" on notes
  for delete using (exists (
    select 1
    from users
    where users.id = user_id
      and users.auth_user_id = auth.uid()
  ));

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_user_id uuid;
  incoming_full_name text;
begin
  -- Extract full_name from metadata (try both snake_case and camelCase)
  incoming_full_name := nullif(
    trim(
      coalesce(
        new.raw_user_meta_data ->> 'full_name',
        new.raw_user_meta_data ->> 'fullName',
        ''
      )
    ),
    ''
  );

  -- Check if user with this email already exists
  select id into existing_user_id
  from public.users
  where email = new.email
  limit 1;

  if existing_user_id is not null then
    -- Link existing user to auth account
    update public.users
    set auth_user_id = new.id,
        full_name = coalesce(incoming_full_name, full_name),
        updated_at = now()
    where id = existing_user_id;
  else
    -- Create new user record
    insert into public.users (email, full_name, auth_user_id)
    values (new.email, incoming_full_name, new.id)
    on conflict (email) do update
    set auth_user_id = excluded.auth_user_id,
        full_name = coalesce(excluded.full_name, public.users.full_name),
        updated_at = now();
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();
