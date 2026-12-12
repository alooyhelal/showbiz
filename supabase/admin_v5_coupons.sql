-- v185: كوبونات الخصم، والأعمدة الناقصة في جدول الطلبات عشان طلبات المتجر تنحفظ
-- (انطبق على المشروع من خلال رابط Supabase في Claude Code)

-- ===== الطلبات: الأعمدة اللي يرسلها المتجر =====
alter table public.orders add column if not exists country text;
alter table public.orders add column if not exists items jsonb;
alter table public.orders add column if not exists shipping_address jsonb;
alter table public.orders add column if not exists contact jsonb;
alter table public.orders add column if not exists coupon text;
alter table public.orders add column if not exists subtotal numeric;
alter table public.orders add column if not exists discount numeric;
alter table public.orders add column if not exists shipping numeric;
alter table public.orders add column if not exists internal_risk_bhd numeric;
alter table public.orders alter column id set default gen_random_uuid()::text;
alter table public.orders alter column created_at set default now()::text;

-- ===== الكوبونات =====
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and char_length(code) between 2 and 40),
  kind text not null check (kind in ('pct', 'fix', 'ship')),         -- نسبة، مبلغ ثابت بالدينار، شحن مجاني
  value numeric not null default 0 check (value >= 0),
  starts_at date,
  ends_at date,
  max_uses integer check (max_uses is null or max_uses > 0),
  once_per_customer boolean not null default true,
  min_order_bhd numeric not null default 0 check (min_order_bhd >= 0),
  scope text not null default 'all' check (scope in ('all', 'cat', 'prod')),
  scope_ids text[] not null default '{}',
  active boolean not null default true,
  used_count integer not null default 0,
  created_at timestamptz not null default now(),
  check (kind <> 'pct' or value <= 100)
);
alter table public.coupons enable row level security;
drop policy if exists coupons_admin on public.coupons;
create policy coupons_admin on public.coupons for all using (public.is_admin()) with check (public.is_admin());

-- الزبون يتأكد من الكود بدون ما يشوف قائمة الكوبونات
-- pids: المنتجات المشمولة (للفئات تشمل الفئات الفرعية)
create or replace function public.check_coupon(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  c public.coupons;
  today date := (now() at time zone 'Asia/Bahrain')::date;
  v_pids text[] := '{}';
begin
  select * into c from public.coupons where code = upper(trim(coalesce(p_code, '')));
  if not found or not c.active then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  if c.starts_at is not null and today < c.starts_at then return jsonb_build_object('ok', false, 'reason', 'bad'); end if;
  if c.ends_at is not null and today > c.ends_at then return jsonb_build_object('ok', false, 'reason', 'expired'); end if;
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
    'min_order_bhd', c.min_order_bhd, 'scope', c.scope, 'pids', to_jsonb(v_pids));
end $$;
revoke all on function public.check_coupon(text) from public;
grant execute on function public.check_coupon(text) to anon, authenticated;

-- كل طلب فيه كوبون يزيد عدد مرات استخدامه
create or replace function public.coupon_count_use()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.coupon, '') <> '' then
    update public.coupons set used_count = used_count + 1 where code = upper(trim(new.coupon));
  end if;
  return new;
end $$;
revoke all on function public.coupon_count_use() from public;
drop trigger if exists orders_coupon_use on public.orders;
create trigger orders_coupon_use after insert on public.orders for each row execute function public.coupon_count_use();
