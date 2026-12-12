-- v190: الحساب ما يصير حساب زبون إلا بعد ما يكمّل كل الخطوات
-- (انطبق على المشروع من خلال رابط Supabase في Claude Code)
-- الحساب المكتمل = صف في customers فيه الاسم الأول والأخير والجوال والإيميل.
-- التحقق من الإيميل أو الدخول بجوجل يسوي سجل دخول في auth.users (من Supabase نفسه)، وهذا ما ينحسب زبون.

-- الأدمن: أي حساب في admins أو admin_accounts. هذول ما ينلمسون أبداً
create or replace function public.is_admin_user(p_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = p_uid)
      or exists (select 1 from public.admin_accounts where user_id = p_uid);
$$;
revoke all on function public.is_admin_user(uuid) from public;

create or replace function public.customer_complete(c public.customers)
returns boolean language sql immutable as $$
  select coalesce(trim(c.first_name), '') <> '' and coalesce(trim(c.last_name), '') <> ''
     and coalesce(trim(c.phone), '') <> '' and coalesce(trim(c.email), '') <> '';
$$;

-- حالة الإيميل في صفحة التسجيل: none (ما له حساب)، incomplete (بدأ وما كمّل)، complete (عنده حساب)
create or replace function public.account_status(p_email text)
returns text language sql stable security definer set search_path = public, auth as $$
  select case
    when exists (select 1 from auth.users u join public.customers c on c.id = u.id::text
                  where lower(u.email) = lower(trim(p_email)) and public.customer_complete(c)) then 'complete'
    when exists (select 1 from auth.users u where lower(u.email) = lower(trim(p_email))) then 'incomplete'
    else 'none' end;
$$;
revoke all on function public.account_status(text) from public;
grant execute on function public.account_status(text) to anon, authenticated;

-- مسح الناقصة: ينشغّل لما الأدمن يفتح «الزبائن». سجل دخول بدون حساب مكتمل (وما هو أدمن) ينمسح مباشرة،
-- وطلباته (لو فيه) تبقى بدون بياناته مثل حذف الحساب
create or replace function public.admin_cleanup_incomplete()
returns integer language plpgsql volatile security definer set search_path = public, auth as $$
declare
  n integer;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  create temp table _gone on commit drop as
    select u.id from auth.users u
     where not public.is_admin_user(u.id)
       and not exists (select 1 from public.customers c where c.id = u.id::text and public.customer_complete(c));
  update public.orders
     set customer_id = null, contact = null, shipping_address = jsonb_build_object('country', shipping_address->>'country')
   where customer_id in (select id::text from _gone);
  delete from public.addresses where user_id in (select id from _gone);
  delete from public.customer_notes where customer_id in (select id::text from _gone);
  delete from public.customers where id in (select id::text from _gone);
  -- صفوف ناقصة أو بدون سجل دخول (بقايا قديمة)، ما عدا الأدمن
  delete from public.customers c
   where (not public.customer_complete(c) or not exists (select 1 from auth.users u where u.id::text = c.id))
     and not exists (select 1 from public.admins a where a.user_id::text = c.id)
     and not exists (select 1 from public.admin_accounts x where x.user_id::text = c.id);
  delete from auth.users where id in (select id from _gone);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.admin_cleanup_incomplete() from public;
grant execute on function public.admin_cleanup_incomplete() to authenticated;

-- قائمة الزبائن: المكتملين بس، وبدون الأدمن
create or replace function public.admin_customers()
returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(x) order by x.created_at desc nulls last)
    from (
      select c.id, c.first_name, c.last_name, c.full_name, c.email, c.phone,
        coalesce(c.country, u.raw_user_meta_data->>'preferred_country') as country,
        u.created_at,
        (select coalesce(jsonb_agg(jsonb_build_object('country', o.country, 'subtotal', o.subtotal, 'discount', o.discount,
            'shipping', o.shipping, 'status', o.status, 'created_at', o.created_at)), '[]'::jsonb)
           from public.orders o where o.customer_id = c.id) as orders
      from public.customers c
      join auth.users u on u.id::text = c.id
      where public.customer_complete(c) and not public.is_admin_user(u.id)
    ) x
  ), '[]'::jsonb);
end $$;
revoke all on function public.admin_customers() from public;
grant execute on function public.admin_customers() to authenticated;

-- حذف حسابات الزبائن التجريبية الحالية (مرة وحدة، بموافقة صاحب المتجر). الأدمن ما ينلمس،
-- والطلبات تبقى بدون بيانات الزبون
do $$
begin
  create temp table _test_users on commit drop as
    select u.id from auth.users u where not public.is_admin_user(u.id);
  update public.orders
     set customer_id = null, contact = null, shipping_address = jsonb_build_object('country', shipping_address->>'country')
   where customer_id is not null
     and customer_id not in (select user_id::text from public.admins union select user_id::text from public.admin_accounts);
  delete from public.addresses where user_id in (select id from _test_users);
  delete from public.customer_notes
   where customer_id not in (select user_id::text from public.admins union select user_id::text from public.admin_accounts);
  delete from public.customers
   where id is null
      or id not in (select user_id::text from public.admins union select user_id::text from public.admin_accounts);
  delete from auth.users where id in (select id from _test_users);
end $$;
