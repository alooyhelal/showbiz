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
  // opts.prio(pids): يرجّع (أو يوعد بـ) أرقام منتجات تنجلب قبل غيرها، مثل الخصومات وأول الأقسام. ما ننتظره أكثر من 4 ثواني
  // opts.ctl.want(pids): منتجات قسم وصله الزائر، تتقدّم في الطابور وتنجلب على طول
  async function fetchAll(base, onBatch, opts) {
    opts = opts || {};
    var allowed = opts.first ? opts.first * BATCH : Infinity; // كم منتج مسموح نطلبه لين الحين
    var waiters = [];
    var wake = function () { waiters.splice(0).forEach(function (f) { f(); }); };
    var queue = [], inQ = {}, sent = 0, ready = false, pending = [];
    // المنتجات اللي انطلبت ورجع ردها (حتى لو ما رجع المنتج نفسه لأنه مخفي أو بدون خيارات)
    var done = {};
    // يقدّم المنتجات المطلوبة (بنفس ترتيبها) قبل باقي الطابور، ويرجّع كم واحد تقدّم
    var front = function (list) {
      var pick = {}, a = [];
      (list || []).forEach(function (p) { p = String(p); if (inQ[p] && !pick[p]) { pick[p] = 1; a.push(p); } });
      if (!a.length) return 0;
      queue = a.concat(queue.filter(function (p) { return !pick[p]; }));
      return a.length;
    };
    if (opts.ctl) {
      opts.ctl.more = function (n) { allowed = Math.max(allowed, sent + (n || 2) * BATCH); wake(); };
      opts.ctl.all = function () { allowed = Infinity; wake(); };
      opts.ctl.isDone = function (p) { return !!done[String(p)]; };
      opts.ctl.want = function (list) {
        if (!ready) { pending = pending.concat(list || []); return; }
        var n = front(list);
        if (n) { allowed = Math.max(allowed, sent + n); wake(); }
      };
    }
    var raw = opts.raw ? "&raw=1" : "";
    var ids = await retry(function () { return getJson(base + "?action=ids", 30000); }, 3);
    var pids = (ids.pids || []).map(String);
    var order = {};
    pids.forEach(function (p, i) { order[p] = i; inQ[p] = 1; });
    queue = pids.slice();
    if (opts.prio) {
      var pr = [];
      try { pr = await Promise.race([Promise.resolve(opts.prio(pids)), wait(4000).then(function () { return []; })]); } catch (e) { /* بالترتيب العادي */ }
      var n0 = front(pr);
      if (n0) allowed = Math.max(allowed, n0);
    }
    ready = true;
    if (pending.length) { var n1 = front(pending); allowed = Math.max(allowed, n1); pending = []; }
    var got = [];
    var error = "";
    var sorted = function () {
      return got.slice().sort(function (a, b) { return (order[String(a.pid)] || 0) - (order[String(b.pid)] || 0); });
    };
    async function lane() {
      while (queue.length) {
        if (sent >= allowed && got.length) { await new Promise(function (r) { waiters.push(r); }); continue; }
        var c = queue.splice(0, BATCH);
        c.forEach(function (p) { delete inQ[p]; });
        sent += c.length;
        try {
          var d = await retry(function () {
            return getJson(base + "?action=details&pids=" + encodeURIComponent(c.join(",")) + raw, 60000, opts.token);
          }, 3);
          got = got.concat(Array.isArray(d.products) ? d.products : []);
        } catch (e) {
          error = String((e && e.message) || e);
        }
        c.forEach(function (p) { done[p] = 1; });
        if (onBatch) onBatch(sorted());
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
