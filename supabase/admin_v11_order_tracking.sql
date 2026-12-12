-- v195: بيانات تتبع الطلب (تتعبى من CJ لاحقاً). إضافة أعمدة بس، بدون حذف أو تعديل أي شي موجود
alter table public.orders add column if not exists carrier text;
alter table public.orders add column if not exists tracking_url text;
alter table public.orders add column if not exists tracking_status text;
alter table public.orders add column if not exists tracking_updated_at timestamptz;
alter table public.orders add column if not exists eta text;
