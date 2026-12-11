/* الشرائط المتحركة (إعلانات نصية): نفس الرسم في المتجر ولوحة التحكم.
   الإعدادات محفوظة في settings.home_strips = { groups: [ { id, slot, items: [ item ] } ] }
   item = { id, mode: "same" | "country", text: {ar,en}, per: { BH: {ar,en,style?} }, style, timerEnd, hideAt } */
(function () {
  "use strict";
  var COUNTRIES = [
    ["BH", "البحرين", "Bahrain", 20, "د.ب", "BHD"], ["SA", "السعودية", "Saudi Arabia", 300, "ر.س", "SAR"],
    ["AE", "الإمارات", "UAE", 300, "د.إ", "AED"], ["KW", "الكويت", "Kuwait", 30, "د.ك", "KD"],
    ["QA", "قطر", "Qatar", 300, "ر.ق", "QR"], ["OM", "عُمان", "Oman", 30, "ر.ع", "OMR"]
  ];
  var CODES = COUNTRIES.map(function (c) { return c[0]; });
  // الخلفية من ألوان الموقع بس
  var BGS = [["#D9734E", "خوخي"], ["#C2603C", "خوخي غامق"], ["#F0B49B", "خوخي فاتح"], ["#2B2B2B", "فحمي"], ["#FBF6F2", "كريمي"], ["#FFFFFF", "أبيض"]];
  var FONTS_AR = ["IBM Plex Sans Arabic", "Tajawal", "Cairo", "Almarai", "Noto Kufi Arabic", "Noto Naskh Arabic", "Noto Sans Arabic", "Amiri", "Changa", "El Messiri", "Harmattan", "Lalezar", "Lateef", "Markazi Text", "Mada", "Readex Pro", "Reem Kufi", "Rubik", "Scheherazade New", "Baloo Bhaijaan 2", "Alexandria", "Marhey", "Vibes", "Aref Ruqaa", "Kufam", "Lemonada", "Zain", "Blaka", "Gulzar", "Jomhuria", "Rakkas", "Mirza", "Katibeh", "Qahiri", "Reem Kufi Fun", "IBM Plex Sans"];
  var FONTS_EN = ["Inter", "Poppins", "Montserrat", "Roboto", "Lato", "Open Sans", "Nunito", "Raleway", "DM Sans", "Outfit", "Manrope", "Space Grotesk", "Work Sans", "Urbanist", "Sora", "Playfair Display", "Merriweather", "Lora", "Libre Baskerville", "Oswald", "Bebas Neue", "Anton", "Archivo Black", "Righteous", "Pacifico", "Lobster", "Dancing Script", "Caveat", "Great Vibes", "Satisfy", "Permanent Marker", "Fredoka", "Comfortaa", "Quicksand", "Josefin Sans", "Abril Fatface", "Bungee", "Press Start 2P"];
  var KINDS = [["strip", "شريط كامل"], ["pill", "كبسولة"], ["icon", "شريط مع أيقونة"], ["card", "بطاقة"], ["timer", "شريط مع عدّاد"]];
  var ANIMS = [["static", "ثابت"], ["scroll", "متحرك"], ["fade", "نبض"]];
  var SPEEDS = [[3, "بطيء"], [5, "طبيعي"], [8, "سريع"], [10, "سريع جداً"]];
  var SIZES = [[12, "صغير"], [14, "طبيعي"], [16, "كبير"], [19, "كبير جداً"]];
  var WEIGHTS = [[400, "عادي"], [700, "عريض"]];
  // الإعدادات الطبيعية: نفس شكل شريط التوصيل المجاني القديم
  var DEF = { kind: "strip", anim: "scroll", spd: 5, sz: 14, wt: 700, font: "IBM Plex Sans Arabic", bg: "#D9734E", fg: "#FFFFFF" };
  var ROTATE_MS = 6000, PULSE_MS = 3600 * 1000;

  var pick = function (v, list, d) { for (var i = 0; i < list.length; i++) if (String(list[i][0] !== undefined ? list[i][0] : list[i]) === String(v)) return list[i][0] !== undefined ? list[i][0] : list[i]; return d; };
  var str = function (v, n) { return String(v == null ? "" : v).slice(0, n || 300); };
  function cleanStyle(s) {
    s = s && typeof s === "object" ? s : {};
    var fonts = FONTS_AR.concat(FONTS_EN);
    return {
      kind: pick(s.kind, KINDS, DEF.kind), anim: pick(s.anim, ANIMS, DEF.anim),
      spd: Number(pick(s.spd, SPEEDS, DEF.spd)), sz: Number(pick(s.sz, SIZES, DEF.sz)), wt: Number(pick(s.wt, WEIGHTS, DEF.wt)),
      font: fonts.indexOf(s.font) >= 0 ? s.font : DEF.font,
      bg: pick(String(s.bg || "").toUpperCase(), BGS, DEF.bg),
      fg: /^#[0-9A-F]{6}$/i.test(s.fg || "") ? String(s.fg).toUpperCase() : DEF.fg
    };
  }
  var cleanText = function (t) { t = t || {}; return { ar: str(t.ar).trim(), en: str(t.en).trim() }; };
  var cleanDate = function (v) { var d = v ? new Date(v) : null; return d && !isNaN(d) ? d.toISOString() : ""; };
  var uid = function () { return Math.random().toString(36).slice(2, 10); };
  function cleanItem(it) {
    it = it && typeof it === "object" ? it : {};
    var out = { id: str(it.id, 20) || uid(), mode: it.mode === "country" ? "country" : "same", text: cleanText(it.text), per: {}, style: cleanStyle(it.style), timerEnd: cleanDate(it.timerEnd), hideAt: cleanDate(it.hideAt) };
    var per = it.per && typeof it.per === "object" ? it.per : {};
    CODES.forEach(function (c) {
      if (!per[c]) return;
      var t = cleanText(per[c]);
      out.per[c] = { ar: t.ar, en: t.en };
      if (per[c].style) out.per[c].style = cleanStyle(per[c].style);
    });
    return out;
  }
  function cleanConfig(v) {
    if (!v || !Array.isArray(v.groups)) return null;
    return {
      groups: v.groups.slice(0, 60).map(function (g) {
        return { id: str(g && g.id, 20) || uid(), slot: /^(top|hero|cats|sec-\d{1,2})$/.test(g && g.slot) ? g.slot : "top", items: (Array.isArray(g && g.items) ? g.items : []).slice(0, 20).map(cleanItem) };
      }).filter(function (g) { return g.items.length; })
    };
  }
  // الإعداد الافتراضي: شريط التوصيل المجاني بنص لكل دولة وبنفس المبالغ
  function defaultConfig() {
    var per = {};
    COUNTRIES.forEach(function (c) { per[c[0]] = { ar: "توصيل مجاني فوق " + c[3] + " " + c[4], en: "Free delivery over " + c[5] + " " + c[3] }; });
    return { groups: [{ id: "free", slot: "top", items: [{ id: "free1", mode: "country", text: { ar: "", en: "" }, per: per, style: cleanStyle(DEF), timerEnd: "", hideAt: "" }] }] };
  }
  // اللي يشوفه زائر من دولة معينة في مجموعة: كل الإعلانات المناسبة له (تتبدّل إذا أكثر من واحد)
  function variantsFor(group, cc, now) {
    var out = [];
    (group.items || []).forEach(function (it) {
      if (it.hideAt && now >= Date.parse(it.hideAt)) return;
      if (it.mode === "same") { if (it.text.ar || it.text.en) out.push({ item: it, text: it.text, style: it.style }); }
      else if (it.per[cc] && (it.per[cc].ar || it.per[cc].en)) out.push({ item: it, text: it.per[cc], style: it.per[cc].style || it.style, cc: cc });
    });
    return out;
  }

  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var loaded = {};
  function loadFont(name) {
    if (!name || name === DEF.font || loaded[name]) return;
    loaded[name] = 1;
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(name).replace(/%20/g, "+") + ":wght@400;700&display=swap";
    document.head.appendChild(l);
  }
  function fmtLeft(ms, lang) {
    var s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return (d ? d + (lang === "en" ? "d " : "ي ") : "") + p(h) + ":" + p(m) + ":" + p(x);
  }
  var TRUCK = '<svg class="sbs-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>';
  var MEGA = '<svg class="sbs-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
  // رسم إعلان واحد. opts: { lang, timerEnd, hideAt, now }
  function render(style, text, opts) {
    opts = opts || {};
    var st = cleanStyle(style), lang = opts.lang === "en" ? "en" : "ar";
    if (opts.still) st.anim = "static"; // معاينة ثابتة في قوائم لوحة التحكم عشان يبان النص كامل
    var t = (lang === "en" && text.en) || text.ar || text.en || "";
    loadFont(st.font);
    var dur = st.anim === "scroll" ? (22 - st.spd * 2) : (4.4 - st.spd * 0.35);
    var vars = "--sbs-bg:" + st.bg + ";--sbs-fg:" + st.fg + ";--sbs-fs:" + st.sz + "px;--sbs-fw:" + st.wt + ";--sbs-ff:'" + st.font + "';--sbs-dur:" + dur.toFixed(2) + "s";
    var body = '<span class="sbs-clip"><span class="sbs-x" dir="' + (lang === "en" ? "ltr" : "rtl") + '">' + esc(t) + "</span></span>";
    if (st.kind === "icon") body = TRUCK + body;
    if (st.kind === "card") body = '<span class="sbs-cic">' + MEGA + "</span>" + body;
    if (st.kind === "timer") {
      var end = opts.timerEnd ? Date.parse(opts.timerEnd) : 0, left = end ? end - (opts.now || Date.now()) : 0;
      body += '<span class="sbs-t' + (end && left <= PULSE_MS ? " sbs-pulse" : "") + '" dir="ltr" data-end="' + (end || "") + '" data-lang="' + lang + '">' + fmtLeft(left, lang) + "</span>";
    }
    return '<div class="sbs sbs-k-' + st.kind + " sbs-a-" + st.anim + '" dir="' + (lang === "en" ? "ltr" : "rtl") + '" style="' + vars + '"' + (opts.hideAt ? ' data-hide="' + Date.parse(opts.hideAt) + '"' : "") + ">" + body + "</div>";
  }
  // مجموعة كاملة للزائر: إعلان واحد ظاهر، والباقي يتبدّل
  function renderGroup(group, cc, lang) {
    var now = Date.now(), vs = variantsFor(group, cc, now);
    if (!vs.length) return "";
    return '<div class="sbs-g" data-g="' + esc(group.id) + '">' + vs.map(function (v, i) {
      return '<div class="sbs-v"' + (i ? " hidden" : "") + ">" + render(v.style, v.text, { lang: lang, timerEnd: v.item.timerEnd, hideAt: v.item.hideAt, now: now }) + "</div>";
    }).join("") + "</div>";
  }
  function slotHTML(cfg, slot, cc, lang) {
    return (cfg.groups || []).filter(function (g) { return g.slot === slot; }).map(function (g) { return renderGroup(g, cc, lang); }).join("");
  }
  // كل ثانية: العدّاد، والنبض آخر ساعة، والإخفاء التلقائي، والتبديل كل 6 ثواني
  var tick = 0;
  function onTick() {
    var now = Date.now();
    tick++;
    document.querySelectorAll(".sbs-t[data-end]").forEach(function (el) {
      var end = Number(el.dataset.end);
      if (!end) return;
      var left = end - now;
      el.textContent = fmtLeft(left, el.dataset.lang);
      el.classList.toggle("sbs-pulse", left > 0 && left <= PULSE_MS);
    });
    document.querySelectorAll(".sbs-g").forEach(function (g) {
      g.querySelectorAll(".sbs-v").forEach(function (v) {
        var h = v.querySelector("[data-hide]");
        if (h && now >= Number(h.dataset.hide)) v.remove();
      });
      var vs = g.querySelectorAll(".sbs-v");
      if (!vs.length) { g.remove(); return; }
      if (vs.length > 1 && tick % (ROTATE_MS / 1000) === 0) {
        var cur = 0;
        vs.forEach(function (v, i) { if (!v.hidden) cur = i; });
        vs.forEach(function (v, i) { v.hidden = i !== (cur + 1) % vs.length; });
      }
      if (vs.length === 1) vs[0].hidden = false;
    });
  }
  setInterval(onTick, 1000);

  var css = document.createElement("style");
  css.textContent =
    ".sbs{--sbs-bg:#D9734E;background:var(--sbs-bg);color:var(--sbs-fg);font-family:var(--sbs-ff),'IBM Plex Sans Arabic',system-ui,sans-serif;font-size:var(--sbs-fs);font-weight:var(--sbs-fw);line-height:1.4;overflow:hidden;white-space:nowrap;text-align:center;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 12px;box-sizing:border-box;width:100%}" +
    ".sbs-clip{min-width:0;overflow:hidden;text-overflow:ellipsis}.sbs-x{display:inline}" +
    // الحركة من اليمين لليسار مثل الشريط القديم: النص يدخل من اليمين ويطلع كامل من اليسار
    ".sbs-a-scroll .sbs-clip{flex:1;direction:ltr;text-align:left;text-overflow:clip}.sbs-a-scroll .sbs-x{display:inline-block;padding-left:100%;animation:sbsmq var(--sbs-dur) linear infinite}" +
    ".sbs-a-fade .sbs-x{animation:sbsfd var(--sbs-dur) ease-in-out infinite}" +
    "@keyframes sbsmq{from{transform:translateX(0)}to{transform:translateX(-100%)}}" +
    "@keyframes sbsfd{0%,100%{opacity:.25}50%{opacity:1}}" +
    ".sbs-k-pill{width:auto;max-width:calc(100% - 24px);margin:8px auto;border-radius:999px;padding:6px 16px}" +
    ".sbs-g:has(.sbs-k-pill){display:flex;justify-content:center}" +
    ".sbs-k-card{width:auto;margin:10px 0;border-radius:14px;padding:12px 14px;justify-content:flex-start;white-space:normal;text-align:start}.sbs-k-card:not(.sbs-a-scroll) .sbs-clip{white-space:normal}" +
    ".sbs-cic{flex:none;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--sbs-fg) 18%,transparent)}" +
    ".sbs-ic{width:1.3em;height:1.3em;flex:none}" +
    ".sbs-t{flex:none;border:1px solid currentColor;border-radius:6px;padding:1px 8px;font-variant-numeric:tabular-nums}" +
    ".sbs-pulse{animation:sbsfd 1s ease-in-out infinite}" +
    ".sbs-k-timer,.sbs-k-icon{flex-wrap:nowrap}" +
    ".sbs-v[hidden]{display:none}" +
    "@media (prefers-reduced-motion:reduce){.sbs-x,.sbs-pulse{animation:none!important;padding-left:0!important}}" +
    // الوضع الفاتح يقلب ألوان الصفحة كلها، فنرجّع ألوان الشريط مثل ما اختارها المشرف
    'html[data-theme="light"] .sbs{filter:invert(1) hue-rotate(180deg)}';
  document.head.appendChild(css);

  window.ShowbizStrips = {
    COUNTRIES: COUNTRIES, CODES: CODES, BGS: BGS, FONTS_AR: FONTS_AR, FONTS_EN: FONTS_EN, KINDS: KINDS, ANIMS: ANIMS, SPEEDS: SPEEDS, SIZES: SIZES, WEIGHTS: WEIGHTS, DEF: DEF,
    cleanStyle: cleanStyle, cleanItem: cleanItem, cleanConfig: cleanConfig, defaultConfig: defaultConfig, variantsFor: variantsFor,
    render: render, renderGroup: renderGroup, slotHTML: slotHTML, loadFont: loadFont, uid: uid
  };
})();
