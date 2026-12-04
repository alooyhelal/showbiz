-- صور إعلانات الصفحة الرئيسية: تخزين عام للقراءة، والكتابة والحذف للأدمن فقط
insert into storage.buckets (id, name, public)
values ('ad-images', 'ad-images', true)
on conflict (id) do update set public = true;

drop policy if exists ad_images_read on storage.objects;
create policy ad_images_read on storage.objects
  for select using (bucket_id = 'ad-images');

drop policy if exists ad_images_admin_insert on storage.objects;
create policy ad_images_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'ad-images' and public.is_admin());

drop policy if exists ad_images_admin_delete on storage.objects;
create policy ad_images_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'ad-images' and public.is_admin());
