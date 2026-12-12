-- v191 (الخطوة الأخيرة): الطلب ينحفظ من الوسيط بس، والزبون ما يقدر يحفظ طلب بنفسه.
-- ينطبّق بعد ما ينرفع الوسيط الجديد (?action=order) وتندمج صفحة السلة الجديدة، وإلا الطلبات توقف.
drop policy if exists "customer insert own orders" on public.orders;
