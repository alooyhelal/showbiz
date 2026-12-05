-- ترحيل: الفئة تظهر في الأقسام (القائمة الجانبية) و/أو في الفئات (الرئيسية وعرض الكل)
alter table public.categories add column if not exists in_sections boolean not null default true;
alter table public.categories add column if not exists in_categories boolean not null default false;
alter table public.categories add column if not exists section_position numeric;

-- تعبئة البيانات الحالية من النوع القديم
update public.categories set in_categories = (kind = 'category');
update public.categories set in_sections = true;
update public.categories set section_position = position where section_position is null;
