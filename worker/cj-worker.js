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
    "Access-Control-Allow-Headers": "Content-Type",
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

// تفاصيل المنتج: من Cache API إذا موجودة (ساعة)، وإلا من CJ
// CJ يحدد عدد الطلبات بالثانية، فنستنى بين الطلبات، ونعيد المحاولة بوقت أطول
async function getDetail(env, pid) {
  const key = new Request("https://detail.internal/" + encodeURIComponent(pid));
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return hit.json();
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
  if (detail) {
    await cache.put(key, new Response(JSON.stringify(detail), {
      headers: { "Content-Type": "application/json", "Cache-Control": "max-age=" + DETAIL_CACHE_S },
    }));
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
// التكلفة الأصلية تنحفظ في cost، والمبلغ ونسبة الربح ما يرجعون للمتجر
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
      cost: v.price,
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
async function getMyList(env) {
  const key = new Request("https://list.internal/raw");
  const hit = await caches.default.match(key);
  if (hit) return hit.json();
  const d = await cjGet(env, "/product/myProduct/query?pageNum=1&pageSize=50");
  const list = Array.isArray(d.data?.content) ? d.data.content : Array.isArray(d.data?.list) ? d.data.list : null;
  if (d.result === false || !list) {
    console.log("CJ myProduct fail " + JSON.stringify({ result: d.result, code: d.code, message: d.message }));
    throw new Error("CJ: " + (d.message || d.code || "no data"));
  }
  await caches.default.put(key, new Response(JSON.stringify(list), {
    headers: { "Content-Type": "application/json", "Cache-Control": "max-age=60" },
  }));
  return list;
}

async function handleIds(env) {
  const list = await getMyList(env);
  const pids = list.map((it) => it.productId || it.pid).filter(Boolean).map(String);
  return jsonResponse({ pids, count: pids.length });
}

async function handleDetails(env, pidsParam, raw = false) {
  const want = String(pidsParam || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, DETAILS_MAX);
  if (!want.length) return jsonResponse({ error: "missing pids" }, 400);
  const list = await getMyList(env);
  const byPid = Object.fromEntries(list.map((it) => [String(it.productId || it.pid), it]));
  const ovs = raw ? {} : await loadOvMap(env);
  const products = [];
  for (const pid of want) {
    const item = byPid[pid] || { pid };
    const detail = await getDetail(env, pid);
    const base = normalize(item, detail);
    const p = raw ? base : applyOv(base, ovs[pid]);
    if (p && p.variants.length > 0) products.push(p);
  }
  return jsonResponse({ products, count: products.length });
}

async function handleList(env, stream = false) {
  // القائمة تنجلب من CJ كل مرة (أي منتج جديد يطلع مباشرة بعد الريفرش)
  const maps = await loadAdminMaps(env);
  const d = await cjGet(env, "/product/myProduct/query?pageNum=1&pageSize=50");
  const list = Array.isArray(d.data?.content)
    ? d.data.content
    : Array.isArray(d.data?.list)
    ? d.data.list
    : [];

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

  const country = String(body.country || "").toUpperCase();
  const currency = COUNTRY_CURRENCY[country];
  if (!currency) return jsonResponse({ error: "unsupported country" }, 400);

  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length || items.length > 50) return jsonResponse({ error: "bad items" }, 400);

  const lines = items.map((i) => ({
    vid: String(i.vid || ""),
    quantity: Math.floor(Number(i.qty)),
  }));
  if (lines.some((l) => !l.vid || !(l.quantity >= 1 && l.quantity <= 99))) {
    return jsonResponse({ error: "bad item" }, 400);
  }

  // نفس السلة والوجهة ترجع من الذاكرة المؤقتة (تقلل الطلبات لـ CJ)
  const key = country + "|" + lines.map((l) => l.vid + "x" + l.quantity).sort().join(",");
  const hit = freightCache.get(key);
  if (hit && Date.now() - hit.at < FREIGHT_TTL) return jsonResponse(hit.body);

  let fx;
  try {
    fx = await getRates();
  } catch (e) {
    return jsonResponse({ error: "rates unavailable" }, 503);
  }
  const rate = fx.rates[currency];
  const rateBHD = fx.rates.BHD;
  if (!rate || !rateBHD) return jsonResponse({ error: "rate missing" }, 503);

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
    return jsonResponse({ error: "cj: " + (d.message || "no freight data") }, 502);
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
  return jsonResponse(result);
}

// توفر الشحن لكل منتج ولكل دولة: نداء واحد لـ CJ لكل منتج، ونتيجته تنحفظ 6 ساعات
// في ذاكرة Cloudflare (Cache API) فكل الزوار يستخدمون نفس النتيجة ما يستهلكون الرصيد.
const AVAIL_TTL_S = 6 * 60 * 60;
const AVAIL_MAX_VIDS = 10;
const CJ_GAP_MS = 1100; // فاصل بين نداءات CJ (حد الطلبات بالثانية)

async function availFor(env, country, vid) {
  const cacheKey = new Request("https://avail.internal/" + country + "/" + encodeURIComponent(vid));
  const cache = caches.default;
  const hit = await cache.match(cacheKey);
  if (hit) return (await hit.json()).ok;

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

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    const url = new URL(request.url);

    try {
      if (request.method === "POST") {
        if (url.searchParams.get("action") === "freight") return await handleFreight(request, env);
        if (url.searchParams.get("action") === "avail") return await handleAvail(request, env);
        if (url.searchParams.get("action") === "unit") return await handleUnit(request, env);
        return jsonResponse({ error: "not found" }, 404);
      }

      if (request.method !== "GET") {
        return jsonResponse({ error: "method not allowed" }, 405);
      }

      const action = url.searchParams.get("action");
      if (action === "ids") return await handleIds(env);
      if (action === "details") return await handleDetails(env, url.searchParams.get("pids"), url.searchParams.get("raw") === "1");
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
