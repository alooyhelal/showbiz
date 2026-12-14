/* حساب الشحن من CJ (عبر الوسيط على Cloudflare).
   - ShowbizShip.status(country, lines)  -> { state: "none" | "loading" | "err" | "ok", methods, pick }
   - ShowbizShip.amount(country, lines)  -> السعر المختار بعملة الدولة، أو null إذا ما اختير شي
   - ShowbizShip.html(country, lines)    -> قائمة طرق الشحن للعرض
   - ShowbizShip.listen(fn)              -> ينادي fn لما تتغير النتائج أو الاختيار
   - ShowbizShip.available(country, vids) -> Promise بخريطة { vid: true|false } أو null
   lines: [{ vid, qty }] (المنتجات المحددة فقط)
   الاختيار يتحفظ في localStorage، ويصير غير صالح إذا تغيرت السلة أو الدولة. */
(function () {
  var WORKER = "https://shrill-math-8abeshowbiz-api.alooyhelal.workers.dev/";
  var PICK_KEY = "showbiz_ship";
  var ERR_TTL = 60 * 1000;
  var cache = {};
  var listeners = [];

  var T = {
    ar: { title: "طرق الشحن", loading: "جاري حساب الشحن...", err: "تعذر حساب الشحن الآن، حاول مرة ثانية", retry: "إعادة المحاولة",
          none: "أضف منتجات لحساب الشحن", pickHint: "اختر طريقة الشحن", aging: "المدة", days: "", fast: "الأسرع", cheap: "الأرخص",
          rates: "أسعار الصرف من Exchange Rate API",
          taxUnknown: "ما قدرنا نتحقق من شمول الضريبة لطرق الشحن لهذه الدولة الحين، حاول لاحقاً أو تواصل معنا" },
    en: { title: "Shipping methods", loading: "Calculating shipping...", err: "Could not calculate shipping, try again", retry: "Retry",
          none: "Add products to calculate shipping", pickHint: "Choose a shipping method", aging: "Delivery", days: "", fast: "Fastest", cheap: "Cheapest",
          rates: "Exchange rates by Exchange Rate API",
          taxUnknown: "We could not verify VAT inclusion for shipping methods to this country right now. Please try later or contact us" }
  };

  function lang() {
    try { return JSON.parse(localStorage.getItem("showbiz_state") || "{}").lang === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function tr(k) { return T[lang()][k]; }

  // إذا المستخدم اختار الدولار، الشحن يظهر بالدولار (CJ يعطي الشحن بالدولار، والتحويل يصير لعملة الدولة فقط)
  function usdMode() {
    try { return JSON.parse(localStorage.getItem("showbiz_state") || "{}").cur === "USD"; } catch (e) { return false; }
  }
  // سعر المتجر لكل دولة (نفس STORE_RATE بالوسيط): [السعر، الكسور، العملة]
  var STORE = { BH: [0.377, 3, "BHD"], SA: [3.75, 2, "SAR"], AE: [3.6725, 2, "AED"], KW: [0.307, 3, "KWD"], QA: [3.64, 2, "QAR"], OM: [0.385, 3, "OMR"] };
  function prefCountry() {
    try { return JSON.parse(localStorage.getItem("showbiz_state") || "{}").country || null; } catch (e) { return null; }
  }
  function ceilTo(n, dec) { var f = Math.pow(10, dec); return Math.ceil(n * f - 1e-9) / f; }
  // سعر الشحن بعملة دولة العنوان → بعملة التفضيلات (نفس حساب الوسيط بالطلب)
  function inPref(price, rate, country) {
    var p = prefCountry(), t = STORE[p];
    if (!t || !country || p === country || !rate) return price;
    return ceilTo(price / rate * t[0], t[1]);
  }
  // السعر المعروض: بالدولار إذا اختاره المستخدم، وإلا بعملة التفضيلات (rate = وحدات عملة دولة العنوان لكل دولار)
  function shown(price, rate, country) {
    return usdMode() && rate ? price / rate : inPref(price, rate, country);
  }
  var pickCountry = function (p) { return p.country || String(p.k || "").split("|")[0]; };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function keyOf(country, lines) {
    return country + "|" + lines.map(function (l) { return l.vid + "x" + l.qty; }).sort().join(",");
  }

  function notify() { listeners.forEach(function (fn) { try { fn(); } catch (e) {} }); }

  function readPick() {
    try { return JSON.parse(localStorage.getItem(PICK_KEY) || "null"); } catch (e) { return null; }
  }
  function writePick(p) {
    try {
      if (p) localStorage.setItem(PICK_KEY, JSON.stringify(p));
      else localStorage.removeItem(PICK_KEY);
    } catch (e) {}
  }

  function fetchQuote(country, lines, k) {
    cache[k] = { state: "loading" };
    fetch(WORKER + "?action=freight", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country: country, items: lines.map(function (l) { return { vid: l.vid, qty: l.qty }; }) })
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (res.ok && res.d && Array.isArray(res.d.methods)) {
          // السعودية: إذا CJ ما رجّع معلومة الضريبة، ما نعرض أي طريقة (ولا نخمّن)
          var tax = res.d.taxInfo;
          if (res.d.country === "SA" && tax && tax.status === "unavailable") {
            cache[k] = { state: "tax", at: Date.now() };
          } else {
            cache[k] = { state: "ok", data: res.d, at: Date.now() };
          }
        } else {
          cache[k] = { state: "err", at: Date.now() };
        }
        notify();
      })
      .catch(function () {
        cache[k] = { state: "err", at: Date.now() };
        notify();
      });
  }

  function status(country, lines) {
    if (!country || !lines || !lines.length) return { state: "none", methods: [], pick: null };
    var k = keyOf(country, lines);
    var e = cache[k];
    if (!e || ((e.state === "err" || e.state === "tax") && Date.now() - e.at > ERR_TTL)) {
      fetchQuote(country, lines, k);
      e = cache[k];
    }
    var pick = readPick();
    if (pick && pick.k !== k) pick = null;
    return {
      state: e.state,
      methods: e.state === "ok" ? e.data.methods : [],
      rateDate: e.state === "ok" ? e.data.rateDate : null,
      decimals: e.state === "ok" ? e.data.decimals : 2,
      currency: e.state === "ok" ? e.data.currency : null,
      rate: e.state === "ok" ? e.data.rate : null,
      pick: pick
    };
  }

  function amount(country, lines) {
    var s = status(country, lines);
    return s.pick ? shown(s.pick.price, s.pick.rate, pickCountry(s.pick)) : null;
  }

  function choose(country, lines, index) {
    var s = status(country, lines);
    var m = s.methods[index];
    if (!m) return;
    writePick({
      k: keyOf(country, lines), country: country,
      carrier: m.carrier, aging: m.aging, price: m.price,
      currency: s.currency, decimals: s.decimals, rate: s.rate
    });
    notify();
  }

  function html(country, lines) {
    var s = status(country, lines);
    if (s.state === "none") return '<p class="shipnote">' + esc(tr("none")) + "</p>";
    if (s.state === "loading") return '<p class="shipnote">' + esc(tr("loading")) + "</p>";
    if (s.state === "err") return '<div class="shipbox"><p class="shipnote">' + esc(tr("err")) + '</p><button type="button" class="shipopt" data-ship-retry="1">' + esc(tr("retry")) + "</button></div>";
    if (s.state === "tax") return '<div class="shipbox"><p class="shipnote">' + esc(tr("taxUnknown")) + "</p></div>";
    var pc = prefCountry(), other = !usdMode() && STORE[pc] && pc !== country;
    var dec = usdMode() ? 2 : other ? STORE[pc][1] : s.decimals;
    var label = usdMode() ? "$" : other ? STORE[pc][2] : s.currency;
    // الأسرع (أقل مدة) والأرخص (أقل سعر)، لما يكون فيه أكثر من طريقة
    var days = function (m) { var d = String(m.aging || "").match(/\d+/g); return d ? [Number(d[0]), Number(d[d.length - 1])] : null; };
    var many = s.methods.length > 1, minP = Infinity, fastI = -1, fastD = null;
    s.methods.forEach(function (m, i) {
      if (m.price < minP) minP = m.price;
      var d = days(m);
      if (d && (!fastD || d[0] < fastD[0] || (d[0] === fastD[0] && d[1] < fastD[1]))) { fastD = d; fastI = i; }
    });
    var list = s.methods.map(function (m, i) {
      var on = s.pick && s.pick.carrier === m.carrier && s.pick.price === m.price;
      var tags = many ? (i === fastI ? '<span class="shiptag fast">' + esc(tr("fast")) + "</span>" : "") +
        (m.price === minP ? '<span class="shiptag cheap">' + esc(tr("cheap")) + "</span>" : "") : "";
      return '<button type="button" class="shipopt' + (on ? " on" : "") + '" data-ship="' + i + '">' +
        '<span class="shipname">' + esc(m.carrier) + '</span>' + tags +
        (m.aging ? '<span class="shipaging">' + esc(tr("aging")) + ": " + esc(m.aging) + "</span>" : "") +
        '<strong class="shipprice">' + Number(shown(m.price, s.rate, country)).toFixed(dec) + " " + esc(label) + "</strong>" +
        "</button>";
    }).join("");
    if (!s.methods.length) return '<div class="shipbox"><p class="shipnote">' + esc(tr("err")) + '</p><button type="button" class="shipopt" data-ship-retry="1">' + esc(tr("retry")) + "</button></div>";
    return '<div class="shipbox"><p class="shipnote">' + esc(tr("pickHint")) + "</p>" + list +
      '<p class="shipnote shiprate">' + esc(tr("rates")) + "</p></div>";
  }

  // اختيار طريقة الشحن من الصفحة (الزر فيه data-ship = رقم الطريقة)
  // إعادة حساب الشحن بعد الخطأ: نمسح النتيجة الفاشلة ونطلب من جديد
  document.addEventListener("click", function (e) {
    var r = e.target.closest && e.target.closest("[data-ship-retry]");
    if (!r || !window.ShowbizShip || !window.ShowbizShip._countryFn) return;
    var c = window.ShowbizShip._countryFn(), l = window.ShowbizShip._linesFn ? window.ShowbizShip._linesFn() : null;
    if (!c || !l || !l.length) return;
    delete cache[keyOf(c, l)];
    status(c, l);
    notify();
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ship]");
    if (!b) return;
    var lines = window.ShowbizShip && window.ShowbizShip._linesFn ? window.ShowbizShip._linesFn() : null;
    var country = window.ShowbizShip && window.ShowbizShip._countryFn ? window.ShowbizShip._countryFn() : null;
    if (!lines || !country) return;
    choose(country, lines, Number(b.getAttribute("data-ship")));
  });

  // أنماط قائمة الشحن (تنحقن تلقائياً، عشان ما نعدل CSS كل صفحة)
  (function injectCss() {
    if (document.getElementById("shipCss")) return;
    var s = document.createElement("style");
    s.id = "shipCss";
    s.textContent =
      ".shipbox{margin-top:10px}" +
      ".shipnote{color:var(--sb-muted);font-size:12px;line-height:1.7;margin:6px 0}" +
      ".shiprate{font-size:11px;opacity:.8}" +
      ".shipopt{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;width:100%;text-align:start;" +
        "background:transparent;color:inherit;border:1px solid var(--sb-line-2);border-radius:12px;padding:10px 12px;margin:6px 0;font:inherit;cursor:pointer}" +
      ".shipopt.on{border-color:var(--sb-acc);box-shadow:0 0 0 1px var(--sb-acc) inset}" +
      ".shipname{font-weight:700}" +
      ".shipaging{color:var(--sb-muted);font-size:12px}" +
      ".shipprice{margin-inline-start:auto;white-space:nowrap}" +
      ".shiptag{font-size:11px;font-weight:700;border-radius:999px;padding:1px 8px;white-space:nowrap}" +
      ".shiptag.fast{color:var(--sb-acc-soft);background:color-mix(in srgb,var(--sb-acc) 16%,transparent)}" +
      ".shiptag.cheap{color:#7ee2a8;background:rgba(126,226,168,.12)}";
    document.head.appendChild(s);
  })();

  // توفر الشحن لقائمة منتجات (vid) لدولة معينة. يرجع Promise بخريطة { vid: true|false }، أو null عند الخطأ.
  function available(country, vids) {
    var out = {};
    var list = (vids || []).filter(Boolean);
    var batches = [];
    for (var i = 0; i < list.length; i += 10) batches.push(list.slice(i, i + 10));
    // كل الدفعات بالتوازي (بدل واحدة ورا الثانية) عشان التحميل يكون أسرع
    return Promise.all(batches.map(function (batch) {
      return fetch(WORKER + "?action=avail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ country: country, vids: batch })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok || !res.d || !res.d.available) return null;
          return res.d.available;
        })
        .catch(function () { return null; });
    })).then(function (results) {
      if (results.some(function (r) { return !r; })) return null;
      results.forEach(function (r) {
        Object.keys(r).forEach(function (k) { out[k] = !!r[k]; });
      });
      return out;
    });
  }

  window.ShowbizShip = {
    available: available,
    // السعر المختار بعملة التفضيلات (بدون الدولار): هذا اللي يقارنه الوسيط بالطلب
    inPref: function (pick) { return pick ? inPref(pick.price, pick.rate, pickCountry(pick)) : null; },
    status: status,
    amount: amount,
    html: html,
    choose: choose,
    listen: function (fn) { listeners.push(fn); },
    // كل صفحة تعطي الدولة والسلة المحددة (للنقر على طريقة الشحن)
    setSource: function (countryFn, linesFn) { this._countryFn = countryFn; this._linesFn = linesFn; },
    _countryFn: null,
    _linesFn: null
  };
})();
