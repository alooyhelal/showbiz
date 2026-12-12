// جلب منتجات CJ من الوسيط على دفعات صغيرة:
// الخطة المجانية في Cloudflare تسمح بـ 50 طلب داخلي لكل تشغيل، فما نطلب كل التفاصيل مرة وحدة.
// أول طلب يجيب أرقام المنتجات، وبعدها التفاصيل دفعة دفعة (6 منتجات)، وكل دفعة توصل تنعرض على طول.
window.ShowbizCJ = (function () {
  var BATCH = 6;
  var PARALLEL = 2;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  async function getJson(url, ms, token) {
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, ms);
    try {
      var init = { cache: "no-store", signal: ctl.signal };
      if (token) init.headers = { Authorization: "Bearer " + token };
      var r = await fetch(url, init);
      var d = null;
      try { d = await r.json(); } catch (e) { /* رد مو JSON */ }
      if (!r.ok || !d || d.error) throw new Error((d && d.error) || ("HTTP " + r.status));
      return d;
    } catch (e) {
      if (e && e.name === "AbortError") throw new Error("timeout");
      throw e;
    } finally { clearTimeout(timer); }
  }

  async function retry(fn, tries) {
    var last;
    for (var i = 0; i < tries; i++) {
      try { return await fn(); } catch (e) { last = e; }
      if (i < tries - 1) await wait(1500 * (i + 1));
    }
    throw last;
  }

  // onBatch(products) ينادى بعد كل دفعة بكل المنتجات اللي وصلت لين الحين، بنفس ترتيب CJ
  // يرجّع { products, error }: error فيه آخر خطأ إذا فيه دفعة ما وصلت
  // opts.raw: اللوحة تبي بيانات CJ الأصلية بدون تعديلاتها، ومعها المنتجات المخفية (يحتاج opts.token للأدمن)
  // opts.first: كم دفعة تنجلب على طول، والباقي ينتظر opts.ctl.more(n) (مع السكرول) أو opts.ctl.all() (البحث والترتيب والفئات)
  async function fetchAll(base, onBatch, opts) {
    var allowed = opts && opts.first ? opts.first : Infinity;
    var waiters = [];
    var wake = function () { waiters.splice(0).forEach(function (f) { f(); }); };
    if (opts && opts.ctl) {
      opts.ctl.more = function (n) { allowed = Math.max(allowed, next + (n || 2)); wake(); };
      opts.ctl.all = function () { allowed = Infinity; wake(); };
    }
    var raw = opts && opts.raw ? "&raw=1" : "";
    var ids = await retry(function () { return getJson(base + "?action=ids", 30000); }, 3);
    var pids = (ids.pids || []).map(String);
    var order = {};
    pids.forEach(function (p, i) { order[p] = i; });
    var chunks = [];
    for (var i = 0; i < pids.length; i += BATCH) chunks.push(pids.slice(i, i + BATCH));
    var got = [];
    var error = "";
    var next = 0;
    var sorted = function () {
      return got.slice().sort(function (a, b) { return (order[String(a.pid)] || 0) - (order[String(b.pid)] || 0); });
    };
    async function lane() {
      while (next < chunks.length) {
        if (next >= allowed && got.length) { await new Promise(function (r) { waiters.push(r); }); continue; }
        var c = chunks[next++];
        try {
          var d = await retry(function () {
            return getJson(base + "?action=details&pids=" + encodeURIComponent(c.join(",")) + raw, 60000, opts && opts.token);
          }, 3);
          got = got.concat(Array.isArray(d.products) ? d.products : []);
          if (onBatch) onBatch(sorted());
        } catch (e) {
          error = String((e && e.message) || e);
        }
      }
    }
    var lanes = [];
    for (var k = 0; k < PARALLEL; k++) lanes.push(lane());
    await Promise.all(lanes);
    if (!pids.length) error = error || "empty";
    return { products: sorted(), error: error };
  }

  return { fetchAll: fetchAll };
})();
