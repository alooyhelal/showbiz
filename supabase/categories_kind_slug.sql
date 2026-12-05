-- الفئات والأقسام: نوع السجل (فئة تظهر في الصفحة الرئيسية، أو قسم يظهر في القائمة الجانبية فقط) ورابط لكل سجل
alter table public.categories add column if not exists kind text not null default 'category';
alter table public.categories drop constraint if exists categories_kind_check;
alter table public.categories add constraint categories_kind_check check (kind in ('category', 'section'));
alter table public.categories add column if not exists slug text;
create unique index if not exists categories_slug_uidx on public.categories (slug) where slug is not null;
