// Edge Function: إدارة حسابات المشرفين. كل الكتابة تتم هنا بمفتاح الخدمة (ما يوصل للمتصفح).
// نشرها: supabase functions deploy admin-users
// متغيرات البيئة: ADMIN_PAGE_URL (رابط صفحة admin.html) و ALLOWED_ORIGIN (https://alooyhelal.github.io)
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ADMIN_PAGE = Deno.env.get("ADMIN_PAGE_URL") ?? "https://alooyhelal.github.io/showbiz/admin.html";
const ORIGIN = Deno.env.get("ALLOWED_ORIGIN") ?? "https://alooyhelal.github.io";

const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

const clean = (v: unknown, max = 120) => String(v ?? "").trim().slice(0, max);
const perms = (v: unknown) => {
  const out: Record<string, boolean> = {};
  if (v && typeof v === "object") {
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (/^p\d+$/.test(k)) out[k] = val === true;
    }
  }
  return out;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ error: "method" }, 405);

  // 1) تأكد أن المتصل مشرف مفعّل
  const caller = createClient(SUPABASE_URL, ANON, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false },
  });
  const { data: who } = await caller.auth.getUser();
  if (!who?.user) return reply({ error: "غير مصرح" }, 401);
  const { data: isAdm } = await caller.rpc("is_admin");
  if (isAdm !== true) return reply({ error: "غير مصرح" }, 403);

  const db = createClient(SUPABASE_URL, SERVICE, { auth: { persistSession: false } });
  const { data: me } = await db.from("admin_accounts").select("*").eq("user_id", who.user.id).maybeSingle();
  const isMain = !!me?.is_main;
  const body = await req.json().catch(() => ({} as Record<string, any>));
  const action = String(body.action ?? "");

  if (action === "me") return reply({ ...(me ?? {}), is_main: isMain });

  if (action === "self_update") {
    const patch: Record<string, unknown> = {};
    if (body.display_name !== undefined) patch.display_name = clean(body.display_name);
    if (body.phone !== undefined) patch.phone = clean(body.phone, 20);
    const { error } = await db.from("admin_accounts").update(patch).eq("user_id", who.user.id);
    if (error) return reply({ error: error.message }, 400);
    return reply({ ok: true });
  }

  // كل ما بعد هذا للمشرف الأساسي فقط
  if (!isMain) return reply({ error: "هذا الإجراء للمشرف الأساسي فقط" }, 403);

  if (action === "list") {
    const { data, error } = await db.from("admin_accounts").select("*")
      .order("is_main", { ascending: false }).order("created_at", { ascending: true });
    if (error) return reply({ error: error.message }, 400);
    return reply({ accounts: data });
  }

  if (action === "create") {
    const email = clean(body.email, 200).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ error: "البريد غير صحيح" }, 400);
    // يرسل قالب الدعوة (الإيميل الترحيبي) ويعطي المستخدم رابط إنشاء كلمة المرور
    const { data: inv, error: e1 } = await db.auth.admin.inviteUserByEmail(email, { redirectTo: ADMIN_PAGE });
    if (e1 || !inv?.user) return reply({ error: e1?.message ?? "تعذر إنشاء الحساب" }, 400);
    const uid = inv.user.id;
    const { error: e2 } = await db.from("admin_accounts").insert({
      user_id: uid, email, display_name: clean(body.display_name), phone: clean(body.phone, 20),
      enabled: body.enabled !== false, notify_owner: body.notify_owner === true,
      permissions: perms(body.permissions),
    });
    if (e2) { await db.auth.admin.deleteUser(uid); return reply({ error: e2.message }, 400); }
    const { error: e3 } = await db.from("admins").insert({ user_id: uid });
    if (e3) return reply({ error: "تم إنشاء الحساب لكن تعذر إضافته لجدول المشرفين: " + e3.message }, 400);
    if (body.notify_owner === true) {
      await db.from("admin_accounts").update({ notify_owner: false }).neq("user_id", uid);
    }
    return reply({ ok: true });
  }

  if (action === "update") {
    const uid = clean(body.user_id, 64);
    const { data: target } = await db.from("admin_accounts").select("is_main").eq("user_id", uid).maybeSingle();
    if (!target) return reply({ error: "الحساب غير موجود" }, 404);
    const patch: Record<string, unknown> = {
      display_name: clean(body.display_name), phone: clean(body.phone, 20),
    };
    if (!target.is_main) {
      patch.enabled = body.enabled !== false;
      patch.permissions = perms(body.permissions);
      patch.notify_owner = body.notify_owner === true;
      if (body.notify_owner === true) {
        await db.from("admin_accounts").update({ notify_owner: false }).neq("user_id", uid);
      }
    }
    const { error } = await db.from("admin_accounts").update(patch).eq("user_id", uid);
    if (error) return reply({ error: error.message }, 400);
    return reply({ ok: true });
  }

  if (action === "delete") {
    const uid = clean(body.user_id, 64);
    const { data: target } = await db.from("admin_accounts").select("is_main").eq("user_id", uid).maybeSingle();
    if (!target) return reply({ error: "الحساب غير موجود" }, 404);
    if (target.is_main) return reply({ error: "لا يمكن حذف الحساب الأساسي" }, 403);
    await db.from("admins").delete().eq("user_id", uid);
    const { error } = await db.auth.admin.deleteUser(uid);
    if (error) return reply({ error: error.message }, 400);
    return reply({ ok: true });
  }

  // معاينة حساب آخر بدون كلمة مروره: يرجع توكن مرة واحدة يتحقق منه المتصفح
  if (action === "preview_link") {
    const uid = clean(body.user_id, 64);
    const { data: target } = await db.from("admin_accounts").select("email,is_main").eq("user_id", uid).maybeSingle();
    if (!target) return reply({ error: "الحساب غير موجود" }, 404);
    if (target.is_main) return reply({ error: "المعاينة للحسابات الإضافية فقط" }, 400);
    const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email: target.email });
    if (error || !data?.properties?.hashed_token) {
      return reply({ error: error?.message ?? "تعذر إنشاء رابط المعاينة" }, 400);
    }
    return reply({ token_hash: data.properties.hashed_token });
  }

  return reply({ error: "إجراء غير معروف" }, 400);
});
