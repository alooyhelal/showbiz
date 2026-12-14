// اختبار حساب الطلب في الوسيط ببيانات وهمية (بدون أي اتصال حقيقي)
import test from "node:test";
import assert from "node:assert/strict";

const store = new Map();
globalThis.caches = { default: {
  match: async (k) => { const v = store.get(typeof k === "string" ? k : k.url); return v ? new Response(v) : undefined; },
  put: async (k, r) => { store.set(typeof k === "string" ? k : k.url, await r.text()); },
} };
let inserted = null;
let coupon = null;
const J = (x, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "Content-Type": "application/json" } });
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.includes("/auth/v1/user")) return /Bearer good/.test(init.headers.Authorization) ? J({ id: "u1" }) : J({}, 401);
  if (u.includes("/rest/v1/customers")) return J([{ first_name: "Ali", last_name: "H", phone: "+97336000000", email: "a@b.co" }]);
  if (u.includes("/rest/v1/addresses")) return J(u.includes("id=eq.a1") && u.includes("user_id=eq.u1") ? [{ id: "a1", country: "BH", label: "Home", phone: "+973", fields: {}, path: [] }] : []);
  if (u.includes("/rest/v1/product_discounts")) return J([{ active: true, scope: "all", kind: "pct", value: 10, name: "D" }]);
  if (u.includes("/rest/v1/categories") || u.includes("/rest/v1/product_categories") || u.includes("/rest/v1/product_overrides")) return J([]);
  if (u.includes("/rest/v1/admins") || u.includes("/rest/v1/admin_accounts")) return J(u.includes("user_id=eq.adm") ? [{ user_id: "adm" }] : []);
  if (u.includes("/rpc/check_coupon")) return J(coupon || { ok: false, reason: "bad" });
  if (u.includes("/rest/v1/coupons")) return J([{ once_per_customer: false }]);
  if (u.includes("/rest/v1/orders") && init.method === "POST") { inserted = JSON.parse(init.body); return new Response(null, { status: 201 }); }
  if (u.includes("getAccessToken")) return J({ data: { accessToken: "t" } });
  if (u.includes("/product/query")) return J({ data: { pid: "p1", productNameEn: "Mug", variants: [{ vid: "v1", variantKey: "Red", variantSellPrice: 10 }, { vid: "v2", variantKey: "Big", variantSellPrice: 15 }] } });
  if (u.includes("freightCalculate")) return J({ data: [{ logisticName: "CJPacket Sensitive", logisticAging: "5-7", logisticPrice: 5 }] });
  if (u.includes("open.er-api.com")) return J({ result: "success", rates: { BHD: 0.376, SAR: 3.75, AED: 3.67, KWD: 0.307, QAR: 3.64, OMR: 0.385 } });
  throw new Error("unexpected fetch " + u);
};
const env = { CJ_API_KEY: "k", SUPABASE_URL: "https://sb.test", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_x" };
const W = (await import("./cj-worker.js")).default;
let ip = 0;
const call = (path, body, token, sameIp) => W.fetch(new Request("https://w.test/" + path, {
  method: body ? "POST" : "GET",
  headers: { "Content-Type": "application/json", "CF-Connecting-IP": sameIp || "10.0.0." + (++ip), ...(token ? { Authorization: "Bearer " + token } : {}) },
  body: body ? JSON.stringify(body) : undefined,
}), env);
const order = (x) => ({ address_id: "a1", items: [{ pid: "p1", vid: "v1", qty: 2 }], carrier: "CJPacket Sensitive", payment: "card", ...x });

test("بدون دخول: يرفض", async () => {
  const r = await call("?action=order", order({ expected_total: 8.986 }));
  assert.equal(r.status, 401);
});

test("السعر يحسبه الوسيط: خصم 10% وشحن الحد الأدنى", async () => {
  inserted = null;
  // 10$ - 10% = 9$ × 2 = 18$ × 0.377 = 6.786 د.ب، والشحن الحد الأدنى 2.2 = 8.986
  const r = await call("?action=order", order({ expected_total: 8.986 }), "good");
  const d = await r.json();
  assert.equal(r.status, 200, JSON.stringify(d));
  assert.equal(d.total, 8.986);
  assert.equal(inserted.subtotal, 6.786);
  assert.equal(inserted.shipping, 2.2);
  assert.equal(inserted.customer_id, "u1");
  assert.equal(inserted.items[0].unitUSD, 9);
  assert.equal(inserted.items[0].wasUSD, 10);
  assert.equal(inserted.contact.name, "Ali H");
});

test("التفضيلات السعودية وعنوان البحرين: الطلب بالريال والشحن للبحرين محوّل", async () => {
  inserted = null;
  // 18$ × 3.75 = 67.5 ر.س، والشحن للبحرين 2.2 د.ب ÷ 0.376 × 3.75 = 21.95 ر.س (للأعلى)
  const r = await call("?action=order", order({ country: "SA", expected_total: 89.45 }), "good");
  const d = await r.json();
  assert.equal(r.status, 200, JSON.stringify(d));
  assert.equal(inserted.country, "SA");
  assert.equal(inserted.shipping_address.country, "BH");
  assert.equal(inserted.subtotal, 67.5);
  assert.equal(inserted.shipping, 21.95);
  assert.equal(inserted.total, 89.45);
  assert.equal(inserted.contact.shipping_method.currency, "SAR");
});

test("سعر مزوّر من المتصفح: ما ينحفظ", async () => {
  inserted = null;
  const r = await call("?action=order", order({ expected_total: 0.5 }), "good");
  assert.equal(r.status, 409);
  assert.equal((await r.json()).error, "price_changed");
  assert.equal(inserted, null);
});

test("عنوان مو للزبون: يرفض", async () => {
  const r = await call("?action=order", order({ address_id: "zz", expected_total: 8.986 }), "good");
  assert.equal(r.status, 400);
});

test("كوبون 20% على الكل", async () => {
  coupon = { ok: true, code: "X20", kind: "pct", value: 20, min_order_bhd: 0, scope: "all", pids: [], include_sale: true };
  const r = await call("?action=order", order({ coupon: "X20", expected_total: 7.629 }), "good");
  const d = await r.json();
  assert.equal(r.status, 200, JSON.stringify(d));
  assert.equal(inserted.discount, 1.357);
  assert.equal(inserted.coupon, "X20");
  coupon = null;
});

test("raw=1 للأدمن بس", async () => {
  const a = await call("?action=details&pids=p1&raw=1");
  assert.equal(a.status, 403);
});

test("حد الطلبات: 60 بالدقيقة لكل جهاز", async () => {
  let last;
  for (let i = 0; i < 61; i++) last = await call("?action=details&pids=p1&raw=1", null, null, "9.9.9.9");
  assert.equal(last.status, 429);
});
