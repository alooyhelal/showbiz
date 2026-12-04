-- admin_v3: حسابات المشرفين والصلاحيات.
-- شغّله بعد admin_v2.sql في Supabase SQL Editor. (لا يُشغّل تلقائياً)
-- ملاحظة: الدالة is_admin تُعاد كتابتها هنا لتفحص أن الحساب مفعّل. تأكد أن جدول admins فيه العمود user_id.

create table if not exists public.admin_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  phone text,
  enabled boolean not null default true,
  is_main boolean not null default false,
  notify_owner boolean not null default false,
  permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  last_login timestamptz
);

alter table public.admin_accounts enable row level security;

drop policy if exists admin_accounts_read on public.admin_accounts;
create policy admin_accounts_read on public.admin_accounts
  for select to authenticated using (public.is_admin());
-- لا توجد سياسات كتابة: الكتابة تتم فقط من الدالة admin-users بمفتاح الخدمة.

-- الحساب الأساسي
insert into public.admin_accounts (user_id, email, display_name, is_main)
select id, email, 'المشرف الأساسي', true
from auth.users where email = 'showbiz191@gmail.com'
on conflict (user_id) do update set is_main = true;

-- الحساب الأساسي لازم يكون في جدول المشرفين
insert into public.admins (user_id)
select id from auth.users u
where u.email = 'showbiz191@gmail.com'
  and not exists (select 1 from public.admins a where a.user_id = u.id);

-- is_admin: مشرف + حسابه مفعّل
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid())
     and coalesce((select enabled from public.admin_accounts where user_id = auth.uid()), true);
$$;
