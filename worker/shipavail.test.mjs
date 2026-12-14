// اختبار فحص توفر الشحن بالخلفية ببيانات وهمية (بدون أي اتصال حقيقي)
import test from "node:test";
import assert from "node:assert/strict";

const store = new Map();
globalThis.caches = { default: {
  match: async (k) => { ops++; const v = store.get(typeof k === "string" ? k : k.url); return v ? new Response(v) : undefined; },
  put: async (k, r) => { ops++; store.set(typeof k === "string" ? k : k.url, await r.text()); },
} };
// بدون انتظار فعلي بين النداءات
globalThis.setTimeout = (fn) => { fn(); return 0; };
const settings = {};
let freightCalls = 0, failAfter = Infinity, many = false, ops = 0;
const J = (x, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "Content-Type": "application/json" } });
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  ops++;
  if (u.includes("getAccessToken")) return J({ data: { accessToken: "t" } });
  if (u.includes("/rest/v1/settings")) {
    if (init.method === "POST") { const b = JSON.parse(init.body); settings[b.key] = JSON.parse(JSON.stringify(b.value)); return new Response(null, { status: 201 }); }
    const keys = decodeURIComponent(u.match(/key=in\.\(([^)]*)\)/)[1]).split(",");
    return J(keys.filter((k) => k in settings).map((k) => ({ key: k, value: settings[k] })));
  }
  if (u.includes("/product/myProduct/query")) {
    if (many) return J({ data: { content: Array.from({ length: 40 }, (_, i) => ({ productId: "m" + i })), totalRecords: 40 } });
    return J({ data: { content: [{ productId: "p1" }, { productId: "p2" }], totalRecords: 2 } });
  }
  if (u.includes("/product/query")) {
    const pid = new URL(u).searchParams.get("pid");
    return J({ data: { pid, variants: pid === "p1" ? [{ vid: "a1" }, { vid: "a2" }] : [{ vid: "b1" }] } });
  }
  if (u.includes("freightCalculate")) {
    if (++freightCalls > failAfter) return J({ result: false, message: "Too Many Requests" });
    const b = JSON.parse(init.body);
    // a2 ما يتشحن للسعودية، و b1 ما يتشحن لعمان
    const no = (b.endCountryCode === "SA" && b.products[0].vid === "a2") || (b.endCountryCode === "OM" && b.products[0].vid === "b1");
    return J({ data: no ? [] : [{ logisticName: "X", logisticPrice: 3 }] });
  }
  throw new Error("unexpected fetch " + u);
};
const env = { CJ_API_KEY: "k", SUPABASE_URL: "https://sb.test", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_x" };
const W = (await import("./cj-worker.js")).default;
const realNow = Date.now;
let clock = realNow();
Date.now = () => clock;
const tick = async () => { clock += 61 * 1000; await new Promise((r) => W.scheduled({}, env, { waitUntil: (p) => p.then(r, r) })); };

test("الفحص يتقطّع على دورات ويكمل من مكانه، ويحفظ اللي ما يتشحن", async () => {
  failAfter = 7; // CJ يرفض بعد 7 نداءات بالدورة الأولى
  await tick();
  assert.equal(settings.ship_avail_job.finished, false);
  const pos = settings.ship_avail_job.pi * 100 + settings.ship_avail_job.k;
  assert.ok(pos > 0);
  failAfter = Infinity;
  for (let i = 0; i < 5 && !settings.ship_avail_job.finished; i++) await tick();
  assert.equal(settings.ship_avail_job.finished, true);
  assert.equal(settings.ship_avail_SA.done, true);
  assert.equal(settings.ship_avail_SA.m.a2, 0);
  assert.equal(settings.ship_avail_SA.m.a1, 1);
  assert.equal(settings.ship_avail_OM.m.b1, 0);
  assert.equal(settings.ship_avail_BH.m.b1, 1);
});

test("المتجر يستلم بس الخيارات اللي ما تتشحن للدولة", async () => {
  clock += 61 * 1000;
  const res = await W.fetch(new Request("https://w.test/?action=availmap&country=SA"), env, { waitUntil: () => {} });
  const d = await res.json();
  assert.deepEqual(d.no, ["a2"]);
  assert.equal(d.done, true);
  assert.equal(d.checked, 3);
  const bad = await W.fetch(new Request("https://w.test/?action=availmap&country=XX"), env, { waitUntil: () => {} });
  assert.equal(bad.status, 400);
});

test("بعد ما تخلص الجولة ما تبدأ جولة جديدة قبل 12 ساعة", async () => {
  const before = freightCalls;
  store.clear();
  await tick();
  assert.equal(freightCalls, before);
  clock += 12 * 60 * 60 * 1000;
  await tick();
  assert.ok(freightCalls > before);
});

test("كل دورة تبقى تحت حد Cloudflare (50 طلب فرعي) وتحفظ تقدمها", async () => {
  many = true;
  [...store.keys()].forEach((k) => { if (k.includes("list.internal")) store.delete(k); });
  settings.ship_avail_job = { pi: 0, k: 0, started: 0, finished: false };
  for (let i = 0; i < 3; i++) {
    const before = settings.ship_avail_job.pi * 100 + settings.ship_avail_job.k;
    ops = 0;
    await tick();
    assert.ok(ops <= 50, "طلبات فرعية: " + ops);
    assert.ok(settings.ship_avail_job.pi * 100 + settings.ship_avail_job.k > before);
  }
  many = false;
});
