-- Optional private image storage for custom school wallpapers.
-- Run once after schema-2-admin.sql.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('school-wallpapers','school-wallpapers',false,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "school wallpaper read" on storage.objects;
create policy "school wallpaper read" on storage.objects for select to authenticated
 using (bucket_id='school-wallpapers');
drop policy if exists "school wallpaper upload" on storage.objects;
create policy "school wallpaper upload" on storage.objects for insert to authenticated
 with check (bucket_id='school-wallpapers' and exists(select 1 from public.admins where user_id=(select auth.uid())));
