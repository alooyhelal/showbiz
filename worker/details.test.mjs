// اختبار النسخة المشتركة من تفاصيل المنتجات (KV) ببيانات وهمية (بدون أي اتصال حقيقي)
import test from "node:test";
import assert from "node:assert/strict";

const store = new Map();
globalThis.caches = { default: {
  match: async (k) => { const v = store.get(typeof k === "string" ? k : k.url); return v ? new Response(v) : undefined; },
  put: async (k, r) => { store.set(typeof k === "string" ? k : k.url, await r.text()); },
} };
globalThis.setTimeout = (fn) => { fn(); return 0; };
const J = (x, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "Content-Type": "application/json" } });
let detailCalls = 0, listPids = ["p1", "p2", "p3"], freightCalls = 0;
globalThis.fetch = async (url) => {
  const u = String(url);
  if (u.includes("getAccessToken")) return J({ data: { accessToken: "t" } });
  if (u.includes("/rest/v1/settings")) return J([]);
  if (u.includes("/rest/v1/")) return J([]);
  if (u.includes("/product/myProduct/query")) return J({ data: { content: listPids.map((p) => ({ productId: p })), totalRecords: listPids.length } });
  if (u.includes("/product/query")) {
    detailCalls++;
    const pid = new URL(u).searchParams.get("pid");
    return J({ data: { pid, productNameEn: "N " + pid, extraBig: "x".repeat(50), variants: [{ vid: pid + "v", variantSellPrice: 2, junk: "y" }] } });
  }
  if (u.includes("freightCalculate")) { freightCalls++; return J({ data: [{ logisticName: "X", logisticPrice: 3 }] }); }
  throw new Error("unexpected fetch " + u);
};
const kv = new Map();
let kvWrites = 0;
const DETAILS_KV = {
  get: async (k, t) => { const v = kv.get(k); return v == null ? null : t === "json" ? JSON.parse(v) : v; },
  put: async (k, v) => { kvWrites++; kv.set(k, v); },
};
const env = { CJ_API_KEY: "k", SUPABASE_URL: "https://sb.test", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_x", DETAILS_KV };
const mod = await import("./cj-worker.js");
const W = mod.default;
const realNow = Date.now;
let clock = realNow();
Date.now = () => clock;
const run = (cron, when) => new Promise((r) => {
  let waited = false;
  Promise.resolve(W.scheduled({ cron, scheduledTime: when }, env, { waitUntil: (p) => { waited = true; p.then(r, r); } })).then(() => { if (!waited) r(); });
});

test("دورة الـ Cron تحفظ التفاصيل المختصرة بـ KV", async () => {
  await run("*/10 * * * *", clock);
  const all = [0, 1, 2, 3].map((i) => kv.get("details_" + i)).filter(Boolean).map((x) => JSON.parse(x));
  const merged = Object.assign({}, ...all);
  assert.deepEqual(Object.keys(merged).sort(), ["p1", "p2", "p3"]);
  assert.equal(merged.p1.d.productNameEn, "N p1");
  assert.equal(merged.p1.d.extraBig, undefined);
  assert.equal(merged.p1.d.variants[0].junk, undefined);
  assert.equal(merged.p1.d.variants[0].variantSellPrice, 2);
});

test("الزائر ياخذ التفاصيل من KV بدون ما ينتظر CJ", async () => {
  store.clear(); // كأنه مركز Cloudflare ثاني ما عنده كاش
  clock += 2 * 60 * 1000;
  const before = detailCalls;
  const res = await W.fetch(new Request("https://w.test/?action=details&pids=p1,p2"), env, { waitUntil: () => {} });
  const d = await res.json();
  assert.equal(d.count, 2);
  assert.equal(d.products[0].nameEn, "N p1");
  assert.equal(detailCalls, before);
});

test("الدورة ما تعيد المنتجات اللي عمرها أقل من ساعة، وما تكتب إذا ما تغيّر شي", async () => {
  const c = detailCalls, w = kvWrites;
  clock += 10 * 60 * 1000;
  await run("*/10 * * * *", clock);
  assert.equal(detailCalls, c);
  assert.equal(kvWrites, w);
});

test("بعد ساعة تتحدّث، والمنتج اللي انشال من القائمة ينشال من KV", async () => {
  listPids = ["p1", "p2"];
  store.clear();
  clock += 61 * 60 * 1000;
  const c = detailCalls;
  await run("*/10 * * * *", clock);
  assert.equal(detailCalls - c, 2);
  const merged = Object.assign({}, ...[0, 1, 2, 3].map((i) => kv.get("details_" + i)).filter(Boolean).map((x) => JSON.parse(x)));
  assert.deepEqual(Object.keys(merged).sort(), ["p1", "p2"]);
});

test("بدقيقة تحديث التفاصيل فحص الشحن ما يشتغل", async () => {
  const f = freightCalls;
  const t = new Date(clock); t.setUTCMinutes(20, 0, 0);
  clock = t.getTime() + 5 * 60 * 1000;
  await run("* * * * *", t.getTime());
  assert.equal(freightCalls, f);
});

test("نسخة KV قديمة جداً (الـ Cron واقف): الزائر يرجع للطريقة القديمة", async () => {
  store.clear();
  clock += 7 * 60 * 60 * 1000;
  const c = detailCalls;
  const res = await W.fetch(new Request("https://w.test/?action=details&pids=p1"), env, { waitUntil: () => {} });
  assert.equal((await res.json()).count, 1);
  assert.equal(detailCalls - c, 1);
});
