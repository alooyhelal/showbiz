-- v191: تقوية Supabase بعد فحص الأمان والأداء (انطبق من Claude Code)

-- ===== الدوال: اللي ما لها داعي تكون مفتوحة تنقفل =====
revoke execute on function public.is_admin_user(uuid) from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
revoke execute on function public.coupon_count_use() from public, anon, authenticated; -- دالة trigger، تشتغل بدون صلاحية
-- دوال الأدمن وحذف الحساب: للمسجّلين بس (وتتأكد من الأدمن من داخلها)
revoke execute on function public.admin_cleanup_incomplete() from public, anon;
revoke execute on function public.admin_customers() from public, anon;
revoke execute on function public.admin_customer(text) from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
alter function public.customer_complete(public.customers) set search_path = public;

-- ===== مفاتيح أساسية =====
alter table public.orders add constraint orders_pkey primary key (id);
alter table public.customers add constraint customers_pkey primary key (id);
alter table public.order_items add constraint order_items_pkey primary key (id);
alter table public.products add constraint products_pkey primary key (id);

-- ===== فهارس =====
create index if not exists addresses_user_id_idx on public.addresses (user_id);
create index if not exists customers_user_id_idx on public.customers (user_id);
create index if not exists product_overrides_updated_by_idx on public.product_overrides (updated_by);
create index if not exists orders_customer_id_idx on public.orders (customer_id);

-- ===== قواعد الصلاحيات: بدون تكرار، و auth.uid() تنحسب مرة وحدة =====
drop policy if exists "تعديل بينات الزبون" on public.customers;
drop policy if exists "قراءة بيانات الزبون" on public.customers;
alter policy "customer insert own" on public.customers with check ((select auth.uid())::text = id);
alter policy "customer select own" on public.customers using ((select auth.uid())::text = id);
alter policy "customer update own" on public.customers using ((select auth.uid())::text = id) with check ((select auth.uid())::text = id);
alter policy "قراءة الطلبات" on public.orders using ((select auth.uid())::text = customer_id);
alter policy "عناصر طلباتي" on public.order_items using (order_id in (select o.id from public.orders o where o.customer_id = (select auth.uid())::text));
alter policy "own addresses select" on public.addresses using ((select auth.uid()) = user_id and exists (select 1 from public.customers c where c.id = (select auth.uid())::text));
alter policy "own addresses delete" on public.addresses using ((select auth.uid()) = user_id and exists (select 1 from public.customers c where c.id = (select auth.uid())::text));
alter policy "own addresses insert" on public.addresses with check ((select auth.uid()) = user_id and exists (select 1 from public.customers c where c.id = (select auth.uid())::text));
alter policy "own addresses update" on public.addresses
  using ((select auth.uid()) = user_id and exists (select 1 from public.customers c where c.id = (select auth.uid())::text))
  with check ((select auth.uid()) = user_id and exists (select 1 from public.customers c where c.id = (select auth.uid())::text));

-- كتابة الأدمن تنقسم (إضافة/تعديل/حذف) عشان ما تتكرر مع قراءة الكل
do $$
declare
  t text;
  p text;
  r text;
begin
  for t, p, r in select * from (values
    ('categories', 'categories_admin_write', 'public'),
    ('product_categories', 'product_categories_admin_write', 'public'),
    ('product_discounts', 'product_discounts_admin', 'public'),
    ('settings', 'settings_admin_write', 'public'),
    ('product_overrides', 'overrides admin write', 'authenticated')) v(t, p, r)
  loop
    execute format('drop policy if exists %I on public.%I', p, t);
    execute format('create policy %I on public.%I for insert to %s with check (public.is_admin())', t || '_admin_ins', t, r);
    execute format('create policy %I on public.%I for update to %s using (public.is_admin()) with check (public.is_admin())', t || '_admin_upd', t, r);
    execute format('create policy %I on public.%I for delete to %s using (public.is_admin())', t || '_admin_del', t, r);
  end loop;
end $$;
