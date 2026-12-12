-- v188: وقت البدء والانتهاء في أكواد الخصم والخصم على المنتجات، وخيارات المنتج في الخصم
-- (انطبق على المشروع من خلال رابط Supabase في Claude Code)

-- البدء والانتهاء صاروا تاريخ مع وقت. القيم الموجودة تبقى على نفس معناها بتوقيت البحرين:
-- البدء من 12:00 صباحاً، والانتهاء لين 11:59:59 مساءً من يوم الانتهاء
alter table public.coupons
  alter column starts_at type timestamptz using (starts_at::timestamp at time zone 'Asia/Bahrain'),
  alter column ends_at type timestamptz using ((ends_at::timestamp + interval '1 day' - interval '1 second') at time zone 'Asia/Bahrain');
alter table public.product_discounts
  alter column starts_at type timestamptz using (starts_at::timestamp at time zone 'Asia/Bahrain'),
  alter column ends_at type timestamptz using ((ends_at::timestamp + interval '1 day' - interval '1 second') at time zone 'Asia/Bahrain');

-- ما يصير الانتهاء قبل البدء (اللوحة تمنعه، وهذا احتياط)
alter table public.coupons drop constraint if exists coupons_dates_ok;
alter table public.coupons add constraint coupons_dates_ok check (starts_at is null or ends_at is null or ends_at >= starts_at) not valid;
alter table public.product_discounts drop constraint if exists product_discounts_dates_ok;
alter table public.product_discounts add constraint product_discounts_dates_ok check (starts_at is null or ends_at is null or ends_at >= starts_at) not valid;

-- خيارات المنتج في الخصم: لكل منتج { "mode": "all" | "pick" | "base", "vids": [...] }
-- all: الخصم على كل الخيارات. pick: الخيارات المعلّمة كاملة، والباقي على السعر الأساسي بس.
-- base: الخصم على السعر الأساسي (أرخص خيار)، والإضافة فوقه بسعرها الكامل. المنتج اللي ما له قيمة = all
alter table public.product_discounts add column if not exists variant_rules jsonb not null default '{}'::jsonb;

-- check_coupon: يقارن بالوقت الحالي بدل اليوم
create or replace function public.check_coupon(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  c public.coupons;
  v_pids text[] := '{}';
begin
  select * into c from public.coupons where code = upper(trim(coalesce(p_code, '')));
  if not found or not c.active then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  if c.starts_at is not null and now() < c.starts_at then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  if c.ends_at is not null and now() > c.ends_at then return jsonb_build_object('ok', false, 'reason', 'expired'); end if;
  if c.max_uses is not null and c.used_count >= c.max_uses then return jsonb_build_object('ok', false, 'reason', 'used_up'); end if;
  if c.once_per_customer and auth.uid() is not null and exists (
    select 1 from public.orders o where o.customer_id = auth.uid()::text and upper(o.coupon) = c.code
  ) then return jsonb_build_object('ok', false, 'reason', 'used'); end if;
  if c.scope = 'prod' then
    v_pids := c.scope_ids;
  elsif c.scope = 'cat' then
    with recursive tree as (
      select id from public.categories where id::text = any (c.scope_ids)
      union
      select k.id from public.categories k join tree t on k.parent_id = t.id
    )
    select coalesce(array_agg(distinct pc.product_id), '{}') into v_pids
    from public.product_categories pc where pc.category_id in (select id from tree);
  end if;
  return jsonb_build_object('ok', true, 'code', c.code, 'kind', c.kind, 'value', c.value,
    'min_order_bhd', c.min_order_bhd, 'scope', c.scope, 'pids', to_jsonb(v_pids), 'include_sale', c.include_sale);
end $$;
revoke all on function public.check_coupon(text) from public;
grant execute on function public.check_coupon(text) to anon, authenticated;
