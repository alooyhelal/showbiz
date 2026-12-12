-- v187: الخصم على المنتجات، ومربع «يشمل المنتجات المخفّضة» في أكواد الخصم
-- (انطبق على المشروع من خلال رابط Supabase في Claude Code)

create table if not exists public.product_discounts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  kind text not null check (kind in ('pct', 'fix')),            -- نسبة، أو مبلغ ثابت بالدينار
  value numeric not null check (value > 0),
  scope text not null default 'prod' check (scope in ('all', 'cat', 'prod')),
  scope_ids text[] not null default '{}',
  starts_at date,
  ends_at date,
  active boolean not null default true,
  show_badge boolean not null default true,
  show_old boolean not null default true,
  show_countdown boolean not null default false,
  created_at timestamptz not null default now(),
  check (kind <> 'pct' or value <= 100)
);
alter table public.product_discounts enable row level security;
-- المتجر يقرأ الخصومات عشان يعرض السعر بعد الخصم، واللوحة بس تكتب
drop policy if exists product_discounts_read on public.product_discounts;
create policy product_discounts_read on public.product_discounts for select using (true);
drop policy if exists product_discounts_admin on public.product_discounts;
create policy product_discounts_admin on public.product_discounts for all using (public.is_admin()) with check (public.is_admin());

-- الكود ما يخصم على المنتج المخفّض إلا إذا انفعّل هذا المربع
alter table public.coupons add column if not exists include_sale boolean not null default false;

-- check_coupon صار يرجع include_sale بعد (باقي الدالة نفس admin_v5_coupons.sql)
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
    'min_order_bhd', c.min_order_bhd, 'scope', c.scope, 'pids', to_jsonb(v_pids), 'include_sale', c.include_sale);
end $$;
revoke all on function public.check_coupon(text) from public;
grant execute on function public.check_coupon(text) to anon, authenticated;
