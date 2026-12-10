-- Fixes for databases created from the original supabase/schema.sql.
-- Safe to run more than once. Run it in the Supabase SQL editor.
--
-- 1. The signup trigger was never created (its `create trigger` line was
--    missing), so new users got no profiles row. Recreate it, and backfill
--    profiles for users who signed up without one.
-- 2. Pin search_path on the security definer trigger function.
-- 3. match_documents: filter to the caller's entries explicitly (RLS already
--    applies; this is defence in depth), skip entries without an embedding,
--    pin search_path.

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

-- Backfill profiles for users who signed up while the trigger was missing.
insert into public.profiles (id, email, full_name, avatar_url)
select
  u.id,
  u.email,
  u.raw_user_meta_data->>'full_name',
  u.raw_user_meta_data->>'avatar_url'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
  and u.email is not null
on conflict (id) do nothing;
