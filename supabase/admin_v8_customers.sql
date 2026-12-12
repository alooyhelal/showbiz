-- v189: صفحة «الزبائن» في اللوحة، وإصلاح حذف الحساب
-- (انطبق على المشروع من خلال رابط Supabase في Claude Code)

-- دولة الزبون: اللي اختارها في التسجيل أو «معلومات الحساب». المسجلين من قبل تنسخ دولتهم من بيانات الحساب
alter table public.customers add column if not exists country text;
update public.customers c
   set country = u.raw_user_meta_data->>'preferred_country'
  from auth.users u
 where u.id::text = c.id and c.country is null and coalesce(u.raw_user_meta_data->>'preferred_country', '') <> '';

-- ملاحظات داخلية عن الزبون: جدول منفصل، الأدمن بس يقرأ ويكتب (الزبون يقرأ صفّه في customers، فما تنحط هناك)
create table if not exists public.customer_notes (
  customer_id text primary key,
  note text not null default '' check (char_length(note) <= 2000),
  updated_at timestamptz not null default now()
);
alter table public.customer_notes enable row level security;
drop policy if exists customer_notes_admin on public.customer_notes;
create policy customer_notes_admin on public.customer_notes for all using (public.is_admin()) with check (public.is_admin());

-- قائمة الزبائن للأدمن: بياناتهم، وتاريخ إنشاء الحساب، وملخص كل طلب (والمبالغ تتحوّل لدينار في اللوحة)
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
      left join auth.users u on u.id::text = c.id
    ) x
  ), '[]'::jsonb);
end $$;
revoke all on function public.admin_customers() from public;
grant execute on function public.admin_customers() to authenticated;

-- تفاصيل زبون واحد: بياناته، وعناوينه، وطلباته كاملة، وملاحظته
create or replace function public.admin_customer(p_id text)
returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare
  r jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'customer', to_jsonb(c) || jsonb_build_object('country', coalesce(c.country, u.raw_user_meta_data->>'preferred_country'),
                                                  'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at),
    'addresses', (select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at desc), '[]'::jsonb) from public.addresses a where a.user_id::text = c.id),
    'orders', (select coalesce(jsonb_agg(to_jsonb(o) order by o.created_at desc), '[]'::jsonb) from public.orders o where o.customer_id = c.id),
    'note', (select n.note from public.customer_notes n where n.customer_id = c.id)
  ) into r
  from public.customers c
  left join auth.users u on u.id::text = c.id
  where c.id = p_id;
  return r;
end $$;
revoke all on function public.admin_customer(text) from public;
grant execute on function public.admin_customer(text) to authenticated;

-- إصلاح حذف الحساب: الطلبات مربوطة بالزبون بـ customer_id (مو user_id).
-- الطلبات تنفصل عن الحساب وتنمسح بيانات الزبون منها، وتبقى الدولة والمبالغ والمنتجات والتاريخ
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  update public.orders
     set customer_id = null,
         contact = null,
         shipping_address = jsonb_build_object('country', shipping_address->>'country')
   where customer_id = uid::text;
  delete from public.addresses where user_id = uid;
  delete from public.customer_notes where customer_id = uid::text;
  delete from public.customers where id = uid::text or user_id = uid;
  delete from auth.users where id = uid;
end;
$$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
