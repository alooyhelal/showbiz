/* كوبون الخصم: نفس الحساب في المتجر والسلة الجانبية وصفحة الدفع.
   الكود ينفحص في Supabase (check_coupon) وترجع بياناته. المبلغ الثابت والحد الأدنى بالدينار البحريني.
   الكوبون على فئات أو منتجات: الخصم على المنتجات المشمولة بس (pids من السيرفر). */
(function () {
  "use strict";
  function pids(c) { return (c && Array.isArray(c.pids) ? c.pids : []).map(String); }
  // المنتج عليه خصم من «خصم على المنتجات» (في الذاكرة p.disc، وفي لقطة السلة v.dname)
  function onSale(l) { return !!((l.p && l.p.disc) || (l.v && l.v.dname)); }
  // اسم الخصم، والسعر قبله بالدولار (0 إذا ما ينعرض)، وكم وفّر الزبون في الوحدة
  function saleInfo(l) {
    if (!onSale(l)) return { name: "", old: 0, saved: 0 };
    var name = (l.p && l.p.disc && l.p.disc.name) || l.v.dname || "";
    var before = l.p && l.p.disc ? Number(l.v.compareAt) || 0 : Number(l.v.dcmp) || 0;
    var show = l.p && l.p.disc ? l.p.disc.old : !!l.v.dold;
    var saved = Math.max(0, before - (Number(l.v.price) || 0));
    return { name: name, old: show && saved > 0 ? before : 0, saved: saved };
  }
  function savedUSD(lines) { return lines.reduce(function (s, l) { return s + saleInfo(l).saved * l.qty; }, 0); }
  // الكوبون ما يشمل المنتج المخفّض إلا إذا انفعّل «يشمل المنتجات المخفّضة»
  function lineOk(c, l) {
    if (!c) return true;
    if (!c.include_sale && onSale(l)) return false;
    return c.scope === "all" || pids(c).indexOf(String(l.p && l.p.pid)) >= 0;
  }
  function sum(lines) { return lines.reduce(function (s, l) { return s + l.v.price * l.qty; }, 0); }
  function minOk(c, lines, rate) { return !!c && sum(lines) * rate + 1e-9 >= (Number(c.min_order_bhd) || 0); }
  function hasItems(c, lines) { return lines.some(function (l) { return lineOk(c, l); }); }
  function discountUSD(c, lines, rate) {
    if (!c || c.kind === "ship" || !minOk(c, lines, rate)) return 0;
    var base = sum(lines.filter(function (l) { return lineOk(c, l); }));
    if (c.kind === "pct") return base * Math.min(100, Number(c.value) || 0) / 100;
    return Math.min(base, (Number(c.value) || 0) / rate);
  }
  function freeShip(c, lines, rate) { return !!c && c.kind === "ship" && minOk(c, lines, rate) && hasItems(c, lines); }
  // يرجع بيانات الكوبون، أو { ok:false, reason }، أو { failed:true } إذا الاتصال فشل
  function check(sb, code) {
    return Promise.resolve().then(function () { return sb.rpc("check_coupon", { p_code: code }); })
      .then(function (r) { return r.error ? { failed: true } : (r.data || { ok: false, reason: "bad" }); })
      .catch(function () { return { failed: true }; });
  }
  // رسالة الرفض (نص عادي) بعد ما ينكتب الكود، وفيها الكود نفسه
  function errText(r, code, t) {
    var k = r.failed ? "cpnErr" : r.reason === "expired" ? "cpnExpired" : (r.reason === "used" || r.reason === "used_up") ? "cpnUsed" : "cpnBad";
    return t(k).replace("{c}", code);
  }
  // الرسالة تحت الكود المطبّق (HTML): أحمر إذا ما انطبق، وأخضر للنسبة والشحن المجاني والمتبقي للحد الأدنى
  // o: { t, fmt, local (دولار ← عملة الزبون), esc }. المبالغ من fmt فيها رمز العملة (SVG)، فتنحط بعد التهريب
  function noteHTML(c, lines, rate, o) {
    if (!c) return "";
    var T = function (k) { return o.esc(o.t(k)).replace("{c}", function () { return o.esc(c.code); }); };
    var money = function (usd) { return o.fmt(o.local(usd)); };
    var p = function (cls, html) { return '<p class="cpn-msg ' + cls + '">' + html + "</p>"; };
    if (!minOk(c, lines, rate)) {
      var minUSD = (Number(c.min_order_bhd) || 0) / rate, leftUSD = Math.max(0, minUSD - sum(lines));
      return p("cpn-red", T("cpnMin").replace("{x}", function () { return money(minUSD); })) +
        p("cpn-green", T("cpnLeft").replace("{x}", function () { return money(leftUSD); }));
    }
    if (!hasItems(c, lines)) return p("cpn-red", T("cpnNoItems"));
    if (c.kind === "pct") return p("cpn-green", T("cpnPct").replace("{p}", String(Math.round((Number(c.value) || 0) * 100) / 100)));
    if (c.kind === "ship") return p("cpn-green", T("cpnShip"));
    return "";
  }
  window.ShowbizCoupon = { lineOk: lineOk, minOk: minOk, hasItems: hasItems, discountUSD: discountUSD, freeShip: freeShip, check: check, errText: errText, noteHTML: noteHTML, onSale: onSale, saleInfo: saleInfo, savedUSD: savedUSD };
})();
