-- ===== لوحة التحكم v2: الفئات، ربط المنتجات بالفئات، الإعلانات، الإعدادات، وإخفاء المنتجات =====
-- شغّل هذا الملف مرة وحدة في Supabase > SQL Editor. آمن للتكرار (IF NOT EXISTS / DROP POLICY IF EXISTS).
-- يعتمد على الدالة الموجودة public.is_admin() وجدول admins.

begin;

-- 1) إخفاء المنتج من اللوحة (المنتج المخفي ما يظهر للزبون)
alter table public.product_overrides add column if not exists hidden boolean not null default false;

-- 2) الفئات: رئيسية وفرعية وفرعية داخل فرعية
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete cascade,
  name_ar text not null,
  name_en text not null default '',
  position integer not null default 0,
  hidden boolean not null default false,        -- إخفاء الفئة فقط
  hide_products boolean not null default false, -- إخفاء الفئة مع منتجاتها
  created_at timestamptz not null default now()
);
create index if not exists categories_parent_idx on public.categories (parent_id, position);

-- 3) ربط المنتج بالفئة (المنتج ممكن يكون في أكثر من فئة)
create table if not exists public.product_categories (
  product_id text not null,
  category_id uuid not null references public.categories (id) on delete cascade,
  position integer not null default 0,
  primary key (product_id, category_id)
);
create index if not exists product_categories_cat_idx on public.product_categories (category_id, position);

-- 4) الإعلانات في الصفحة الرئيسية: الخصومات (4)، الإلكترونيات (3)، إضافية (2)
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('offers', 'electronics', 'extra')),
  position integer not null default 0,
  image_url text not null,
  link_url text,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists banners_section_idx on public.banners (section, position);

-- 5) الإعدادات: رسوم الشحن، شركات الشحن المسموحة، أسعار الصرف
create table if not exists public.settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.settings (key, value) values
  ('shipping_fees', '{}'::jsonb),
  ('allowed_carriers', '[]'::jsonb),
  ('exchange_rates', '{}'::jsonb)
on conflict (key) do nothing;

-- ===== RLS =====
alter table public.categories enable row level security;
alter table public.product_categories enable row level security;
alter table public.banners enable row level security;
alter table public.settings enable row level security;

-- القراءة عامة (الموقع يقرأها)، والكتابة للأدمن فقط
drop policy if exists categories_read on public.categories;
create policy categories_read on public.categories for select using (true);
drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write on public.categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists product_categories_read on public.product_categories;
create policy product_categories_read on public.product_categories for select using (true);
drop policy if exists product_categories_admin_write on public.product_categories;
create policy product_categories_admin_write on public.product_categories for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists banners_read on public.banners;
create policy banners_read on public.banners for select using (true);
drop policy if exists banners_admin_write on public.banners;
create policy banners_admin_write on public.banners for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings for select using (true);
drop policy if exists settings_admin_write on public.settings;
create policy settings_admin_write on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- جداول المنتجات: الوسيط يقراها بمفتاح الخدمة (يتجاوز RLS)، واللوحة تقراها وتكتب بصلاحية الأدمن فقط
alter table public.product_overrides enable row level security;
alter table public.product_pricing enable row level security;
drop policy if exists product_overrides_admin on public.product_overrides;
create policy product_overrides_admin on public.product_overrides for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists product_pricing_admin on public.product_pricing;
create policy product_pricing_admin on public.product_pricing for all using (public.is_admin()) with check (public.is_admin());

-- الزبائن والطلبات: الأدمن يقدر يقرأها. ما نفعّل RLS عليها هنا لأن الموقع يكتب فيها من المتصفح.
-- إذا RLS مفعّل عليها أصلاً، هذي السياسات تكفي للقراءة من اللوحة:
drop policy if exists customers_admin_read on public.customers;
create policy customers_admin_read on public.customers for select using (public.is_admin());

commit;

-- ===== فحص بعد التشغيل =====
-- select tablename, policyname, cmd from pg_policies where schemaname = 'public' order by tablename;
-- يفترض تشوف سياسة للأدمن فقط على product_overrides و product_pricing. إذا فيه سياسة قراءة عامة عليها، احذفها.
