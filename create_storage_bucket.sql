-- 1. Create the 'media' bucket (public)
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

-- 2. Enable RLS on storage.objects (if not already enabled)
alter table storage.objects enable row level security;

-- 3. Drop existing policies to avoid conflicts
drop policy if exists "Users can upload own media" on storage.objects;
drop policy if exists "Users can read own media" on storage.objects;
drop policy if exists "Public can read media" on storage.objects;

-- 4. Create upload policy
-- Allows authenticated users to upload files to the 'media' bucket
-- ONLY if the folder name matches their user ID (e.g., 'media/USER_ID/filename')
create policy "Users can upload own media" on storage.objects
  for insert with check (
    bucket_id = 'media' and
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- 5. Create read policy for owners
-- Allows users to read their own files
create policy "Users can read own media" on storage.objects
  for select using (
    bucket_id = 'media' and
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- 6. Create public read policy
-- Allows anyone to read files from the 'media' bucket (since it's public)
create policy "Public can read media" on storage.objects
  for select using (bucket_id = 'media');
