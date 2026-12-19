// Cloudflare Worker: وسيط بين موقع Showbiz و CJ Dropshipping
// المفاتيح السرية تنحط في إعدادات Cloudflare (Secrets)، ما تنحط في الكود:
//   CJ_API_KEY   (إلزامي)
//   CJ_ORIGIN    (اختياري، بلد الانطلاق، الافتراضي CN)
//
// الأوامر:
//   GET  ?action=list            منتجات قائمة "منتجاتي" في CJ (القائمة تتجدد كل مرة، وتفاصيل المنتج تنحفظ ساعة)
//   GET  ?action=ids             أرقام منتجات My Products بس (للجلب على دفعات)
//   GET  ?action=details&pids=a,b  تفاصيل لين 6 منتجات في الطلب الواحد
//   GET  ?pid=...                تفاصيل منتج واحد
//   POST ?action=freight         طرق الشحن وأسعارها بعملة الدولة (تكلفة CJ، بدون مخاطرة)
//        body: { "country": "BH", "items": [ { "vid": "...", "qty": 2 } ] }
//   POST ?action=unit            شحن كل منتج (USD) للدولة، يُستخدم لإضافة نصيب من الشحن على سعر المنتج (حتى 10 منتجات، 6 ساعات)
//        body: { "country": "BH", "vids": [ "..." ] }  ->  { "usd": { "vid": 1.23 } }
//   POST ?action=avail           هل كل منتج يتشحن للدولة (حتى 10 منتجات، نتيجة كل منتج 6 ساعات)
//        body: { "country": "BH", "vids": [ "..." ] }  ->  { "available": { "vid": true|false } }
//
// أسعار الصرف من open.er-api.com (تتحدث يومياً، والمصدر يطلب ذكره في الموقع).

const ALLOWED_ORIGIN = "https://alooyhelal.github.io";
const CJ_BASE = "https://developers.cjdropshipping.com/api2.0/v1";
const DETAIL_TTL = 60 * 60 * 1000; // تفاصيل كل منتج تنحفظ ساعة، وقائمة المنتجات تنجلب من CJ كل مرة
const FREIGHT_TTL = 10 * 60 * 1000;
const FREIGHT_CACHE_MAX = 500;
const UNIT_TTL_S = 6 * 60 * 60;
const DETAIL_CACHE_S = 60 * 60; // تفاصيل المنتج تنحفظ ساعة في Cache API (تبقى بين الطلبات، مو بس في نفس الـ isolate)

// قواعد السعر (متفق عليها):
//   السعر النهائي = أكبر قيمة بين (الحد الأدنى للدولة) و(تكلفة CJ)، بدون أي هامش مخاطرة
// الحد الأدنى بالدينار البحريني، ويتحول لعملة الدولة بسعر الصرف اليوم
const MIN_FEE_BHD = {
  BH: 2.2,
  SA: 3.3,
  AE: 3.3,
  KW: 3.3,
  QA: 3.3,
  OM: 3.3,
};
const COUNTRY_CURRENCY = { BH: "BHD", SA: "SAR", AE: "AED", KW: "KWD", QA: "QAR", OM: "OMR" };
const CURRENCY_DECIMALS = { BHD: 3, KWD: 3, OMR: 3 };
const FX_TTL = 60 * 60 * 1000;
const FX_URL = "https://open.er-api.com/v6/latest/USD";

let cachedToken = null;
let tokenExpiresAt = 0;
let fxCache = { at: 0, rates: null, date: null };
const freightCache = new Map();

// أسعار الصرف: ساعة في الذاكرة، وإذا فشل التحديث نستخدم آخر سعر معروف
async function getRates() {
  if (fxCache.rates && Date.now() - fxCache.at < FX_TTL) return fxCache;
  try {
    const res = await fetch(FX_URL);
    const d = await res.json();
    if (d.result === "success" && d.rates) {
      fxCache = { at: Date.now(), rates: d.rates, date: d.time_last_update_utc || null };
      return fxCache;
    }
  } catch (e) {}
  if (fxCache.rates) return fxCache;
  throw new Error("fx rates unavailable");
}

// نقرب للأعلى حتى ما ننزل تحت التكلفة بسبب التقريب
const ceilTo = (n, dec) => {
  const f = 10 ** dec;
  return Math.ceil(n * f - 1e-9) / f;
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  };
}

function jsonResponse(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: corsHeaders() });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getToken(env, force = false) {
  if (!force && cachedToken && Date.now() < tokenExpiresAt) return cachedToken;
  const res = await fetch(`${CJ_BASE}/authentication/getAccessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey: env.CJ_API_KEY }),
  });
  const data = await res.json();
  if (!data.data || !data.data.accessToken) {
    throw new Error("token: " + (data.message || res.status));
  }
  cachedToken = data.data.accessToken;
  tokenExpiresAt = Date.now() + 12 * 60 * 60 * 1000;
  return cachedToken;
}

async function cjRequest(env, method, path, body) {
  let token = await getToken(env);
  const send = async (t) => {
    const init = { method, headers: { "CJ-Access-Token": t } };
    if (body !== undefined) {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    const res = await fetch(CJ_BASE + path, init);
    return res.json();
  };
  let data = await send(token);
  if (data.result === false && /token/i.test(data.message || "")) {
    token = await getToken(env, true);
    data = await send(token);
  }
  return data;
}

const cjGet = (env, path) => cjRequest(env, "GET", path);
const cjPost = (env, path, body) => cjRequest(env, "POST", path, body);

function parseImages(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  try {
    const a = JSON.parse(v);
    return Array.isArray(a) ? a : [v];
  } catch (e) {
    return [v];
  }
}

function parseDims(desc) {
  const m = String(desc || "").match(
    /(\d+(?:\.\d+)?)\s*[*x×]\s*(\d+(?:\.\d+)?)\s*[*x×]\s*(\d+(?:\.\d+)?)\s*cm/i
  );
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

// CJ يرجع الأبعاد بالمليمتر
function parseDimsFromItem(item) {
  const L = item.lengthList, W = item.widthList, H = item.heightList;
  if (Array.isArray(L) && Array.isArray(W) && Array.isArray(H) && L[0] && W[0] && H[0]) {
    return [L[0] / 10, W[0] / 10, H[0] / 10];
  }
  return null;
}

// الوزن يجي كنطاق مثل "690.00-750.00"، ناخذ الأعلى (احتياط)
function maxWeight(w) {
  if (!w) return null;
  const nums = String(w).split("-").map(Number).filter((n) => !isNaN(n));
  return nums.length ? Math.max(...nums) : null;
}

// خيارات كل منتج وكل خيار فيه سعره ووزنه وأبعاده وصورته
function variantsOf(d) {
  const arr = Array.isArray(d.variants) ? d.variants : [];
  return arr.map((v) => ({
    vid: v.vid,
    key: v.variantKey || v.variantNameEn || v.vid,
    sku: v.variantSku || null,
    price: v.variantSellPrice != null ? Number(v.variantSellPrice) : null,
    image: v.variantImage || "",
    weightG: v.variantWeight != null ? Number(v.variantWeight) : null,
    dimsCm: v.variantLength
      ? [v.variantLength / 10, v.variantWidth / 10, v.variantHeight / 10]
      : null,
  }));
}

function normalize(item, detail) {
  const d = detail || {};
  const imgs = parseImages(d.productImage || item.bigImage || d.bigImage);
  return {
    pid: item.productId || item.pid || d.pid || null,
    sku: item.sku || d.productSku || null,
    nameEn: item.nameEn || d.productNameEn || "",
    image: imgs[0] || item.bigImage || "",
    images: imgs,
    sellPrice: item.sellPrice || d.sellPrice || null,
    weightG: maxWeight(d.productWeight || item.weight),
    dimsCm: parseDimsFromItem(item) || parseDims(d.description),
    description: d.description || "",
    optionNames: Array.isArray(d.productKeyEnSet) ? d.productKeyEnSet : [],
    variants: variantsOf(d),
  };
}

// النسخة المحفوظة تبقى يوم كامل: الزائر ياخذها على طول، وإذا عمرها أكثر من وقتها تتحدّث من CJ بالخلفية
// (الطلب والدفع ما ياخذون إلا نسخة عمرها أقل من ساعة، عشان السعر)
const KEEP_S = 24 * 60 * 60;
const LIST_FRESH_MS = 2 * 60 * 1000;
const refreshing = new Set(); // اللي قاعد يتحدّث الحين، عشان ما نطلبه من CJ مرتين
const detailKey = (pid) => new Request("https://detail.internal/" + encodeURIComponent(pid));
async function putDetail(pid, detail) {
  await caches.default.put(detailKey(pid), new Response(JSON.stringify({ __at: Date.now(), d: detail }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "max-age=" + KEEP_S },
  }));
}
// { d, stale }: d = التفاصيل المحفوظة (أو null)، stale = عمرها أكثر من ساعة
async function cachedDetail(pid) {
  const hit = await caches.default.match(detailKey(pid));
  if (!hit) return { d: null, stale: false };
  const j = await hit.json().catch(() => null);
  if (j && j.__at && j.d) return { d: j.d, stale: Date.now() - j.__at >= DETAIL_TTL };
  return { d: j, stale: false }; // نسخة قديمة الشكل (تنتهي خلال ساعة)
}
// يحدّث منتجات من CJ بالخلفية، واحد ورا الثاني
function refreshDetails(env, ctx, pids) {
  const todo = pids.filter((pid) => !refreshing.has(pid));
  if (!todo.length || !ctx || !ctx.waitUntil) return;
  todo.forEach((pid) => refreshing.add(pid));
  ctx.waitUntil((async () => {
    for (const pid of todo) {
      try { const d = await cjDetail(env, pid); if (d) await putDetail(pid, d); } catch (e) { /* المرة الجاية */ }
      refreshing.delete(pid);
    }
  })());
}

// ===== نسخة مشتركة من تفاصيل المنتجات (Cloudflare KV) =====
// Cache API ينحفظ بكل مركز Cloudflare لحاله، فالزائر من منطقة ثانية كان ينتظر CJ منتج منتج.
// الحين الـ Cron يحدّث التفاصيل بالخلفية ويحفظها بـ KV (مشترك لكل المناطق)، والزائر ياخذها على طول.
// مقسّمة على أجزاء عشان ما توصل حد حجم المفتاح، وكل دورة تكتب بس الأجزاء اللي تغيّرت (حد الكتابة اليومي).
const DS_SHARDS = 4;
const DS_TICK_CRON = "*/10 * * * *";
const DS_TICK_MAX = 20; // منتجات بكل دورة
const DS_SUB_MAX = 40; // حد الطلبات الفرعية (50 بكل تشغيل)
const DS_MEM_MS = 60 * 1000;
const DS_MAX_AGE_MS = 6 * 60 * 60 * 1000; // أقدم من كذا (الـ Cron واقف): نرجع للطريقة القديمة
const dsMem = {}; // { shard: { at, m } }
function dsShard(pid) {
  let h = 0;
  for (const ch of String(pid)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % DS_SHARDS;
}
// الحقول اللي يحتاجها normalize بس (أصغر)
function dsTrim(d) {
  if (!d) return null;
  return {
    pid: d.pid, productImage: d.productImage, bigImage: d.bigImage, productSku: d.productSku,
    productNameEn: d.productNameEn, productWeight: d.productWeight, sellPrice: d.sellPrice,
    description: d.description, productKeyEnSet: d.productKeyEnSet,
    variants: (Array.isArray(d.variants) ? d.variants : []).map((v) => ({
      vid: v.vid, variantKey: v.variantKey, variantNameEn: v.variantNameEn, variantSku: v.variantSku,
      variantSellPrice: v.variantSellPrice, variantImage: v.variantImage, variantWeight: v.variantWeight,
      variantLength: v.variantLength, variantWidth: v.variantWidth, variantHeight: v.variantHeight,
    })),
  };
}
async function dsRead(env, i, fresh = false) {
  if (!env.DETAILS_KV) return {};
  const mem = dsMem[i];
  if (!fresh && mem && Date.now() - mem.at < DS_MEM_MS) return mem.m;
  const m = (await env.DETAILS_KV.get("details_" + i, "json").catch(() => null)) || {};
  dsMem[i] = { at: Date.now(), m };
  return m;
}
// { pid: { at, d } } للمنتجات المطلوبة اللي موجودة بالنسخة المشتركة
async function dsGet(env, pids) {
  const out = {};
  if (!env.DETAILS_KV) return out;
  const shards = [...new Set(pids.map(dsShard))];
  const maps = await Promise.all(shards.map((i) => dsRead(env, i).catch(() => ({}))));
  shards.forEach((i, n) => pids.forEach((pid) => { if (dsShard(pid) === i && maps[n][pid]) out[pid] = maps[n][pid]; }));
  return out;
}
// دورة الـ Cron: الأقدم (والجديد اللي ما انحفظ) أول، وكل الأجزاء تنقرا مرة وحدة
export async function detailsTick(env) {
  if (!env.DETAILS_KV) return;
  const list = await getMyList(env);
  const pids = list.map((it) => String(it.productId || it.pid || "")).filter(Boolean);
  const maps = [];
  for (let i = 0; i < DS_SHARDS; i++) maps.push(await dsRead(env, i, true));
  const keep = new Set(pids);
  const touched = new Set();
  // المنتجات اللي انشالت من القائمة تنشال من النسخة
  maps.forEach((m, i) => Object.keys(m).forEach((pid) => { if (!keep.has(pid)) { delete m[pid]; touched.add(i); } }));
  const age = (pid) => { const e = maps[dsShard(pid)][pid]; return e ? e.at : 0; };
  const todo = pids.filter((pid) => Date.now() - age(pid) >= DETAIL_TTL).sort((a, b) => age(a) - age(b)).slice(0, DS_TICK_MAX);
  let sub = 2 + DS_SHARDS;
  for (const pid of todo) {
    if (sub + 3 > DS_SUB_MAX - DS_SHARDS) break;
    sub += 3; // CJ (ومعها إعادة) + حفظ بالكاش
    let d = null;
    try { d = await cjDetail(env, pid); } catch (e) { /* الدورة الجاية */ }
    if (!d) continue;
    try { await putDetail(pid, d); } catch (e) { /* الكاش اختياري */ }
    maps[dsShard(pid)][pid] = { at: Date.now(), d: dsTrim(d) };
    touched.add(dsShard(pid));
  }
  for (const i of touched) {
    await env.DETAILS_KV.put("details_" + i, JSON.stringify(maps[i]));
    dsMem[i] = { at: Date.now(), m: maps[i] };
  }
  return { refreshed: todo.length, touched: touched.size };
}

// تفاصيل المنتج: من Cache API إذا عمرها أقل من ساعة، وإلا من CJ
// CJ يحدد عدد الطلبات بالثانية، فنستنى بين الطلبات، ونعيد المحاولة بوقت أطول
async function getDetail(env, pid) {
  const c = await cachedDetail(pid);
  if (c.d && !c.stale) return c.d;
  const detail = await cjDetail(env, pid);
  if (detail) await putDetail(pid, detail);
  return detail || c.d;
}
async function cjDetail(env, pid) {
  let detail = null;
  for (let attempt = 0; attempt < 3 && !detail; attempt++) {
    await sleep(CJ_GAP_MS * (attempt + 1));
    try {
      const dd = await cjGet(env, "/product/query?pid=" + encodeURIComponent(pid));
      if (dd.data) detail = dd.data;
    } catch (e) {
      // نعيد المحاولة
    }
  }
  return detail;
}

// ===== تعديلات الأدمن من Supabase (الأسماء والصور والشحن والربح) =====
// الوسيط يقراها بمفتاح service_role من Secrets، والمتجر ما يوصل لها مباشرة
const ADMIN_TTL = 60 * 1000;
let adminMapsCache = { at: 0, data: null };

async function loadAdminMaps(env) {
  if (adminMapsCache.data && Date.now() - adminMapsCache.at < ADMIN_TTL) return adminMapsCache.data;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const base = env.SUPABASE_URL + "/rest/v1/";
  // المفاتيح الجديدة (sb_secret_) تنرسل بـ apikey بس، ومفاتيح JWT القديمة تحتاج Authorization كمان
  const headers = { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}) };
  const [ovRes, prRes] = await Promise.all([
    fetch(base + "product_overrides?select=*", { headers }),
    fetch(base + "product_pricing?select=*", { headers }),
  ]);
  // إذا فشلت القراءة نوقف (ما نعرض أسعار CJ بدون الربح)
  if (!ovRes.ok || !prRes.ok) throw new Error("supabase " + ovRes.status + "/" + prRes.status);
  const ovs = await ovRes.json();
  const prs = await prRes.json();
  const data = {
    ov: Object.fromEntries(ovs.map((r) => [String(r.product_id), r])),
    pr: Object.fromEntries(prs.map((r) => [String(r.product_id), r])),
  };
  adminMapsCache = { at: Date.now(), data };
  return data;
}

// يطبّق تعديلات الأدمن على المنتج
// السعر النهائي = تكلفة CJ + مبلغ الشحن المضاف + نسبة الربح
// التكلفة الأصلية ومبلغ الشحن ونسبة الربح ما يرجعون للمتجر، السعر النهائي بس
export function applyAdmin(p, maps, pid) {
  const ov = maps.ov[String(pid)] || null;
  const pr = maps.pr[String(pid)] || null;
  const shipAdd = pr ? Number(pr.ship_add) || 0 : 0;
  const margin = pr ? Number(pr.margin_pct) || 0 : 0;
  const out = { ...p, cjNameEn: p.nameEn };
  if (ov) {
    if (ov.name_ar) out.nameAr = ov.name_ar;
    if (ov.name_en) out.nameEn = ov.name_en;
    if (ov.image_url) {
      out.image = ov.image_url;
      out.images = [ov.image_url, ...(p.images || []).slice(1)];
    }
  }
  out.variants = p.variants.map((v) => {
    if (v.price == null || isNaN(v.price)) return v;
    return {
      ...v,
      price: +(v.price + shipAdd + (v.price * margin) / 100).toFixed(2),
    };
  });
  return out;
}

// ===== تعديلات اللوحة على المنتج (product_overrides): الاسم والوصف والصور والخيارات والإخفاء =====
// الأسعار ما تنلمس هني: تبقى سعر CJ لين يتقرر التسعير
const OV_TTL = 60 * 1000;
let ovCache = { at: 0, data: null };
async function loadOvMap(env) {
  if (ovCache.data && Date.now() - ovCache.at < OV_TTL) return ovCache.data;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !env.SUPABASE_URL) return {};
  const headers = { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}) };
  try {
    const r = await fetch(env.SUPABASE_URL + "/rest/v1/product_overrides?select=*", { headers });
    if (!r.ok) throw new Error("supabase " + r.status);
    const rows = await r.json();
    const data = Object.fromEntries(rows.map((x) => [String(x.product_id), x]));
    ovCache = { at: Date.now(), data };
    return data;
  } catch (e) {
    console.log("overrides load error " + String(e.message || e));
    return ovCache.data || {};
  }
}
function ovBlocks(s) {
  try { const b = typeof s === "string" ? JSON.parse(s) : s; return Array.isArray(b) ? b : null; } catch (e) { return null; }
}
// يرجّع null إذا المنتج مخفي
function applyOv(p, ov) {
  if (!ov) return p;
  if (ov.hidden) return null;
  const out = { ...p, cjNameEn: p.nameEn };
  if (ov.name_ar) out.nameAr = ov.name_ar;
  if (ov.name_en) out.nameEn = ov.name_en;
  const txt = (b) => b.filter((x) => x && x.t).map((x) => String(x.t)).join("\n\n");
  const be = ovBlocks(ov.desc_en), ba = ovBlocks(ov.desc_ar);
  if (be) { out.descBlocksEn = be; out.descEn = txt(be); }
  if (ba) { out.descBlocksAr = ba; out.descAr = txt(ba); }
  if (Array.isArray(ov.media) && ov.media.length) {
    const imgs = ov.media.filter((m) => m && !m.hidden && /^https:\/\//.test(String(m.url || ""))).map((m) => String(m.url));
    if (imgs.length) { out.images = imgs; out.image = imgs[0]; }
  } else if (ov.image_url) {
    out.image = ov.image_url;
    out.images = [ov.image_url, ...(p.images || []).slice(1)];
  }
  if (ov.variants && typeof ov.variants === "object") {
    out.variants = (p.variants || [])
      .filter((v) => !(ov.variants[String(v.vid)] || {}).hidden)
      .map((v) => {
        const o = ov.variants[String(v.vid)];
        if (!o) return v;
        return { ...v, keyCj: v.key, key: o.name_en || v.key, keyAr: o.name_ar || v.keyAr || "" };
      });
  }
  return out;
}

// ===== جلب المنتجات على دفعات (حد الخطة المجانية 50 طلب داخلي لكل تشغيل) =====
// ?action=ids يرجّع أرقام المنتجات بس، و ?action=details&pids=a,b يرجّع تفاصيل لين DETAILS_MAX منتج
const DETAILS_MAX = 6;
// كل صفحات «منتجاتي» في CJ (100 بالصفحة) لين تخلص، بدون حد لعدد المنتجات
const MY_PAGE = 100;
const MY_PAGES_MAX = 40;
export async function fetchMyAll(env) {
  const all = [];
  for (let page = 1; page <= MY_PAGES_MAX; page++) {
    if (page > 1) await new Promise((r) => setTimeout(r, 1100)); // حد الطلبات بالثانية في CJ
    const d = await cjGet(env, "/product/myProduct/query?pageNum=" + page + "&pageSize=" + MY_PAGE);
    const list = Array.isArray(d.data?.content) ? d.data.content : Array.isArray(d.data?.list) ? d.data.list : null;
    if (d.result === false || !list) {
      if (page > 1) break; // الصفحات الأولى وصلت، نكتفي فيها
      console.log("CJ myProduct fail " + JSON.stringify({ result: d.result, code: d.code, message: d.message }));
      throw new Error("CJ: " + (d.message || d.code || "no data"));
    }
    all.push(...list);
    const total = Number(d.data?.totalRecords ?? d.data?.total ?? 0);
    if (list.length < MY_PAGE || (total && all.length >= total)) break;
  }
  const seen = new Set();
  return all.filter((it) => { const k = String(it.productId || it.pid || ""); if (!k || seen.has(k)) return false; seen.add(k); return true; });
}
const LIST_KEY = "https://list.internal/raw2";
async function putList(list) {
  await caches.default.put(new Request(LIST_KEY), new Response(JSON.stringify({ __at: Date.now(), list }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "max-age=" + KEEP_S },
  }));
}
async function getMyList(env, ctx) {
  const hit = await caches.default.match(new Request(LIST_KEY));
  const j = hit ? await hit.json().catch(() => null) : null;
  if (j && Array.isArray(j.list)) {
    if (Date.now() - j.__at >= LIST_FRESH_MS && ctx && ctx.waitUntil && !refreshing.has("__list")) {
      refreshing.add("__list");
      ctx.waitUntil(fetchMyAll(env).then(putList).catch(() => {}).finally(() => refreshing.delete("__list")));
    }
    return j.list;
  }
  const list = await fetchMyAll(env);
  await putList(list);
  return list;
}

async function handleIds(env, ctx) {
  const list = await getMyList(env, ctx);
  const pids = list.map((it) => it.productId || it.pid).filter(Boolean).map(String);
  return jsonResponse({ pids, count: pids.length });
}

export async function handleDetails(env, pidsParam, raw = false, ctx = null) {
  const want = String(pidsParam || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, DETAILS_MAX);
  if (!want.length) return jsonResponse({ error: "missing pids" }, 400);
  const list = await getMyList(env, ctx);
  const byPid = Object.fromEntries(list.map((it) => [String(it.productId || it.pid), it]));
  const ovs = raw ? {} : await loadOvMap(env);
  const products = [];
  const stale = [];
  // النسخة المشتركة أول (الـ Cron يحدّثها)، وإذا المنتج مو فيها نرجع للطريقة القديمة
  const shared = raw ? {} : await dsGet(env, want).catch(() => ({}));
  for (const pid of want) {
    const item = byPid[pid] || { pid };
    // الأدمن ياخذ من CJ لو النسخة قديمة، والزائر ياخذ المحفوظ على طول وتتحدّث بالخلفية
    const c = raw ? { d: null } : shared[pid] && Date.now() - shared[pid].at < DS_MAX_AGE_MS ? { d: shared[pid].d, stale: false } : await cachedDetail(pid);
    if (c.stale) stale.push(pid);
    const detail = c.d || await getDetail(env, pid);
    const base = normalize(item, detail);
    const p = raw ? base : applyOv(base, ovs[pid]);
    if (p && p.variants.length > 0) products.push(p);
  }
  refreshDetails(env, ctx, stale);
  return jsonResponse({ products, count: products.length });
}

async function handleList(env, stream = false) {
  // القائمة تنجلب من CJ كل مرة (أي منتج جديد يطلع مباشرة بعد الريفرش)
  const maps = await loadAdminMaps(env);
  const list = await fetchMyAll(env).catch(() => []);

  if (!stream) {
    // بالتسلسل (واحد ورا الثاني) عشان CJ ما يرفض الطلبات المتزامنة
    const products = [];
    for (const item of list) {
      const pid = item.productId || item.pid;
      const detail = pid ? await getDetail(env, pid) : null;
      products.push(applyAdmin(normalize(item, detail), maps, pid));
    }
    return jsonResponse({ products, count: products.length });
  }

  // وضع البث (NDJSON): كل منتج يُرسل فور ما تجهز تفاصيله، عشان الموقع يعرضه تدريجياً
  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      let count = 0;
      try {
        for (const item of list) {
          const pid = item.productId || item.pid;
          const detail = pid ? await getDetail(env, pid) : null;
          const p = applyAdmin(normalize(item, detail), maps, pid);
          if (p.variants.length > 0) {
            controller.enqueue(enc.encode(JSON.stringify({ product: p }) + "\n"));
            count++;
          }
        }
        controller.enqueue(enc.encode(JSON.stringify({ done: true, count }) + "\n"));
      } catch (e) {
        controller.enqueue(enc.encode(JSON.stringify({ error: String(e.message || e) }) + "\n"));
      }
      controller.close();
    },
  });
  return new Response(body, {
    headers: { ...corsHeaders(), "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
}

async function handleProduct(env, pid) {
  const maps = await loadAdminMaps(env);
  const d = await cjGet(env, "/product/query?pid=" + encodeURIComponent(pid));
  return jsonResponse(applyAdmin(normalize(d.data || {}, d.data || {}), maps, pid));
}

// فلترة الطرق حسب الدولة: كل دولة تظهر فيها الطرق المعتمدة فقط
// الدول غير الموجودة هنا ترجع كما هي
// إذا ما رجعت CJ أي طريقة معتمدة للسلة، ترجع قائمة فاضية (بدون بدائل) ويطلع تحذير في السجل
const ALLOWED_CARRIERS = {
  SA: ["CJPacket Sensitive"],
  OM: ["CJPacket Liquid Line", "DHL Official"],
  BH: ["CJPacket Sensitive", "CJPacket Liquid Line"],
  AE: ["CJPacket Ordinary", "CJPacket Sensitive", "CJPacket Liquid Line"],
  QA: ["CJPacket Sensitive", "CJPacket Liquid Line"],
  KW: ["CJPacket Sensitive"],
};
export function filterMethodsForCountry(country, methods) {
  const allowed = ALLOWED_CARRIERS[country];
  if (!allowed) return methods;
  const kept = methods.filter((m) => allowed.includes(m.carrier));
  if (!kept.length) console.warn(country + ": no approved carrier offered by CJ for this cart");
  return kept;
}

async function handleFreight(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "bad json" }, 400);
  }
  const q = await freightQuote(env, body.country, body.items);
  return q.error ? jsonResponse({ error: q.error }, q.status) : jsonResponse(q.body);
}

// طرق الشحن وأسعارها لسلة ودولة: { body } أو { error, status }
async function freightQuote(env, countryIn, itemsIn) {
  const country = String(countryIn || "").toUpperCase();
  const currency = COUNTRY_CURRENCY[country];
  if (!currency) return { error: "unsupported country", status: 400 };

  const items = Array.isArray(itemsIn) ? itemsIn : [];
  if (!items.length || items.length > 50) return { error: "bad items", status: 400 };

  const lines = items.map((i) => ({
    vid: String(i.vid || ""),
    quantity: Math.floor(Number(i.qty)),
  }));
  if (lines.some((l) => !l.vid || !(l.quantity >= 1 && l.quantity <= 99))) {
    return { error: "bad item", status: 400 };
  }

  // نفس السلة والوجهة ترجع من الذاكرة المؤقتة (تقلل الطلبات لـ CJ)
  const key = country + "|" + lines.map((l) => l.vid + "x" + l.quantity).sort().join(",");
  const hit = freightCache.get(key);
  if (hit && Date.now() - hit.at < FREIGHT_TTL) return { body: hit.body };

  let fx;
  try {
    fx = await getRates();
  } catch (e) {
    return { error: "rates unavailable", status: 503 };
  }
  const rate = fx.rates[currency];
  const rateBHD = fx.rates.BHD;
  if (!rate || !rateBHD) return { error: "rate missing", status: 503 };

  // كل المبالغ نحولها من الدولار لعملة الدولة بسعر اليوم
  const dec = CURRENCY_DECIMALS[currency] ?? 2;
  const bhdToLocal = rate / rateBHD;
  const minFee = MIN_FEE_BHD[country] * bhdToLocal;

  const origin = env.CJ_ORIGIN || "CN";
  const freightBody = { startCountryCode: origin, endCountryCode: country, products: lines };
  let d = await cjPost(env, "/logistic/freightCalculate", freightBody);
  if (!Array.isArray(d.data)) {
    // محاولة ثانية بعد وقت قصير (CJ يرفض الطلبات السريعة أحياناً)
    await sleep(CJ_GAP_MS);
    d = await cjPost(env, "/logistic/freightCalculate", freightBody);
  }
  if (!Array.isArray(d.data)) {
    return { error: "cj: " + (d.message || "no freight data"), status: 502 };
  }
  // تشخيص: يطبع الحقول الخام اللي يرجعها CJ لكل طريقة (يظهر بس في Logs الخاص بـ Cloudflare، ما يوصل للعميل)
  console.log("CJ_FREIGHT_RAW " + country + " " + JSON.stringify(d.data));

  // أسعار المنتجات بالموقع هي سعر CJ الأصلي (بدون إضافة شحن)، فالشحن يظهر كامل عند الدفع
  // التكلفة الداخلية ما تنرجع للعميل، ينرجع السعر النهائي بس
  const methods = filterMethodsForCountry(country, d.data
    .map((m) => {
      const costUsd = Number(m.logisticPrice) || 0;
      const cost = costUsd * rate;
      const price = Math.max(minFee, cost);
      return {
        carrier: m.logisticName || "",
        aging: m.logisticAging || "",
        price: ceilTo(price, dec),
      };
    })
    .sort((a, b) => a.price - b.price));

  // فحص شمول الضريبة: نبحث في ردّ CJ عن أي حقل يتكلم عن الضريبة/الرسوم.
  // إذا ما لقينا شي، الحالة تكون unavailable، والموقع لازم يعرض رسالة بدل ما يخمّن.
  const TAX_FIELD = /tax|vat|duty|duties|customs|ضريب|رسوم/i;
  const taxFields = [];
  for (const m of d.data) {
    for (const k of Object.keys(m || {})) {
      if (TAX_FIELD.test(k) && !taxFields.includes(k)) taxFields.push(k);
    }
  }
  const taxInfo = {
    status: taxFields.length ? "found" : "unavailable",
    fields: taxFields,
  };

  const result = { country, currency, decimals: dec, rate, methods, taxInfo, rateDate: fx.date, at: Date.now() };
  if (freightCache.size >= FREIGHT_CACHE_MAX) freightCache.clear();
  freightCache.set(key, { at: Date.now(), body: result });
  return { body: result };
}

// توفر الشحن لكل منتج ولكل دولة: نداء واحد لـ CJ لكل منتج، ونتيجته تنحفظ 6 ساعات
// في ذاكرة Cloudflare (Cache API) فكل الزوار يستخدمون نفس النتيجة ما يستهلكون الرصيد.
const AVAIL_TTL_S = 6 * 60 * 60;
const AVAIL_MAX_VIDS = 10;
const CJ_GAP_MS = 1100; // فاصل بين نداءات CJ (حد الطلبات بالثانية)

async function availFor(env, country, vid, info) {
  const cacheKey = new Request("https://avail.internal/" + country + "/" + encodeURIComponent(vid));
  const cache = caches.default;
  const hit = await cache.match(cacheKey);
  if (hit) return (await hit.json()).ok;
  if (info) info.cj = true;

  const origin = env.CJ_ORIGIN || "CN";
  const d = await cjPost(env, "/logistic/freightCalculate", {
    startCountryCode: origin,
    endCountryCode: country,
    products: [{ vid: vid, quantity: 1 }],
  });
  if (!Array.isArray(d.data)) throw new Error("cj: " + (d.message || "no freight data"));
  const ok = d.data.length > 0;
  await cache.put(cacheKey, new Response(JSON.stringify({ ok: ok }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "max-age=" + AVAIL_TTL_S },
  }));
  return ok;
}

// شحن منتج واحد للدولة بالدولار (أرخص طريقة)، ينحفظ 6 ساعات
async function unitUsdFor(env, country, vid) {
  const cacheKey = new Request("https://unit.internal/" + country + "/" + encodeURIComponent(vid));
  const cache = caches.default;
  const hit = await cache.match(cacheKey);
  if (hit) return (await hit.json()).usd;

  const origin = env.CJ_ORIGIN || "CN";
  const d = await cjPost(env, "/logistic/freightCalculate", {
    startCountryCode: origin,
    endCountryCode: country,
    products: [{ vid: vid, quantity: 1 }],
  });
  if (!Array.isArray(d.data)) throw new Error("cj: " + (d.message || "no freight data"));
  const prices = d.data.map((m) => Number(m.logisticPrice)).filter((n) => !isNaN(n) && n >= 0);
  const usd = prices.length ? Math.min(...prices) : 0;
  await cache.put(cacheKey, new Response(JSON.stringify({ usd: usd }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "max-age=" + UNIT_TTL_S },
  }));
  return usd;
}

async function handleUnit(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "bad json" }, 400);
  }
  const country = String(body.country || "").toUpperCase();
  if (!COUNTRY_CURRENCY[country]) return jsonResponse({ error: "unsupported country" }, 400);
  const vids = Array.isArray(body.vids) ? body.vids.map(String).filter(Boolean) : [];
  if (!vids.length || vids.length > AVAIL_MAX_VIDS) return jsonResponse({ error: "bad vids" }, 400);

  const usd = {};
  for (let i = 0; i < vids.length; i++) {
    if (i > 0) await sleep(CJ_GAP_MS);
    try {
      usd[vids[i]] = await unitUsdFor(env, country, vids[i]);
    } catch (e) {
      // منتج ما انجلب شحنه، يرجع بدونه
    }
  }
  return jsonResponse({ country, usd });
}

async function handleAvail(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "bad json" }, 400);
  }
  const country = String(body.country || "").toUpperCase();
  if (!COUNTRY_CURRENCY[country]) return jsonResponse({ error: "unsupported country" }, 400);
  const vids = Array.isArray(body.vids) ? body.vids.map(String).filter(Boolean) : [];
  if (!vids.length || vids.length > AVAIL_MAX_VIDS) return jsonResponse({ error: "bad vids" }, 400);

  const available = {};
  for (let i = 0; i < vids.length; i++) {
    if (i > 0) await sleep(CJ_GAP_MS);
    available[vids[i]] = await availFor(env, country, vids[i]);
  }
  return jsonResponse({ country, available });
}

// ===== توفر الشحن لكل المتجر: الوسيط يفحصه بالخلفية شوي شوي، ويحفظه بجدول settings =====
// كل دولة لها سطر (ship_avail_BH ...) فيه الخيارات اللي انفحصت، والمتجر يقرا بس اللي ما تتشحن.
// الفحص أبطأ من حد CJ عشان طلبات الزوار (الشحن والطلب) ما تنرفض، وجولة كاملة جديدة كل 12 ساعة.
const SA_COUNTRIES = Object.keys(COUNTRY_CURRENCY);
const SA_TICK_CALLS = 20; // نداءات CJ بكل دورة (الدورة كل دقيقة من Cron)
const SA_FETCH_CALLS = 4; // دورة صغيرة مع طلبات الزوار (إذا ما فيه Cron)
const SA_GAP_MS = 2500;
const SA_ROUND_MS = 12 * 60 * 60 * 1000;
const SA_LEASE_MS = 90 * 1000;
const SA_MAP_CACHE_S = 300;
// Cloudflare يسمح بـ 50 طلب فرعي بكل تشغيل (ومعها الكاش وSupabase)، فنوقف عند 30 ونخلّي الباقي لحفظ التقدم
const SA_SUB_MAX = 30;

async function sbSettings(env, keys) {
  const rows = await sbGet(env, "settings?select=key,value&key=in.(" + keys.map(encodeURIComponent).join(",") + ")");
  return Object.fromEntries((rows || []).map((r) => [r.key, r.value]));
}
async function sbSetSetting(env, key, value) {
  const r = await fetch(env.SUPABASE_URL + "/rest/v1/settings?on_conflict=key", {
    method: "POST",
    headers: sbHeaders(env, { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }),
    body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error("supabase " + r.status);
}

let saLastTry = 0;
async function shipAvailTick(env, budget) {
  const now = Date.now();
  if (now - saLastTry < 50 * 1000) return;
  saLastTry = now;
  let job = (await sbSettings(env, ["ship_avail_job"])).ship_avail_job || { pi: 0, k: 0, started: now, finished: false };
  if (job.lease && job.lease > now) return;
  if (job.finished) {
    if (now - (job.started || 0) < SA_ROUND_MS) return;
    job = { pi: 0, k: 0, started: now, finished: false };
  }
  job.lease = now + SA_LEASE_MS;
  await sbSetSetting(env, "ship_avail_job", job);
  const s = await sbSettings(env, SA_COUNTRIES.map((c) => "ship_avail_" + c));

  const pids = (await getMyList(env)).map((it) => String(it.productId || it.pid || "")).filter(Boolean);
  const maps = {};
  SA_COUNTRIES.forEach((c) => { const v = s["ship_avail_" + c]; maps[c] = { done: !!(v && v.done), at: (v && v.at) || 0, m: (v && v.m) || {} }; });
  const touched = new Set();
  let pi = job.pi || 0, k = job.k || 0, calls = 0, sub = 0;
  try {
    while (calls < budget && sub < SA_SUB_MAX && pi < pids.length) {
      sub += 4; // التفاصيل: كاش + CJ (مع إعادة) + حفظ
      const detail = await getDetail(env, pids[pi]);
      const vids = detail ? variantsOf(detail).map((v) => String(v.vid || "")).filter(Boolean) : [];
      const pairs = [];
      SA_COUNTRIES.forEach((c) => vids.forEach((v) => pairs.push([c, v])));
      while (k < pairs.length && calls < budget && sub < SA_SUB_MAX) {
        const [c, v] = pairs[k];
        const info = {};
        sub += 1;
        const val = (await availFor(env, c, v, info)) ? 1 : 0;
        if (maps[c].m[v] !== val) { maps[c].m[v] = val; touched.add(c); }
        k++;
        if (info.cj) { calls++; sub += 2; await sleep(SA_GAP_MS); }
      }
      if (k >= pairs.length) { pi++; k = 0; }
    }
  } catch (e) {
    // CJ رفض (حد الطلبات أو خطأ): نوقف هالدورة ونكمل من نفس المكان بالدورة الجاية
    console.log("ship avail stop " + String(e.message || e));
  }
  const finished = pi >= pids.length;
  for (const c of SA_COUNTRIES) {
    if (!touched.has(c) && !(finished && !maps[c].done)) continue;
    if (finished) { maps[c].done = true; maps[c].at = now; }
    await sbSetSetting(env, "ship_avail_" + c, maps[c]);
  }
  await sbSetSetting(env, "ship_avail_job", finished
    ? { pi: 0, k: 0, started: job.started, finished: true }
    : { pi, k, started: job.started, finished: false });
}

// المتجر يقرا الخيارات اللي ما تتشحن للدولة (تنحفظ 5 دقايق)
async function handleAvailMap(env, countryIn, ctx) {
  const country = String(countryIn || "").toUpperCase();
  if (!COUNTRY_CURRENCY[country]) return jsonResponse({ error: "unsupported country" }, 400);
  if (ctx) ctx.waitUntil(shipAvailTick(env, SA_FETCH_CALLS).catch((e) => console.log("ship avail " + String(e.message || e))));
  const key = new Request("https://availmap.internal/" + country);
  const hit = await caches.default.match(key);
  if (hit) return hit;
  const s = await sbSettings(env, ["ship_avail_" + country]);
  const v = s["ship_avail_" + country] || {};
  const m = v.m || {};
  const body = { country, done: !!v.done, at: v.at || 0, checked: Object.keys(m).length, no: Object.keys(m).filter((vid) => !m[vid]) };
  const res = new Response(JSON.stringify(body), {
    headers: { ...corsHeaders(), "Content-Type": "application/json", "Cache-Control": "max-age=" + SA_MAP_CACHE_S },
  });
  await caches.default.put(key, res.clone());
  return res;
}

// ===== Supabase من الوسيط (مفتاح service_role من Secrets) =====
function sbHeaders(env, extra) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  return { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}), ...(extra || {}) };
}
async function sbGet(env, path) {
  const r = await fetch(env.SUPABASE_URL + "/rest/v1/" + path, { headers: sbHeaders(env) });
  if (!r.ok) throw new Error("supabase " + r.status);
  return r.json();
}

// صاحب الطلب من التوكن اللي يرسله المتصفح (Authorization: Bearer ...)، ويرجع null إذا مو صالح
async function userFromRequest(request, env) {
  const m = /^Bearer\s+(.+)$/i.exec(request.headers.get("Authorization") || "");
  if (!m || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    const r = await fetch(env.SUPABASE_URL + "/auth/v1/user", {
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: "Bearer " + m[1] },
    });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u : null;
  } catch (e) {
    return null;
  }
}

// الأدمن: حسابه في admins أو admin_accounts. النتيجة تنحفظ 5 دقايق لكل حساب
const adminCache = new Map();
async function isAdminUser(env, uid) {
  const hit = adminCache.get(uid);
  if (hit && Date.now() - hit.at < 5 * 60 * 1000) return hit.ok;
  let ok = false;
  try {
    const id = encodeURIComponent(uid);
    const [a, b] = await Promise.all([
      sbGet(env, "admins?select=user_id&user_id=eq." + id),
      sbGet(env, "admin_accounts?select=user_id&user_id=eq." + id),
    ]);
    ok = (Array.isArray(a) && a.length > 0) || (Array.isArray(b) && b.length > 0);
  } catch (e) {
    ok = false;
  }
  if (adminCache.size > 200) adminCache.clear();
  adminCache.set(uid, { at: Date.now(), ok });
  return ok;
}
async function adminFromRequest(request, env) {
  const u = await userFromRequest(request, env);
  return u && (await isAdminUser(env, u.id)) ? u : null;
}

// ===== حد الطلبات: 60 طلب بالدقيقة لكل جهاز (IP)، والأدمن مستثنى =====
// العداد في ذاكرة الوسيط، فهو حماية من الاستهلاك الواضح مو حد دقيق
const RATE_MAX = 60;
const RATE_WINDOW_MS = 60 * 1000;
const rateHits = new Map();
function rateLimited(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "?";
  const now = Date.now();
  let e = rateHits.get(ip);
  if (!e || now - e.at > RATE_WINDOW_MS) e = { at: now, n: 0 };
  e.n++;
  if (rateHits.size > 5000) rateHits.clear();
  rateHits.set(ip, e);
  return e.n > RATE_MAX;
}

// ===== الطلب: الوسيط يحسب الأسعار والخصم والكوبون والشحن بنفسه، وهو اللي يحفظ الطلب =====
// سعر الصرف الثابت للمتجر (نفس COUNTRIES في الصفحات) وحد الشحن المجاني بعملة الدولة
const STORE_RATE = { BH: 0.377, SA: 3.75, AE: 3.6725, KW: 0.307, QA: 3.64, OM: 0.385 };
const FREE_SHIP_LOCAL = { BH: 20, SA: 300, AE: 300, KW: 30, QA: 300, OM: 30 };
const RATE_BHD_STORE = 0.377;
const ORDER_MAX_LINES = 20;
const PAY_METHODS = ["card", "apple_pay", "benefit", "cash", "center"];
const roundTo = (n, dec) => Math.round(n * 10 ** dec) / 10 ** dec;

function discLive(d, now) {
  return d.active && (!d.starts_at || Date.parse(d.starts_at) <= now) && (!d.ends_at || Date.parse(d.ends_at) >= now);
}
// مسارات فئات المنتج من الجذر (معرّفات). المسار اللي فيه فئة مخفية ما ينحسب (نفس المتجر)
function catPaths(pid, cats, pcs) {
  const ids = pcs.filter((r) => String(r.product_id) === String(pid)).map((r) => String(r.category_id));
  return ids.map((id) => {
    const out = [];
    let cur = id, n = 0;
    while (cur) {
      const c = cats.get(cur);
      if (!c || ++n > 10) return null;
      out.unshift(cur);
      cur = c.parent_id;
    }
    return out;
  }).filter(Boolean);
}
function discCovers(d, pid, paths) {
  if (d.scope === "all") return true;
  const ids = (d.scope_ids || []).map(String);
  if (d.scope === "prod") return ids.includes(String(pid));
  return paths.some((path) => path.some((id) => ids.includes(String(id))));
}
// نفس applyDisc في المتجر: الأساس = أرخص خيار، والخيار المشمول ينزل بنفس نسبة الأساس
function applyDiscServer(p, d) {
  p.variants.forEach((v) => { v.basePrice = Number(v.price) || 0; v.price = v.basePrice; v.compareAt = v.basePrice; });
  if (!d) return p;
  const base = Math.min(...p.variants.map((v) => v.basePrice));
  const nb = Math.max(0, d.kind === "pct" ? base * (1 - Math.min(100, Number(d.value) || 0) / 100) : base - (Number(d.value) || 0) / RATE_BHD_STORE);
  const ratio = base > 0 ? nb / base : 1;
  const rule = d.scope === "prod" && d.variant_rules ? d.variant_rules[String(p.pid)] : null;
  const full = (v) => !rule || rule.mode === "all" || (rule.mode === "pick" && (rule.vids || []).map(String).includes(String(v.vid)));
  p.variants.forEach((v) => {
    const extra = Math.max(0, v.basePrice - base);
    v.price = Math.max(0, Math.round((nb + extra * (full(v) ? ratio : 1)) * 100) / 100);
  });
  p.disc = { name: d.name || "" };
  return p;
}
// نفس coupon.js
function cpnLineOk(c, l) {
  if (!c) return true;
  if (!c.include_sale && l.onSale) return false;
  return c.scope === "all" || (c.pids || []).map(String).includes(String(l.pid));
}
const linesSum = (ls) => ls.reduce((s, l) => s + l.unitUSD * l.qty, 0);
function cpnMinOk(c, ls) { return !!c && linesSum(ls) * RATE_BHD_STORE + 1e-9 >= (Number(c.min_order_bhd) || 0); }
function cpnDiscountUSD(c, ls) {
  if (!c || c.kind === "ship" || !cpnMinOk(c, ls)) return 0;
  const base = linesSum(ls.filter((l) => cpnLineOk(c, l)));
  if (c.kind === "pct") return (base * Math.min(100, Number(c.value) || 0)) / 100;
  return Math.min(base, (Number(c.value) || 0) / RATE_BHD_STORE);
}
function cpnFreeShip(c, ls) { return !!c && c.kind === "ship" && cpnMinOk(c, ls) && ls.some((l) => cpnLineOk(c, l)); }

async function couponFor(env, code, uid) {
  if (!code) return null;
  const r = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/check_coupon", {
    method: "POST",
    headers: sbHeaders(env, { "Content-Type": "application/json" }),
    body: JSON.stringify({ p_code: String(code) }),
  });
  if (!r.ok) throw new Error("coupon " + r.status);
  const c = await r.json();
  if (!c || !c.ok) return { bad: (c && c.reason) || "bad" };
  // مرة وحدة لكل زبون (الدالة ما تعرف الزبون لأن النداء من الوسيط)
  const rows = await sbGet(env, "coupons?select=once_per_customer&code=eq." + encodeURIComponent(c.code));
  if (rows[0] && rows[0].once_per_customer) {
    const used = await sbGet(env, "orders?select=id&customer_id=eq." + encodeURIComponent(uid) + "&coupon=ilike." + encodeURIComponent(c.code) + "&limit=1");
    if (used.length) return { bad: "used" };
  }
  return c;
}

// سعر الشحن (بعملة دولة العنوان) بعملة التفضيلات: نرجعه للدولار بسعر CJ ثم بسعر المتجر، ونقرّب للأعلى (نفس اللي بالسلة)
function shipInCur(price, fxRate, country, cur, dec) {
  if (cur === country || !fxRate) return price;
  return ceilTo((price / fxRate) * STORE_RATE[cur], dec);
}

async function handleOrder(request, env) {
  const user = await userFromRequest(request, env);
  if (!user) return jsonResponse({ error: "login" }, 401);
  let body;
  try { body = await request.json(); } catch (e) { return jsonResponse({ error: "bad json" }, 400); }

  // الحساب لازم يكون مكتمل
  const prof = (await sbGet(env, "customers?select=first_name,last_name,phone,email&id=eq." + encodeURIComponent(user.id)))[0];
  const filled = (k) => String((prof && prof[k]) || "").trim() !== "";
  if (!prof || !["first_name", "last_name", "phone", "email"].every(filled)) return jsonResponse({ error: "incomplete" }, 403);

  // العنوان لازم يكون للزبون نفسه، ودولته هي وين يتشحن الطلب
  const addr = (await sbGet(env, "addresses?select=*&id=eq." + encodeURIComponent(String(body.address_id || "")) + "&user_id=eq." + encodeURIComponent(user.id)))[0];
  if (!addr) return jsonResponse({ error: "address" }, 400);
  const country = String(addr.country || "").toUpperCase();
  if (!STORE_RATE[country]) return jsonResponse({ error: "unsupported country" }, 400);
  // عملة الطلب من دولة التفضيلات (body.country)، والشحن يتحسب لدولة العنوان ويتحوّل لها
  let cur = String(body.country || "").toUpperCase();
  if (!STORE_RATE[cur]) cur = country;
  const dec = CURRENCY_DECIMALS[COUNTRY_CURRENCY[cur]] ?? 2;

  const want = Array.isArray(body.items) ? body.items : [];
  if (!want.length || want.length > ORDER_MAX_LINES) return jsonResponse({ error: "bad items" }, 400);
  const items = want.map((i) => ({ pid: String(i.pid || ""), vid: String(i.vid || ""), qty: Math.floor(Number(i.qty)) }));
  if (items.some((i) => !i.pid || !i.vid || !(i.qty >= 1 && i.qty <= 99))) return jsonResponse({ error: "bad item" }, 400);

  // الخصومات والفئات وتعديلات اللوحة
  const now = Date.now();
  const [discs, catRows, pcs, ovs] = await Promise.all([
    sbGet(env, "product_discounts?select=*&active=eq.true&order=created_at.desc"),
    sbGet(env, "categories?select=id,parent_id,hidden"),
    sbGet(env, "product_categories?select=product_id,category_id"),
    loadOvMap(env),
  ]);
  const cats = new Map(catRows.filter((c) => !c.hidden).map((c) => [String(c.id), { parent_id: c.parent_id ? String(c.parent_id) : "" }]));
  const live = discs.filter((d) => discLive(d, now));

  // سعر كل خيار من CJ بنفس طريقة المتجر (تعديلات اللوحة ثم الخصم)
  const lines = [];
  const prodCache = {};
  for (const it of items) {
    if (!prodCache[it.pid]) {
      const detail = await getDetail(env, it.pid);
      if (!detail) return jsonResponse({ error: "unavailable", vid: it.vid }, 409);
      let p = applyOv(normalize({ pid: it.pid }, detail), ovs[it.pid]);
      if (!p) return jsonResponse({ error: "unavailable", vid: it.vid }, 409);
      p.variants = p.variants.filter((v) => v.price != null && !isNaN(v.price));
      const d = live.find((x) => discCovers(x, it.pid, catPaths(it.pid, cats, pcs))) || null;
      prodCache[it.pid] = applyDiscServer(p, d);
    }
    const p = prodCache[it.pid];
    const v = p.variants.find((x) => String(x.vid) === it.vid);
    if (!v) return jsonResponse({ error: "unavailable", vid: it.vid }, 409);
    lines.push({
      pid: it.pid, vid: it.vid, qty: it.qty, sku: v.sku || null, name: p.nameEn, variant: v.key,
      unitUSD: v.price, wasUSD: p.disc && v.compareAt > v.price ? v.compareAt : null, onSale: !!p.disc,
    });
  }

  // كل منتج لازم يتشحن لدولة العنوان
  for (let i = 0; i < lines.length; i++) {
    if (i > 0) await sleep(CJ_GAP_MS);
    if (!(await availFor(env, country, lines[i].vid))) return jsonResponse({ error: "unavailable", vid: lines[i].vid }, 409);
  }

  // الكوبون
  let cpn = null;
  if (body.coupon) {
    cpn = await couponFor(env, body.coupon, user.id);
    if (cpn && cpn.bad) return jsonResponse({ error: "coupon", reason: cpn.bad }, 409);
  }
  const subUSD = linesSum(lines);
  const discUSD = cpnDiscountUSD(cpn, lines);
  const rate = STORE_RATE[cur];
  const subtotal = roundTo(subUSD * rate, dec);
  const discount = roundTo(discUSD * rate, dec);
  const free = (subUSD - discUSD) * rate >= FREE_SHIP_LOCAL[cur] || cpnFreeShip(cpn, lines);

  // الشحن: الطريقة اللي اختارها الزبون بسعرها من CJ
  let shipping = 0, method = null;
  if (!free) {
    const q = await freightQuote(env, country, lines.map((l) => ({ vid: l.vid, qty: l.qty })));
    if (q.error) return jsonResponse({ error: "shipping" }, 503);
    if (country === "SA" && q.body.taxInfo && q.body.taxInfo.status === "unavailable") return jsonResponse({ error: "shipping" }, 503);
    const m = q.body.methods.find((x) => x.carrier === String(body.carrier || ""));
    if (!m) return jsonResponse({ error: "shipping_method" }, 409);
    shipping = shipInCur(m.price, q.body.rate, country, cur, dec);
    method = { carrier: m.carrier, aging: m.aging, price: shipping, currency: COUNTRY_CURRENCY[cur] };
  }
  const total = roundTo(subtotal - discount + shipping, dec);

  // إذا السعر تغيّر عن اللي شافه الزبون (أكثر من نص بالمية)، ما نحفظ ونرجّع الأرقام الجديدة
  const seen = Number(body.expected_total);
  if (!(seen >= 0) || Math.abs(seen - total) > Math.max(10 ** -dec * 2, total * 0.005)) {
    return jsonResponse({ error: "price_changed", subtotal, discount, shipping, total }, 409);
  }

  const pay = String(body.payment || "");
  const sa = body.shipping_address && typeof body.shipping_address === "object" ? body.shipping_address : {};
  const clip = (x, n) => String(x == null ? "" : x).slice(0, n);
  const row = {
    // country = عملة الطلب (التفضيلات)، ودولة التوصيل في shipping_address.country
    customer_id: user.id, country: cur, status: "test-not-sent-to-cj",
    items: lines.map(({ onSale, ...l }) => l),
    shipping_address: {
      id: addr.id, label: addr.label || "", text: clip(sa.text, 600), fields: addr.fields || {},
      phone: addr.phone || null, recipient: addr.recipient || "", path: addr.path || [], country,
    },
    contact: {
      name: (String(prof.first_name).trim() + " " + String(prof.last_name).trim()).trim(),
      phone: prof.phone,
      payment: { method: PAY_METHODS.includes(pay) ? pay : clip(pay, 30) },
      note: clip(body.note, 500),
      shipping_method: method,
    },
    coupon: cpn && (discount > 0 || cpnFreeShip(cpn, lines)) ? cpn.code : null,
    subtotal, discount, shipping, total,
  };
  const r = await fetch(env.SUPABASE_URL + "/rest/v1/orders", {
    method: "POST",
    headers: sbHeaders(env, { "Content-Type": "application/json", Prefer: "return=representation" }),
    body: JSON.stringify(row),
  });
  if (!r.ok) {
    console.log("order insert failed " + r.status + " " + (await r.text()).slice(0, 300));
    return jsonResponse({ error: "save" }, 502);
  }
  // رقم الطلب لشاشة تم الطلب
  const saved = await r.json().catch(() => null);
  const id = Array.isArray(saved) && saved[0] ? saved[0].id : null;
  return jsonResponse({ ok: true, id, subtotal, discount, shipping, total });
}

export default {
  // Cron (كل دقيقة): يكمل فحص توفر الشحن لكل المتجر
  async scheduled(event, env, ctx) {
    // كل 10 دقايق: تحديث التفاصيل المشتركة، وبهالدقيقة فحص الشحن يرتاح عشان ما يتزاحمون على حد CJ
    if (event.cron === DS_TICK_CRON) {
      ctx.waitUntil(detailsTick(env).catch((e) => console.log("details tick " + String(e.message || e))));
      return;
    }
    if (new Date(event.scheduledTime || Date.now()).getUTCMinutes() % 10 === 0 && env.DETAILS_KV) return;
    ctx.waitUntil(shipAvailTick(env, SA_TICK_CALLS).catch((e) => console.log("ship avail " + String(e.message || e))));
  },
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    const url = new URL(request.url);

    try {
      // حد الطلبات لكل جهاز، والأدمن (توكن صالح) مستثنى
      if (rateLimited(request) && !(await adminFromRequest(request, env))) {
        return jsonResponse({ error: "too many requests" }, 429);
      }
      if (request.method === "POST") {
        if (url.searchParams.get("action") === "order") return await handleOrder(request, env);
        if (url.searchParams.get("action") === "freight") return await handleFreight(request, env);
        if (url.searchParams.get("action") === "avail") return await handleAvail(request, env);
        if (url.searchParams.get("action") === "unit") return await handleUnit(request, env);
        return jsonResponse({ error: "not found" }, 404);
      }

      if (request.method !== "GET") {
        return jsonResponse({ error: "method not allowed" }, 405);
      }

      const action = url.searchParams.get("action");
      if (action === "ids") return await handleIds(env, ctx);
      if (action === "availmap") return await handleAvailMap(env, url.searchParams.get("country"), ctx);
      if (action === "details") {
        // بيانات CJ الأصلية (ومعها المخفية) للأدمن بس
        const raw = url.searchParams.get("raw") === "1";
        if (raw && !(await adminFromRequest(request, env))) return jsonResponse({ error: "admin only" }, 403);
        return await handleDetails(env, url.searchParams.get("pids"), raw, ctx);
      }
      if (action === "list") {
        // قائمة المنتجات تنحفظ 5 دقايق في Cache API: التحميل الثاني يكون فوري بدل ما يعيد كل طلبات التفاصيل من CJ
        if (url.searchParams.get("stream") === "1") return await handleList(env, true);
        const listKey = new Request("https://list.internal/products");
        const cached = await caches.default.match(listKey);
        if (cached) return cached;
        const res = await handleList(env);
        const body = await res.clone().json().catch(() => null);
        if (body && Array.isArray(body.products) && body.products.length > 0) {
          const toStore = new Response(JSON.stringify(body), {
            headers: { ...corsHeaders(), "Cache-Control": "max-age=300" },
          });
          await caches.default.put(listKey, toStore);
        }
        return res;
      }

      const pid = url.searchParams.get("pid");
      if (!pid) return jsonResponse({ error: "missing pid or action" }, 400);
      return await handleProduct(env, pid);
    } catch (e) {
      console.log("worker error " + String(e.message || e));
      return jsonResponse({ error: String(e.message || e) }, 500);
    }
  },
};
