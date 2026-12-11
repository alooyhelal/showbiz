-- v184: بيانات نافذة تعديل المنتج (الإخفاء، الوصف، الصور، الخيارات)
-- انطبق على المشروع في 2026-12-12
alter table public.product_overrides add column if not exists hidden boolean not null default false;
alter table public.product_overrides add column if not exists desc_ar text;
alter table public.product_overrides add column if not exists desc_en text;
-- media: [{ "url": "...", "hidden": false }] بالترتيب، والأول هو الغلاف
alter table public.product_overrides add column if not exists media jsonb;
-- variants: { "<vid>": { "name_ar": "...", "name_en": "...", "hidden": false } }
alter table public.product_overrides add column if not exists variants jsonb;
