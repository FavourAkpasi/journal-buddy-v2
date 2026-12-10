-- Enable pgvector extension
create extension if not exists vector;

-- Create profiles table
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  email text unique not null,
  full_name text,
  avatar_url text,
  preferences jsonb default '{}'::jsonb,
  stats jsonb default '{"total_entries": 0, "total_chats": 0, "last_entry_date": null}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create entries table
create table public.entries (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  content text not null,
  tags text[] default array[]::text[],
  embedding vector(768), -- Dimension for Gemini embeddings
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create chats table
create table public.chats (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  is_private boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create messages table
create table public.messages (
  id uuid default gen_random_uuid() primary key,
  chat_id uuid references public.chats(id) on delete cascade not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz default now()
);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.entries enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;

-- Create Policies

-- Profiles: Users can view and update their own profile
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Entries: Users can CRUD their own entries
create policy "Users can view own entries" on public.entries
  for select using (auth.uid() = user_id);

create policy "Users can insert own entries" on public.entries
  for insert with check (auth.uid() = user_id);

create policy "Users can update own entries" on public.entries
  for update using (auth.uid() = user_id);

create policy "Users can delete own entries" on public.entries
  for delete using (auth.uid() = user_id);

-- Chats: Users can CRUD their own chats
create policy "Users can view own chats" on public.chats
  for select using (auth.uid() = user_id);

create policy "Users can insert own chats" on public.chats
  for insert with check (auth.uid() = user_id);

create policy "Users can update own chats" on public.chats
  for update using (auth.uid() = user_id);

create policy "Users can delete own chats" on public.chats
  for delete using (auth.uid() = user_id);

-- Messages: Users can CRUD messages in their chats
create policy "Users can view messages in own chats" on public.messages
  for select using (
    exists (
      select 1 from public.chats
      where chats.id = messages.chat_id
      and chats.user_id = auth.uid()
    )
  );

create policy "Users can insert messages in own chats" on public.messages
  for insert with check (
    exists (
      select 1 from public.chats
      where chats.id = messages.chat_id
      and chats.user_id = auth.uid()
    )
  );

-- Function to handle new user signup (Trigger)
-- security definer: runs as the owner so it can write profiles for the new
-- user. search_path is pinned (and names qualified) so it can't be hijacked.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Trigger for new user signup
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Function to match documents (entries) for the chat's RAG search.
-- Runs with the caller's rights (RLS applies) and also filters to the
-- caller's own entries explicitly, as defence in depth.
create or replace function public.match_documents (
  query_embedding vector(768),
  match_threshold float,
  match_count int
)
returns table (
  id uuid,
  content text,
  title text,
  similarity float
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    entries.id,
    entries.content,
    entries.title,
    1 - (entries.embedding <=> query_embedding) as similarity
  from public.entries
  where entries.user_id = auth.uid()
    and entries.embedding is not null
    and 1 - (entries.embedding <=> query_embedding) > match_threshold
  order by entries.embedding <=> query_embedding
  limit match_count;
$$;
