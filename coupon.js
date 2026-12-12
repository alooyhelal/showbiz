/* كوبون الخصم: نفس الحساب في المتجر والسلة الجانبية وصفحة الدفع.
   الكود ينفحص في Supabase (check_coupon) وترجع بياناته. المبلغ الثابت والحد الأدنى بالدينار البحريني.
   الكوبون على فئات أو منتجات: الخصم على المنتجات المشمولة بس (pids من السيرفر). */
(function () {
  "use strict";
  function pids(c) { return (c && Array.isArray(c.pids) ? c.pids : []).map(String); }
  function lineOk(c, l) { return !c || c.scope === "all" || pids(c).indexOf(String(l.p && l.p.pid)) >= 0; }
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
  function msgKey(r) {
    if (r.failed) return "couponErr";
    if (r.reason === "expired") return "couponExpired";
    if (r.reason === "used" || r.reason === "used_up") return "couponUsed";
    return "couponBad";
  }
  window.ShowbizCoupon = { lineOk: lineOk, minOk: minOk, hasItems: hasItems, discountUSD: discountUSD, freeShip: freeShip, check: check, msgKey: msgKey };
})();
