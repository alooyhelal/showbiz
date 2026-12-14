/* ملف مشترك لكل صفحات الموقع.
   - تصفير اللغة والدولة: عند تغيير النسخة، أو بعد ساعتين من دخول الموقع. السلة والعناوين والطلبات لا تنمسح.
   - انتهاء جلسة الحساب: بعد ساعتين من تسجيل الدخول يتم تسجيل الخروج من المتصفح.
   - العناوين تُقرأ وتُكتب في جدول addresses في Supabase، ويبقى نسخة محلية للعرض فقط. */
/* قفل جلسة Supabase داخل التبويب نفسه: قفل المتصفح المشترك (navigator.locks) يعلق إذا انفتح أكثر من تبويب
   أو نام تبويب في الخلفية (خصوصاً الآيفون)، فتعلق كل الطلبات. هنا العمليات تمشي وحدة ورا الثانية داخل التبويب بس. */
window.ShowbizSbLock = (function () {
  var q = Promise.resolve();
  return function (name, acquireTimeout, fn) {
    var run = q.then(function () { return fn(); });
    q = run.catch(function () {});
    return run;
  };
})();
(function () {
  "use strict";

  var H2 = 2 * 60 * 60 * 1000;
  var LOGIN_KEY = "showbiz_login_at";
  var SITE_KEY = "showbiz_site_at";

  function readJSON(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; }
  }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // تصفير اختيار اللغة والدولة فقط (السلة تبقى)
  function resetSiteChoices() {
    var st = readJSON("showbiz_state", {});
    delete st.lang;
    delete st.country;
    st.seen = false;
    writeJSON("showbiz_state", st);
  }

  // ===== تشغيل أولي: عند تحميل أي صفحة =====
  try {
    var V = window.SHOWBIZ_BUILD && window.SHOWBIZ_BUILD.version;
    if (V && localStorage.getItem("showbiz_ver") !== V) {
      resetSiteChoices();
      localStorage.setItem("showbiz_ver", V);
    }
    var now = Date.now();
    var at = Number(localStorage.getItem(SITE_KEY)) || 0;
    if (!at) localStorage.setItem(SITE_KEY, String(now));
    else if (now - at > H2) { resetSiteChoices(); localStorage.setItem(SITE_KEY, String(now)); }
  } catch (e) {}

  // ===== الجلسة =====
  // يتحقق من عمر الجلسة. إذا تجاوزت ساعتين يسجل الخروج. يرجع true إذا الجلسة صالحة
  async function enforceLogin(sb) {
    var session = null;
    try { var r = await sb.auth.getSession(); session = r && r.data && r.data.session; } catch (e) {}
    if (!session) { try { localStorage.removeItem(LOGIN_KEY); } catch (e) {} return false; }
    var now = Date.now();
    var at = Number(localStorage.getItem(LOGIN_KEY)) || 0;
    if (!at) { localStorage.setItem(LOGIN_KEY, String(now)); return true; }
    if (now - at > H2) {
      try { await sb.auth.signOut({ scope: "local" }); } catch (e) {}
      try { localStorage.removeItem(LOGIN_KEY); } catch (e) {}
      return false;
    }
    return true;
  }
  function markLogin() { try { localStorage.setItem(LOGIN_KEY, String(Date.now())); } catch (e) {} }
  function clearLogin() { try { localStorage.removeItem(LOGIN_KEY); } catch (e) {} }

  // ===== العناوين (Supabase مع نسخة محلية للعرض) =====
  // الحساب المكتمل: صف في customers فيه الاسم الأول والأخير والجوال والإيميل.
  // التحقق من الإيميل أو الدخول بجوجل لحاله ما يسوي حساب، لازم يكمّل الخطوات ويضغط «إنشاء الحساب»
  function profileComplete(p) {
    var f = function (k) { return String((p && p[k]) || "").trim() !== ""; };
    return !!p && f("first_name") && f("last_name") && f("phone") && f("email");
  }
  async function accountComplete(sb, uid) {
    try {
      var r = await sb.from("customers").select("first_name,last_name,phone,email").eq("id", uid).maybeSingle();
      return profileComplete(r.data);
    } catch (e) { return false; }
  }
  function cacheKey(uid) { return "showbiz_addr2_" + uid; }
  function cachedAddresses(uid) { return readJSON(cacheKey(uid), []); }
  function rowToAddr(r) {
    return { id: r.id, label: r.label, country: r.country, path: r.path || [], fields: r.fields || {}, phone: r.phone || "", recipient: r.recipient || "" };
  }
  function addrToRow(a, uid) {
    return { id: a.id, user_id: uid, label: a.label, country: a.country, path: a.path, fields: a.fields, phone: a.phone, recipient: a.recipient };
  }
  async function fetchAddresses(sb, uid) {
    try {
      var r = await sb.from("addresses").select("*").eq("user_id", uid).order("created_at", { ascending: true });
      if (r.error) throw r.error;
      var arr = (r.data || []).map(rowToAddr);
      writeJSON(cacheKey(uid), arr);
      return arr;
    } catch (e) {
      return cachedAddresses(uid);
    }
  }
  async function upsertAddress(sb, uid, a) {
    var r = await sb.from("addresses").upsert(addrToRow(a, uid));
    if (r.error) throw r.error;
    var arr = cachedAddresses(uid).filter(function (x) { return x.id !== a.id; });
    arr.push(a);
    writeJSON(cacheKey(uid), arr);
  }
  async function deleteAddress(sb, uid, id) {
    var r = await sb.from("addresses").delete().eq("id", id).eq("user_id", uid);
    if (r.error) throw r.error;
    writeJSON(cacheKey(uid), cachedAddresses(uid).filter(function (x) { return x.id !== id; }));
  }

  // الوجهة بعد الدخول أو إنشاء الحساب: إذا جاي من السلة نرجعه لخطوة العنوان مباشرة
  function nextUrl() {
    var n = null;
    try { n = localStorage.getItem("showbiz_next"); localStorage.removeItem("showbiz_next"); } catch (e) {}
    return (n === "cart" || n === "checkout") ? "cart.html#address" : "index.html";
  }

  // ===== أيقونات خطية بسيطة (من تصميمنا، مو منسوخة) =====
  var ICONS = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.4-3.6 4.2-5.5 7.5-5.5s6.1 1.9 7.5 5.5"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
    cart: '<path d="M3 4.5h2.2l2.3 11.2h10.4l2.1-7.6H6.6"/><circle cx="9.3" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 3 2.6 14 0 17M12 3.5c-2.6 3-2.6 14 0 17"/>',
    trash: '<path d="M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12"/>'
  };
  function icon(name, cls) {
    return '<svg class="ico ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || "") + "</svg>";
  }
  // أي عنصر فيه data-icon="اسم" يتعبّى بالأيقونة
  function fillIcons(root) {
    (root || document).querySelectorAll("[data-icon]").forEach(function (el) {
      if (!el.querySelector("svg")) el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon));
    });
  }

  // ===== التذييل: يظهر في أسفل كل الصفحات =====
  // بيانات التواصل: عدّلها هنا لما تتوفر. الواتساب والاتصال بالأرقام الفعلية، والساعات بتوقيت البحرين
  var CONTACT = { whatsapp: "97300000000", call: "+97300000000", hours: { open: 9, close: 22 } };
  // قنوات التواصل الاجتماعي مخفية حالياً (ما فيه روابط حقيقية)، ما فيه أيقونات لها

  var FT = {
    ar: { about: "متجر إلكتروني لمنتجات منزلية وإلكترونيات وأكثر.", links: "روابط", support: "دعم العملاء",
      pay: "طرق الدفع", home: "الصفحة الرئيسية", orders: "طلباتي", addr: "عناويني", acct: "حسابي", terms: "الشروط والأحكام",
      cod: "الدفع عند الاستلام", card: "بطاقة ائتمان", copy: "جميع الحقوق محفوظة", contact: "تواصل معنا" },
    en: { about: "An online store for home goods, electronics and more.", links: "Links", support: "Customer support",
      pay: "Payment methods", home: "Home", orders: "My orders", addr: "My addresses", acct: "My account", terms: "Terms and conditions",
      cod: "Cash on delivery", card: "Credit card", copy: "All rights reserved", contact: "Contact us" }
  };
  function buildFooter(full) {
    var old = document.getElementById("siteFooter"); if (old) old.parentNode.removeChild(old);
    var s = readJSON("showbiz_state", {});
    var L = FT[s.lang === "en" ? "en" : "ar"];
    // التذييل الكامل في الصفحة الرئيسية فقط، وكل الباقي سطر حقوق واحد
    if (!full) {
      var line = document.createElement("p");
      line.id = "siteFooter"; line.className = "copyline";
      line.textContent = copyright(s.lang);
      document.body.appendChild(line);
      return;
    }
    var sup = ['<a href="contact.html">' + L.contact + "</a>",
      '<a href="https://wa.me/' + CONTACT.whatsapp + '" target="_blank" rel="noopener">WhatsApp</a>'];
    var f = document.createElement("footer");
    f.id = "siteFooter"; f.className = "sfoot";
    f.innerHTML =
      '<div class="sfoot-in">' +
        '<div><strong class="sfoot-brand">Show<b>biz</b></strong><p>' + L.about + "</p></div>" +
        '<div><h5>' + L.links + '</h5><a href="index.html">' + L.home + '</a><a href="orders.html">' + L.orders + '</a><a href="addresses.html">' + L.addr + '</a><a href="account.html">' + L.acct + '</a><a href="terms.html">' + L.terms + "</a></div>" +
        '<div class="sfoot-c"><h5>' + L.support + "</h5>" + sup.join("") + "</div>" +
        '<div><h5>' + L.pay + '</h5><span>Apple Pay</span><span>Benefit</span><span>' + L.cod + "</span><span>" + L.card + "</span></div>" +
        '<div class="sfoot-copy">© 2026 Showbiz · ' + L.copy + "</div>" +
      "</div>";
    document.body.appendChild(f);
  }
  function mountFooter() {
    if (document.getElementById("siteFooter")) return;
    // الكامل فقط في الصفحة الرئيسية (فيها حاوية المتجر)، وبقية الصفحات سطر الحقوق
    buildFooter(!!document.getElementById("shopBody") && !(document.body && document.body.hasAttribute("data-lite")));
  }
  // زر العودة للأعلى: شفاف في الزاوية، حلقته تمتلئ مع النزول وتكتمل عند النهاية
  function mountToTop() {
    if (document.getElementById("toTop")) return;
    var b = document.createElement("button");
    b.id = "toTop"; b.type = "button"; b.className = "totop";
    b.setAttribute("aria-label", "Back to top");
    b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="trk" cx="24" cy="24" r="21" fill="none" stroke-width="3"/><circle class="prg" cx="24" cy="24" r="21" fill="none" stroke-width="3" stroke-linecap="round"/></svg><span class="arr">&#8593;</span>';
    if (document.querySelector(".stickyfoot, .build") || document.getElementById("sbDock")) b.classList.add("lift");
    document.body.appendChild(b);
    var prg = b.querySelector(".prg"), C = 2 * Math.PI * 21;
    prg.style.strokeDasharray = C + "";
    var raf = 0;
    var upd = function () {
      raf = 0;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var r = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      prg.style.strokeDashoffset = C * (1 - r) + "";
      b.classList.toggle("on", window.scrollY > 200);
    };
    window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    window.addEventListener("resize", upd);
    b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    upd();
  }

  // حماية المحتوى: منع النسخ والقص والسحب وقائمة الضغط اليمين خارج حقول الإدخال
  function guardContent() {
    var isField = function (el) { return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || !!el.isContentEditable); };
    document.addEventListener("contextmenu", function (e) { if (!isField(e.target)) e.preventDefault(); });
    ["copy", "cut", "dragstart", "paste"].forEach(function (ev) {
      document.addEventListener(ev, function (e) { if (!isField(e.target)) e.preventDefault(); });
    });
    document.addEventListener("keydown", function (e) {
      if (isField(e.target)) return;
      var k = (e.key || "").toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ["c", "x", "a", "s", "u", "p"].indexOf(k) >= 0) e.preventDefault();
    });
  }

  // الخط الموحد: IBM Plex Sans Arabic مع IBM Plex Sans للحروف اللاتينية والأرقام
  function injectFonts() {
    if (document.getElementById("sbFonts")) return;
    var l = document.createElement("link");
    l.id = "sbFonts"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap";
    document.head.appendChild(l);
  }
  injectFonts();

  // منع الزوم بقدر الإمكان: قرص الإصبعين، وحركة الزوم في iOS، والضغط المزدوج
  ["gesturestart", "gesturechange", "gestureend"].forEach(function (ev) {
    document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener("touchmove", function (e) { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  var lastTouchEnd = 0;
  document.addEventListener("touchend", function (e) {
    var now = Date.now();
    if (now - lastTouchEnd <= 300 && !(e.target && e.target.closest && e.target.closest("input,textarea,select"))) e.preventDefault();
    lastTouchEnd = now;
  }, { passive: false });

  // ===== نصوص الهيدر للصفحات الثانية. الهيدر القديم لكل صفحة يُخفى بـ data-xhide
  var BAR_T = {
    ar: { back: "رجوع", lang: "English", menu: "القائمة", fav: "المفضلة", theme: "الوضع", pref: "اللغة والعملة", langLbl: "اللغة", cart: "السلة", cats: "الأقسام", close: "إغلاق", mStore: "المتجر", mAcct: "معلومات الحساب", mOrders: "طلباتي", mAddr: "عناويني", mDel: "حذف الحساب", mLogout: "تسجيل الخروج", mLogin: "تسجيل دخول" },
    en: { back: "Back", lang: "العربية", menu: "Menu", fav: "Wishlist", theme: "Theme", pref: "Language and currency", langLbl: "Language", cart: "Cart", cats: "Categories", close: "Close", mStore: "Store", mAcct: "Account details", mOrders: "My orders", mAddr: "My addresses", mDel: "Delete account", mLogout: "Log out", mLogin: "Log in" }
  };
  function uiLang() { return readJSON("showbiz_state", {}).lang === "en" ? "en" : "ar"; }
  // حالة الدخول: الجلسة محفوظة في التخزين المحلي بمفتاح sb-...-auth-token
  function sbSessionKeys() {
    try { return Object.keys(localStorage).filter(function (k) { return /^sb-.+-auth-token$/.test(k); }); } catch (e) { return []; }
  }
  function isLoggedIn() {
    return sbSessionKeys().some(function (k) {
      try { var v = JSON.parse(localStorage.getItem(k) || "null"); return !!(v && (v.access_token || (v.user && v.user.id))); } catch (e) { return false; }
    });
  }
  function signOutLocal() {
    sbSessionKeys().forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    if (window.ShowbizCore && ShowbizCore.clearLogin) ShowbizCore.clearLogin();
  }
  // القائمة: زائر = المتجر وتسجيل الدخول، مسجل = المتجر والحساب والطلبات والعناوين والحذف والخروج
  function renderMenu(panel, T, here, loggedIn) {
    var items = [["index.html", T.mStore]];
    if (loggedIn) items = items.concat([["account.html", T.mAcct], ["orders.html", T.mOrders], ["addresses.html", T.mAddr], ["delete-account.html", T.mDel]]);
    else items.push(["login.html", T.mLogin]);
    panel.innerHTML = items.map(function (x) { return '<a href="' + x[0] + '">' + x[1] + "</a>"; }).join("") +
      (loggedIn ? '<button type="button" class="xb-out">' + T.mLogout + "</button>" : "");
    panel.querySelectorAll("a[href]").forEach(function (a) {
      if ((a.getAttribute("href") || "").toLowerCase() === here) a.classList.add("cur");
    });
    var out = panel.querySelector(".xb-out");
    if (out) out.addEventListener("click", function () { signOutLocal(); location.replace("index.html"); });
  }
  // ===== الهيدر الكامل في الصفحات الثانية: نفس هيدر الرئيسية =====
  // القائمة: القائمة الجانبية بالأقسام والفئات، المفضلة، الوضع، الشعار، اللغة والعملة، الحساب، السلة
  // صفحة السلة بدون زر السلة
  var XI = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.4-3.6 4.2-5.5 7.5-5.5s6.1 1.9 7.5 5.5"/>',
    cart: '<path d="M3 4.5h2.2l2.3 11.2h10.4l2.1-7.6H6.6"/><circle cx="9.3" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>'
  };
  function xIco(n) { return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + XI[n] + "</svg>"; }
  var X_PREF = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h6M7 12h10M7 16h10M15 8h2"/></svg>';
  var X_MOON = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var X_SUN = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function xCartCount() {
    var c = readJSON("showbiz_state", {}).cart;
    return Array.isArray(c) ? c.reduce(function (s, i) { return s + (Number(i && i.qty) || 0); }, 0) : 0;
  }
  function xCache(name, lang) {
    var v = readJSON(name + lang, null);
    return v || readJSON(name + (lang === "en" ? "ar" : "en"), null);
  }
  function mountBar() {
    var b = document.body;
    if (!b || !b.hasAttribute("data-xbar") || document.getElementById("xbar")) return;
    var lang = uiLang(), T = BAR_T[lang], en = lang === "en";
    var hide = b.getAttribute("data-xhide");
    if (hide) {
      var hs = document.createElement("style");
      hs.textContent = hide.split(",").map(function (x) { return x.trim(); }).filter(Boolean)
        .map(function (x) { return "body[data-xbar] " + x + "{display:none !important}"; }).join("");
      document.head.appendChild(hs);
    }
    var here = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    var noCart = here === "cart.html";
    // الهيدر يغطي عرض الشاشة كامل: الهامش السالب يساوي الحشوة الجانبية للصفحة نفسها
    var cs = getComputedStyle(b);
    var bar = document.createElement("header");
    bar.id = "xbar"; bar.className = "xhd"; bar.dir = en ? "ltr" : "rtl";
    bar.style.marginLeft = "-" + (parseFloat(cs.paddingLeft) || 0) + "px";
    bar.style.marginRight = "-" + (parseFloat(cs.paddingRight) || 0) + "px";
    bar.style.marginTop = "-" + (parseFloat(cs.paddingTop) || 0) + "px";
    var n = xCartCount();
    bar.innerHTML =
      '<div class="xh-row">' +
        '<div class="xh-side xh-start">' +
          '<button class="xh-btn" type="button" data-xh="menu" aria-label="' + T.menu + '">' + xIco("menu") + "</button>" +
          '<button class="xh-btn" type="button" data-xh="fav" aria-label="' + T.fav + '">' + xIco("heart") + "</button>" +
          '<button class="xh-btn" type="button" data-xh="theme" aria-label="' + T.theme + '"></button>' +
        "</div>" +
        '<a class="xh-logo" href="index.html" aria-label="Showbiz"><img src="assets/showbiz-logo.jpg" alt="Showbiz" width="44" height="44"></a>' +
        '<div class="xh-side xh-end">' +
          '<button class="xh-btn" type="button" data-xh="pref" aria-label="' + T.pref + '">' + X_PREF + "</button>" +
          ('<div class="xh-acct"><button class="xh-btn" type="button" data-xh="acct" aria-label="' + (isLoggedIn() ? T.mAcct : T.mLogin) + '">' + xIco("user") + '</button><div class="xh-menu hidden" id="xbMenu"></div></div>') +
          (noCart ? "" : '<button class="xh-btn" type="button" data-xh="cart" aria-label="' + T.cart + '">' + xIco("cart") + '<span class="xh-n"' + (n ? "" : " hidden") + ">" + n + "</span></button>") +
        "</div>" +
      "</div>";
    b.insertBefore(bar, b.firstChild);

    var themeB = bar.querySelector('[data-xh="theme"]');
    var paint = function () { themeB.innerHTML = themeNow() === "light" ? X_MOON : X_SUN; };
    paint();
    document.addEventListener("sbthemechange", paint);
    themeB.addEventListener("click", function () { setTheme(themeNow() === "light" ? "dark" : "light", themeB); });

    // عدد السلة يتحدث لو تغيّرت السلة
    var nEl = bar.querySelector(".xh-n");
    var syncN = function () { if (!nEl) return; var k = xCartCount(); nEl.textContent = k; nEl.hidden = !k; };
    document.addEventListener("cartchange", syncN);
    window.addEventListener("storage", syncN);

    bar.querySelector('[data-xh="fav"]').addEventListener("click", function () {
      if (window.ShowbizUI && ShowbizUI.open) ShowbizUI.open("wish"); else location.href = "index.html?wish=1";
    });
    var cartB = bar.querySelector('[data-xh="cart"]');
    if (cartB) cartB.addEventListener("click", function () {
      if (window.ShowbizUI && ShowbizUI.open) ShowbizUI.open(); else location.href = "cart.html";
    });

    // الحساب: مسجل = قائمة منسدلة، زائر = صفحة الدخول
    var acctB = bar.querySelector('[data-xh="acct"]');
    var panel = document.getElementById("xbMenu");
    if (acctB) {
      acctB.addEventListener("click", function (e) {
        e.stopPropagation();
        if (!isLoggedIn()) { location.href = "login.html"; return; }
        if (panel.classList.contains("hidden")) renderMenu(panel, T, here, true);
        panel.classList.toggle("hidden");
      });
      document.addEventListener("click", function (e) {
        if (!panel.classList.contains("hidden") && !e.target.closest(".xh-acct")) panel.classList.add("hidden");
      });
    }

    // القائمة الجانبية: نفس أقسام الرئيسية (محفوظة من آخر فتحة للمتجر)
    var ov = document.createElement("div"); ov.className = "xside-ov hidden";
    var side = document.createElement("nav"); side.className = "xside hidden"; side.dir = en ? "ltr" : "rtl";
    var sc = xCache("showbiz_side_", lang) || {};
    side.innerHTML = '<div class="xside-head"><strong></strong><button type="button" class="xside-x" aria-label="' + T.close + '">✕</button></div>' +
      '<div class="xside-cats"></div><div class="xside-build"></div><div class="xside-foot"></div>';
    var fillSide = function (sc) {
      side.querySelector(".xside-head strong").textContent = sc.t || T.cats;
      var cats = side.querySelector(".xside-cats");
      cats.innerHTML = sc.h || '<a class="ct-name" href="index.html">' + T.mStore + "</a>";
      var bd = side.querySelector(".xside-build"); bd.textContent = sc.b || ""; bd.style.display = sc.b ? "" : "none";
      // «أنت في»: اسم الصفحة الحالية
      var here = cats.querySelector(".ct-here");
      if (!here && sc.h) { cats.insertAdjacentHTML("afterbegin", '<div class="ct-crumb">' + (en ? "You are in" : "أنت في") + ': <span class="ct-here"></span></div>'); here = cats.querySelector(".ct-here"); }
      if (here) { var h1 = document.querySelector("main h1, h1"), pg = (h1 && h1.textContent.trim()) || document.title.replace(/^Showbiz\s*[—|-]?\s*/, "").trim(); var bb = document.createElement("b"); bb.textContent = pg; here.textContent = ""; here.appendChild(bb); }
      // الرابط اللي يودّي لهالصفحة (الشروط، تواصل معنا...) يتلون مثل الرئيسية
      var file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
      cats.querySelectorAll("a.ct-name[href]").forEach(function (a) {
        var f = String(a.getAttribute("href") || "").split(/[?#]/)[0].split("/").pop().toLowerCase();
        a.classList.toggle("here", !!f && f === file && file !== "index.html");
      });
    };
    fillSide(sc);
    // ما فيه نسخة بهاللغة أو عمرها أكثر من 10 دقايق: الرئيسية تبنيها مخفية (الأقسام بس)، ونعرضها أول ما توصل
    var own = readJSON("showbiz_side_" + lang, null);
    if (!own || !own.at || Date.now() - own.at > 10 * 60 * 1000 || String(own.h || "").indexOf("ct-secs") < 0) {
      var fr = document.createElement("iframe");
      fr.src = "index.html?menu=1"; fr.setAttribute("aria-hidden", "true"); fr.tabIndex = -1;
      fr.style.cssText = "position:absolute;width:1px;height:1px;border:0;opacity:0;pointer-events:none;inset-inline-start:-9999px";
      var gotMenu = function (e) {
        if (e.source !== fr.contentWindow || !e.data || !e.data.sbMenu) return;
        window.removeEventListener("message", gotMenu);
        var fresh = xCache("showbiz_side_", lang);
        if (fresh) fillSide(fresh);
        setTimeout(function () { fr.remove(); }, 0);
      };
      window.addEventListener("message", gotMenu);
      b.appendChild(fr);
    }
    side.querySelector(".xside-foot").textContent = copyright(lang);
    b.appendChild(ov); b.appendChild(side);
    var sideOn = function (on) { side.classList.toggle("hidden", !on); ov.classList.toggle("hidden", !on); };
    bar.querySelector('[data-xh="menu"]').addEventListener("click", function () { sideOn(true); });
    ov.addEventListener("click", function () { sideOn(false); });
    side.querySelector(".xside-x").addEventListener("click", function () { sideOn(false); });
    side.addEventListener("click", function (e) {
      var tg = e.target.closest("[data-xtog]");
      if (!tg) return;
      // قسم واحد مفتوح بس: اللي ينفتح يسكّر غيره (إلا اللي هو داخله)
      var g = tg.closest(".ct-grp"), on = !g.classList.contains("open");
      if (on) side.querySelectorAll(".ct-grp.open").forEach(function (x) { if (!x.contains(g)) x.classList.remove("open"); });
      g.classList.toggle("open", on);
      // تنزل القائمة لحالها لين تبين آخر فئة فرعية (وعنوان القسم يبقى ظاهر)
      if (on && side.scrollHeight > side.clientHeight) requestAnimationFrame(function () {
        // وقسمين مسكّرين تحته، عشان يبين إن القائمة ما خلصت
        var end = g;
        for (var i = 0; i < 2 && end.nextElementSibling; i++) end = end.nextElementSibling;
        var br = side.getBoundingClientRect(), gr = g.getBoundingClientRect();
        var d = Math.min(end.getBoundingClientRect().bottom - (br.bottom - 16), gr.top - br.top - 8);
        if (d > 0) side.scrollBy({ top: d, behavior: "smooth" });
      });
    });

    // اللغة والعملة: نفس نافذة الرئيسية
    var pm = document.createElement("div"); pm.className = "xpref hidden";
    b.appendChild(pm);
    var openPref = function (on) {
      if (on) {
        var st = readJSON("showbiz_state", {}), pc = xCache("showbiz_pref_", lang) || {};
        pm.innerHTML = '<div class="xpref-box"><button class="xpref-x" type="button" aria-label="' + T.close + '">✕</button><h3></h3>' +
          '<div class="xpref-lbl xl1"></div><div class="xpref-langs"><button type="button" data-xlang="en">English</button><button type="button" data-xlang="ar">العربية</button></div>' +
          (pc.h ? '<div class="xpref-lbl xl2"></div><div class="xpref-list">' + pc.h + "</div>" : "") + "</div>";
        pm.querySelector("h3").textContent = pc.t || T.pref;
        pm.querySelector(".xl1").textContent = pc.l || T.langLbl;
        if (pc.h) pm.querySelector(".xl2").textContent = pc.c || "";
        pm.querySelectorAll("[data-xlang]").forEach(function (x) { x.classList.toggle("on", x.getAttribute("data-xlang") === lang); });
        pm.querySelectorAll("[data-cur]").forEach(function (x) {
          var c = x.getAttribute("data-cur");
          x.classList.toggle("on", st.cur === "USD" ? c === "USD" : c === (st.country || "BH"));
        });
      }
      pm.classList.toggle("hidden", !on);
    };
    bar.querySelector('[data-xh="pref"]').addEventListener("click", function () { openPref(true); });
    pm.addEventListener("click", function (e) {
      if (e.target === pm || e.target.closest(".xpref-x")) { openPref(false); return; }
      var st = readJSON("showbiz_state", {});
      var lb = e.target.closest("[data-xlang]");
      if (lb) { st.lang = lb.getAttribute("data-xlang"); writeJSON("showbiz_state", st); location.reload(); return; }
      var cb = e.target.closest("[data-cur]");
      if (!cb) return;
      var code = cb.getAttribute("data-cur");
      if (code === "USD") st.cur = "USD";
      else {
        if (code !== st.country) st.addrId = null;
        st.cur = null; st.country = code;
        // يتحفظ في الحساب أول ما تنفتح الرئيسية
        try { localStorage.setItem("showbiz_country_sync", code); } catch (e2) {}
      }
      writeJSON("showbiz_state", st);
      location.reload();
    });
  }
  (function injectBarCss() {
    var css = ".xhd{position:sticky;top:0;z-index:20;display:block;padding:10px 16px;background:var(--sb-bg);border-bottom:1px solid var(--sb-line);margin-bottom:14px;box-sizing:border-box}" +
      ".xh-row{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:6px;max-width:1200px;margin:0 auto}" +
      ".xh-side{display:flex;align-items:center;gap:2px;min-width:0}.xh-start{justify-self:start}.xh-end{justify-self:end}" +
      ".xh-logo{justify-self:center;line-height:0}.xh-logo img{display:block;height:44px;width:auto}" +
      ".xh-btn{position:relative;width:38px;height:38px;display:inline-flex;align-items:center;justify-content:center;background:transparent;color:var(--sb-fg);border:0;border-radius:12px;padding:0;flex-shrink:0;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
      ".xh-btn:hover{background:var(--sb-card2)}.xh-btn .ico,.xh-btn svg{width:21px;height:21px}" +
      "@media (pointer:coarse){.xh-btn{min-width:44px;min-height:44px}}" +
      ".xh-n{position:absolute;top:3px;inset-inline-end:-6px;min-width:18px;height:18px;border-radius:999px;background:var(--sb-acc);color:var(--sb-on-acc);font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px;box-sizing:border-box}" +
      ".xh-n[hidden]{display:none !important}" +
      ".xh-acct{position:relative;display:inline-block}" +
      "#xbMenu{position:absolute;top:calc(100% + 6px);inset-inline-end:0;min-width:210px;background:var(--sb-card);border:1px solid var(--sb-line-2);border-radius:12px;padding:6px;z-index:40;box-shadow:0 12px 30px rgba(0,0,0,.5)}" +
      "#xbMenu.hidden,.xside.hidden,.xside-ov.hidden,.xpref.hidden{display:none !important}" +
      "#xbMenu a{display:block;padding:10px 12px;border-radius:8px;color:var(--sb-fg-2);text-decoration:none;font-size:14px;text-align:start}" +
      "#xbMenu a:hover{background:var(--sb-card2)}#xbMenu a.cur{color:var(--sb-acc);font-weight:700}" +
      "#xbMenu .xb-out{display:block;width:100%;margin-top:4px;padding:10px 12px;border:0;border-top:1px solid var(--sb-line-2);border-radius:8px;background:transparent;color:var(--sb-fg-2);font:inherit;font-size:14px;text-align:start;cursor:pointer}" +
      "#xbMenu .xb-out:hover{background:var(--sb-card2)}" +
      ".xside-ov{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:44}" +
      ".xside{position:fixed;top:0;bottom:0;inset-inline-start:0;width:min(300px,86vw);background:var(--sb-bg);color:var(--sb-fg);z-index:45;padding:14px;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.6);box-sizing:border-box;text-align:start}" +
      ".xside-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}" +
      ".xside-x{background:transparent;color:var(--sb-fg);border:1px solid var(--sb-line);border-radius:10px;padding:10px 14px;font:inherit;cursor:pointer}" +
      ".xside .ct-row{display:flex;align-items:center;gap:4px}" +
      ".xside .ct-name{flex:1;display:flex;align-items:center;gap:11px;text-align:start;background:transparent;color:var(--sb-fg);border:0;padding:8px 4px;font:inherit;font-size:14px;font-weight:600;border-radius:8px;text-decoration:none;cursor:pointer}" +
      ".xside .ct-name.sub{font-weight:400;font-size:13px}" +
      ".xside .ct-name.here{color:var(--sb-acc)}" +
      ".xside .ct-arrow{margin-inline-start:auto;color:var(--sb-muted)}.xside .ct-arrow::after{content:'▸'}.xside .ct-grp.open>.ct-row .ct-arrow::after{content:'▾'}" +
      ".xside .ct-kids{display:none}.xside .ct-grp.open>.ct-kids{display:block}" +
      ".xside .ct-sep{height:1px;background:var(--sb-line);margin:10px 6px}" +
      ".xside .ct-crumb{margin:0 0 8px;padding:9px 12px;background:var(--sb-card2);border-radius:10px;font-size:12px;color:var(--sb-muted);}" +
      ".xside .ct-crumb b{color:var(--sb-acc);}" +
      ".xside .ct-lbl{font-size:11px;color:var(--sb-muted);padding:6px 6px 4px;}" +
      ".xside .ct-secs > *{transition:opacity .2s;}" +
      ".xside .ct-secs:has(> .ct-grp.open) > :not(.open){opacity:.5;}" +
      ".xside .ct-secs > .ct-grp.open{margin:4px 0;background:color-mix(in srgb, var(--sb-acc) 7%, transparent);border:1px solid color-mix(in srgb, var(--sb-acc) 24%, transparent);border-radius:14px;}" +
      ".xside .ct-secs > .ct-grp.open > .ct-row{position:sticky;top:-14px;z-index:2;padding:2px 6px;border-radius:13px 13px 0 0;background:color-mix(in srgb, var(--sb-acc) 14%, var(--sb-bg));}" +
      ".xside .ct-secs > .ct-grp.open > .ct-row .ct-name{font-weight:800;}" +
      ".xside .ct-secs > .ct-grp.open > .ct-row .ct-arrow{color:var(--sb-acc);}" +
      ".xside .ct-secs > .ct-grp.open > .ct-row .dart{background:var(--sb-acc);box-shadow:none;}" +
      ".xside .ct-secs > .ct-grp.open > .ct-row .dart svg, .xside .ct-secs > .ct-grp.open > .ct-row .dart .ac{stroke:#fff;}" +
      ".xside .ct-secs > .ct-grp.open > .ct-row .dart .acf{fill:#fff;}" +
      ".xside .ct-secs > .ct-grp.open > .ct-kids{padding:4px 8px 8px;}" +
      ".xside .ct-secs > .ct-grp.open > .ct-kids .ct-row{padding-inline-start:8px !important;margin-inline-start:12px;border-inline-start:2px solid color-mix(in srgb, var(--sb-acc) 24%, transparent);}" +
      ".xside .ct-secs > .ct-grp.open > .ct-kids .ct-row:has(> .ct-name.on){border-inline-start-color:var(--sb-acc);background:color-mix(in srgb, var(--sb-acc) 12%, transparent);}" +
      ".xside .ct-secs > .ct-grp.open > .ct-kids .ct-name.on{font-weight:800;}" +
      ".xside .ct-secs > .ct-grp.open > .ct-kids .ct-name.on::after{content:\"\";width:7px;height:7px;border-radius:50%;background:var(--sb-acc);margin-inline-start:auto;flex-shrink:0;}" +
      ".xside .ct-secs > .ct-grp.open > .ct-kids .dart{width:25px;height:25px;border-radius:8px;}" +
      ".xside .dart{display:block;width:30px;height:30px;flex-shrink:0;border-radius:9px;background:radial-gradient(120% 90% at 50% 0%,#2a2b30 0%,#18191c 70%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}" +
      ".xside .dart svg{display:block;width:100%;height:100%;padding:8%;box-sizing:border-box;overflow:visible;fill:none;stroke:#f2eee8;stroke-width:5.5;stroke-linecap:round;stroke-linejoin:round}" +
      ".xside .dart .ac{stroke:var(--sb-acc)}.xside .dart .acf{fill:var(--sb-acc);stroke:none}" +
      ".xside .cico{display:block;align-self:center;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}" +
      ".xside-build{margin-top:14px;font:12px monospace;color:var(--sb-muted);text-align:center;line-height:1.7;direction:ltr;background:var(--sb-bg-2);padding:6px}" +
      ".xside-foot{margin-top:18px;text-align:center;color:var(--sb-muted);font-size:12px}" +
      ".xpref{position:fixed;inset:0;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto;z-index:50}" +
      ".xpref-box{background:var(--sb-card);color:var(--sb-fg);padding:18px;border-radius:18px;width:100%;max-width:440px;box-sizing:border-box;position:relative;text-align:start}" +
      ".xpref-box h3{margin:0 0 4px}" +
      ".xpref-x{position:absolute;top:10px;inset-inline-end:10px;background:rgba(0,0,0,.55);color:#fff;border:0;border-radius:10px;padding:4px 10px;cursor:pointer;font:inherit}" +
      ".xpref-lbl{font-size:13px;color:var(--sb-muted);margin:14px 0 8px}" +
      ".xpref-langs{display:flex;gap:8px}.xpref-langs button{flex:1;padding:10px 14px;border-radius:10px;background:var(--sb-card2);color:var(--sb-fg);border:1px solid var(--sb-line);font:inherit;cursor:pointer}" +
      ".xpref-langs button.on{border-color:var(--sb-acc);color:var(--sb-acc)}" +
      ".xpref-list{display:flex;flex-direction:column;gap:6px;max-height:52vh;overflow-y:auto}" +
      ".xpref .pref-item{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;text-align:start;background:transparent;color:var(--sb-fg);border:1px solid var(--sb-line);border-radius:12px;padding:11px 12px;font:inherit;font-weight:400;cursor:pointer}" +
      ".xpref .pref-item strong{font-weight:700;color:var(--sb-muted);font-size:13px;white-space:nowrap}" +
      ".xpref .pref-item.on{border-color:var(--sb-acc)}" +
      ".xpref .cflag,.xpref img{width:24px;height:18px;border-radius:2px;object-fit:cover;vertical-align:middle}";
    try { var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); } catch (e) {}
  })();

  // ===== الشريط السفلي العائم في كل الصفحات: يختفي عند النزول ويرجع عند الرفعة =====
  // 4 تبويبات: الرئيسية، العروض، السلة، حسابي. التبويب الحالي فقط يطلع اسمه (حبة برتقالية)، والباقي أيقونة بس
  var DOCK_SVG = {
    home: '<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
    cart: '<path d="M3 4.5h2.2l2.3 11.2h10.4l2.1-7.6H6.6"/><circle cx="9.3" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.4-3.6 4.2-5.5 7.5-5.5s6.1 1.9 7.5 5.5"/>'
  };
  var DOCK_T = {
    ar: { home: "الرئيسية", offers: "العروض", cart: "السلة", acct: "حسابي" },
    en: { home: "Home", offers: "Offers", cart: "Cart", acct: "Account" }
  };
  // الصفحة الرئيسية (index.html) تحدد التبويب الفعّال حسب الشي المفتوح فيها: الرئيسية أو العروض أو السلة أو حسابي
  var dockOn = null;
  // زر «العروض» يختفي إذا ما فيه ولا منتج عليه خصم (المتجر يحفظ آخر حالة عشان باقي الصفحات)
  var SALE_KEY = "showbiz_has_sale";
  function setDockOffers(has) {
    try { localStorage.setItem(SALE_KEY, has ? "1" : "0"); } catch (e) {}
    var a = document.querySelector('#sbDock a[data-dk="offers"]');
    if (a) a.hidden = !has;
  }
  function setDockOn(key) {
    dockOn = key;
    var nav = document.getElementById("sbDock");
    if (!nav) return;
    var links = nav.querySelectorAll("a[data-dk]");
    for (var i = 0; i < links.length; i++) links[i].classList.toggle("on", links[i].getAttribute("data-dk") === key);
  }
  function mountDock() {
    var b = document.body;
    if (!b || b.hasAttribute("data-nodock") || document.getElementById("sbDock")) return;
    var T = DOCK_T[uiLang()] || DOCK_T.ar;
    var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    var items = [
      { href: "index.html", ic: "home", label: T.home, key: "home" },
      { href: "index.html#discounts", ic: "tag", label: T.offers, key: "offers", hide: (function () { try { return localStorage.getItem(SALE_KEY) === "0"; } catch (e) { return false; } })() },
      { href: "cart.html", ic: "cart", label: T.cart, key: "cart" },
      { href: "account.html", ic: "user", label: T.acct, key: "acct" }
    ];
    var onKey = page === "index.html" ? (dockOn || "home")
      : (/^(account|addresses|orders|delete-account|login|signup|forgot)\.html$/.test(page) ? "acct" : (page === "cart.html" ? "cart" : ""));
    // زر السلة بدون عدد (العدد بأيقونة السلة فوق)
    var nav = document.createElement("nav");
    nav.id = "sbDock"; nav.className = "sbdock"; nav.setAttribute("aria-label", "Navigation");
    nav.innerHTML = items.map(function (it) {
      var cls = it.key === onKey ? " on" : "";
      return '<a href="' + it.href + '" data-dk="' + it.key + '" class="tab' + cls + '"' + (it.hide ? " hidden" : "") + ">" +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + DOCK_SVG[it.ic] + "</svg>" +
        '<span class="tl">' + it.label + "</span></a>";
    }).join("");
    b.appendChild(nav);
    b.classList.add("has-dock");
    var last = window.scrollY || 0, tick = false;
    window.addEventListener("scroll", function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        var y = window.scrollY || 0, d = y - last;
        if (y < 60 || d < -6) nav.classList.remove("off");
        else if (d > 6) nav.classList.add("off");
        if (Math.abs(d) > 6) last = y;
        tick = false;
      });
    }, { passive: true });
  }
  (function injectDockCss() {
    var css = ".sbdock{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:40;width:min(calc(100% - 28px),440px);display:flex;align-items:center;gap:4px;padding:6px;border-radius:999px;background:color-mix(in srgb, var(--sb-bg) 94%, transparent);border:1px solid rgba(255,255,255,.08);box-shadow:0 12px 32px rgba(0,0,0,.4);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:transform .35s ease,opacity .35s ease}" +
      ".sbdock.off{transform:translate(-50%,160%);opacity:0;pointer-events:none}" +
      ".sbdock a.tab{position:relative;flex:1 1 0;min-width:0;height:44px;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:0;padding:0 8px;border-radius:999px;color:var(--sb-muted);text-decoration:none;font-size:11px;font-weight:700;overflow:hidden;white-space:nowrap;transition:flex-grow .35s cubic-bezier(.34,1.56,.64,1),background .3s ease,color .3s ease,padding .35s cubic-bezier(.34,1.56,.64,1),gap .35s cubic-bezier(.34,1.56,.64,1);}" +
      ".sbdock a.tab[hidden]{display:none}" +
      ".sbdock a.tab.on{flex:2.2 1 0;background:var(--sb-acc);color:var(--sb-on-acc);gap:6px;padding:0 14px;}" +
      ".sbdock a svg{width:20px;height:20px;flex-shrink:0;}" +
      ".sbdock a.tab.on svg{animation:sbTabBump .4s ease;}" +
      "@keyframes sbTabBump{0%{transform:scale(1)}50%{transform:scale(1.2)}100%{transform:scale(1)}}" +
      ".sbdock .tl{max-width:0;opacity:0;overflow:hidden;transition:max-width .35s cubic-bezier(.34,1.56,.64,1),opacity .3s ease;}" +
      ".sbdock a.tab.on .tl{max-width:90px;opacity:1;}" +
      ".sbdock .bd{position:absolute;top:3px;inset-inline-start:calc(50% + 6px);min-width:17px;height:17px;border-radius:999px;background:var(--sb-acc);color:var(--sb-on-acc);font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px}" +
      "body.has-dock{padding-bottom:calc(92px + env(safe-area-inset-bottom,0px))}" +
      "@media (prefers-reduced-motion:reduce){.sbdock,.sbdock a.tab,.sbdock .tl{transition:none!important;animation:none!important}}";
    try { var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); } catch (e) {}
  })();

  // ===== خانات الكود (OTP): شكل زجاجي، نبضة عند الكتابة، تجمّع أثناء التحقق، أخضر عند النجاح، واهتزاز أحمر عند الخطأ =====
  (function otpCss() {
    var css = ".sba-codes input,.otp .obox{background:rgba(255,255,255,.07);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);" +
      "border:1px solid rgba(255,255,255,.16);border-radius:16px;color:var(--sb-fg);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 6px 18px rgba(0,0,0,.18);" +
      "height:clamp(46px,13vw,60px);width:100%;min-width:0;max-width:100%;text-align:center;font-size:22px;font-weight:800;padding:0;margin:0;" +
      "caret-color:var(--sb-acc);transition:border-color .2s,background .2s,box-shadow .2s;box-sizing:border-box;}" +
      ".sba-codes input:focus,.otp .obox:focus{border-color:var(--sb-acc);background:color-mix(in srgb, var(--sb-acc) 10%, transparent);outline:none;box-shadow:0 0 0 3px color-mix(in srgb, var(--sb-acc) 22%, transparent);}" +
      ".sba-codes input.pop,.otp .obox.pop{animation:sbaOtpPop .22s ease;}" +
      "@keyframes sbaOtpPop{0%{transform:scale(1)}50%{transform:scale(1.1)}100%{transform:scale(1)}}" +
      ".sba-codes.is-busy input,.otp.is-busy .obox{animation:sbaOtpGather 1s ease-in-out infinite;}" +
      "@keyframes sbaOtpGather{0%,100%{transform:translateX(0)}50%{transform:translateX(var(--gx,0)) scale(.9)}}" +
      ".sba-codes.is-ok input,.otp.is-ok .obox{border-color:#34d399;background:rgba(52,211,153,.14);color:#7ee2a8;box-shadow:0 0 0 3px rgba(52,211,153,.2);}" +
      ".sba-codes.is-err input,.otp.is-err .obox{border-color:#f87171;background:rgba(248,113,113,.12);color:#ffb4bf;animation:sbaOtpShake .45s ease;}" +
      "@keyframes sbaOtpShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-6px)}80%{transform:translateX(4px)}}" +
      "@media (prefers-reduced-motion:reduce){.sba-codes input,.otp .obox{animation:none!important}}";
    try { var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); } catch (e) {}
  })();

  (function touchCss() {
    var css = "@media (pointer:coarse){input,select,textarea{font-size:16px!important}" +
      ".ic-btn,.hd-row .ic-btn{min-width:44px;min-height:44px}}";
    try { var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); } catch (e) {}
  })();

  document.addEventListener("DOMContentLoaded", function () { fillIcons(); mountBar(); mountDock(); mountFooter(); mountToTop(); guardContent(); });

  // ===== أنماط مشتركة: بدون سكرول يمين ويسار، وتذييل في كل الصفحات =====
  var SHARED_CSS = [
    ":root{--teal:var(--sb-acc);--f-head:'IBM Plex Sans Arabic','IBM Plex Sans',system-ui,sans-serif;--f-body:'IBM Plex Sans Arabic','IBM Plex Sans',system-ui,sans-serif;--f-num:'IBM Plex Sans Arabic','IBM Plex Sans',system-ui,sans-serif}",
    "body{font-family:var(--f-body)}",
    ".cartn{top:3px !important}",
    "html{overflow-x:hidden}",
    "body{-webkit-user-select:none;user-select:none}",
    "input,textarea,select,[contenteditable]{-webkit-user-select:text;user-select:text}",
    "img{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none}",
    "body{max-width:100%}",
    ".totop{position:fixed;inset-inline-end:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:19;width:46px;height:46px;border:0;padding:0;background:transparent;color:var(--sb-acc);cursor:pointer;opacity:0;pointer-events:none;transition:opacity .25s;-webkit-tap-highlight-color:transparent}",
    ".totop.lift{bottom:calc(92px + env(safe-area-inset-bottom,0px))}",
    ".totop.on{opacity:1;pointer-events:auto}",
    ".totop svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);overflow:visible}",
    ".totop .trk{stroke:rgba(128,128,128,.3)}",
    ".totop .prg{stroke:var(--sb-acc);transition:stroke-dashoffset .15s linear}",
    ".totop .arr{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:800;line-height:1}",
    "img{max-width:100%}",
    ".ico{width:20px;height:20px;display:inline-block;vertical-align:middle;flex-shrink:0}",
    ".sfoot{margin-top:40px;background:var(--sb-bg-2);border-top:1px solid var(--sb-line);color:var(--sb-muted);padding:28px 16px calc(40px + env(safe-area-inset-bottom,0px));font-size:13px;line-height:1.8}",
    ".sfoot-in{max-width:1000px;margin:0 auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px}",
    ".sfoot h5{margin:0 0 8px;color:var(--sb-fg);font-size:14px}",
    ".sfoot a{display:block;color:var(--sb-fg);text-decoration:none;padding:2px 0}",
    ".sfoot span{display:block}",
    ".sfoot p{margin:0}",
    ".sfoot-brand{color:var(--sb-acc);font-size:18px}",
    ".sfoot-brand b{color:var(--sb-acc);font-weight:800}",
    ".sfoot-c{text-align:center}",
    ".sfoot-c h5{margin-bottom:10px}",
    ".sfoot-c a{display:inline-block;margin:3px 10px}",
    ".sfoot-copy{grid-column:1/-1;text-align:center;border-top:1px solid var(--sb-line);padding-top:14px;margin-top:4px}",
    "label.req::after{content:\" *\";color:#ff5d6c;font-weight:800}",
    ".copyline{text-align:center;color:#8a97ab;font-size:12px;margin:32px 0 0;padding:0 16px max(28px, env(safe-area-inset-bottom, 0px))}",
    "@media (max-width:700px){.sfoot-in{grid-template-columns:1fr;gap:18px}}"
  ].join("\n");
  var sharedStyle = document.createElement("style");
  sharedStyle.textContent = SHARED_CSS;
  document.head.appendChild(sharedStyle);

  // سطر حقوق النشر الموحّد في كل الصفحات
  function copyright(lang) {
    return lang === "en" ? "© 2026 Showbiz · All rights reserved" : "© 2026 Showbiz · جميع الحقوق محفوظة";
  }
  // نافذة تأكيد الحذف: تنفذ الحذف فقط عند الضغط على "نعم"
  function confirmDel(kind, onYes) {
    var s = readJSON("showbiz_state", {});
    var en = s.lang === "en";
    if (!document.getElementById("sbConfCss")) {
      var st = document.createElement("style");
      st.id = "sbConfCss";
      st.textContent = ".sb-conf{position:fixed;inset:0;z-index:400;background:color-mix(in srgb, var(--sb-bg-2) 60%, transparent);display:flex;align-items:center;justify-content:center;padding:16px}" +
        ".sb-conf-box{background:var(--sb-card);color:var(--sb-fg);border:1px solid var(--sb-line);border-radius:16px;padding:18px;width:min(92vw,360px)}" +
        ".sb-conf-box p{margin:0 0 16px;font-size:15px;line-height:1.7;text-align:center}" +
        ".sb-conf-btns{display:flex;gap:8px}" +
        ".sb-conf-btns button{flex:1;padding:11px;border-radius:10px;border:0;font:inherit;font-weight:700;cursor:pointer}" +
        ".sb-conf-no{background:transparent;color:var(--sb-fg);border:1px solid var(--sb-line-2) !important}" +
        ".sb-conf-yes{background:var(--sb-acc);color:var(--sb-on-acc)}";
      document.head.appendChild(st);
    }
    var msg = kind === "address" ? (en ? "Are you sure you want to delete this address?" : "هل أنت متأكد من حذف هذا العنوان؟")
      : kind === "wish" ? (en ? "Remove this from your wishlist?" : "هل أنت متأكد من حذفه من المفضلة؟")
      : (en ? "Are you sure you want to remove this product?" : "هل أنت متأكد من حذف هذا المنتج؟");
    var ov = document.createElement("div");
    ov.className = "sb-conf";
    ov.innerHTML = '<div class="sb-conf-box" role="dialog" aria-modal="true"><p></p><div class="sb-conf-btns">' +
      '<button class="sb-conf-no" type="button">' + (en ? "Cancel" : "إلغاء") + '</button>' +
      '<button class="sb-conf-yes" type="button">' + (en ? "Yes" : "نعم") + '</button></div></div>';
    ov.querySelector("p").textContent = msg;
    document.body.appendChild(ov);
    function close() { ov.remove(); }
    ov.querySelector(".sb-conf-no").addEventListener("click", close);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    ov.querySelector(".sb-conf-yes").addEventListener("click", function () { close(); onYes(); });
  }

  // ===== المظهر (داكن/فاتح) لكل صفحات الموقع =====
  // الداكن هو الأساسي: أول فتح للموقع أو ريفرش يرجع داكن. الاختيار يبقى عند التنقل بين الصفحات داخل نفس التبويب.
  // الفاتح: قلب الألوان على كامل الصفحة (فلتر)، والصور ترجع لألوانها الأصلية، فكل الصفحات تبقى متناسقة.
  var THEME_KEY = "showbiz_theme";
  var reduceMotionT = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  function navKind() {
    try { var e = performance.getEntriesByType("navigation")[0]; return e ? e.type : "navigate"; } catch (x) { return "navigate"; }
  }
  function storedMode() {
    try { return sessionStorage.getItem(THEME_KEY) === "light" ? "light" : "dark"; } catch (x) { return "dark"; }
  }
  function themeNow() { return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function applyThemeMode(m) {
    document.documentElement.setAttribute("data-theme", m);
    try { sessionStorage.setItem(THEME_KEY, m); } catch (x) {}
    try { document.dispatchEvent(new Event("sbthemechange")); } catch (x) {}
  }
  (function initTheme() {
    var st = document.createElement("style");
    st.id = "sbTheme";
    st.textContent =
      'html[data-theme="light"]{filter:invert(1) hue-rotate(180deg);background:var(--sb-bg)}' +
      'html[data-theme="light"] img,html[data-theme="light"] video{filter:invert(1) hue-rotate(180deg)}' +
      '::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}' +
      ':root[data-vt="dark"]::view-transition-old(root){z-index:2}:root[data-vt="dark"]::view-transition-new(root){z-index:1}' +
      ':root[data-vt="light"]::view-transition-new(root){z-index:2}:root[data-vt="light"]::view-transition-old(root){z-index:1}';
    document.head.appendChild(st);
    applyThemeMode(navKind() === "reload" ? "dark" : storedMode());
  })();
  // انتقال المظهر: الفاتح يطلع من داخل زر الشمس وينتشر على الشاشة.
  // الداكن: الفاتح ينكمش من الأسفل إلى الأعلى ويدخل داخل زر القمر.
  function setTheme(next, fromEl) {
    var apply = function () { applyThemeMode(next); };
    var r = fromEl && fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : null;
    if (!document.startViewTransition || !r || reduceMotionT()) { apply(); return; }
    var root = document.documentElement;
    var W = window.innerWidth, H = window.innerHeight;
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
    var rtl = root.dir === "rtl" || document.dir === "rtl" || getComputedStyle(root).direction === "rtl";
    // الطبقة اللي تتحرك لازم تكون فوق: الانتشار للفاتح = الجديدة فوق، الانكماش للداكن = القديمة فوق
    root.setAttribute("data-vt", next);
    var vt = document.startViewTransition(apply);
    var cleanup = function () { root.removeAttribute("data-vt"); };
    vt.finished.then(cleanup, cleanup);
    vt.ready.then(function () {
      if (next === "light") {
        // الفاتح يطلع من داخل الشمس وينتشر على الشاشة
        root.animate(
          { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + R + "px at " + x + "px " + y + "px)"] },
          { duration: 600, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" });
      } else {
        // الداكن: الفاتح ينكمش من الجانب (يسار بالعربي، يمين بالإنجليزي) ويدخل داخل القمر
        // الانكماش دائري مثل الانتشار: من الشاشة كاملة لنقطة زر القمر
        root.animate(
          { clipPath: ["circle(" + R + "px at " + x + "px " + y + "px)", "circle(0px at " + x + "px " + y + "px)"] },
          { duration: 600, easing: "ease-in-out", pseudoElement: "::view-transition-old(root)" });
      }
    }).catch(function () {});
  }

  // هيكل تحميل (Skeleton) يُستخدم في صفحات الحساب والطلبات والعناوين وحذف الحساب والسلة
  (function initSkeleton() {
    var st = document.createElement("style");
    st.id = "sbSkel";
    st.textContent =
      ".sk-b{background:linear-gradient(90deg,var(--card2,var(--sb-card2)) 25%,var(--line,var(--sb-line)) 50%,var(--card2,var(--sb-card2)) 75%);background-size:200% 100%;animation:sbSk 1.3s linear infinite;border-radius:10px}" +
      ".sk-title{height:26px;width:55%;margin:6px 0 14px}" +
      ".sk-line{height:12px;width:35%;margin:14px 0 8px}" +
      ".sk-input{height:44px;width:100%;margin-bottom:6px}" +
      ".sk-row{height:84px;width:100%;margin-bottom:10px;border-radius:16px}" +
      ".sk-panel{border:1px solid var(--line,var(--sb-line));border-radius:16px;padding:14px;margin-bottom:12px;background:var(--card,var(--sb-card))}" +
      "@keyframes sbSk{from{background-position:200% 0}to{background-position:-200% 0}}" +
      "@media (prefers-reduced-motion:reduce){.sk-b{animation:none}}";
    document.head.appendChild(st);
  })();


  // ===== v42: أخطاء الحقول، وسهم النزول في القوائم الطويلة =====
  (function injectV42Css() {
    var css = ".fe{color:#ffb4bf;font-size:13px;line-height:1.6;margin-top:6px}" +
      ".bad{border-color:#ff6b7a !important;box-shadow:0 0 0 1px #ff6b7a}" +
      ".sc-hint{position:sticky;bottom:6px;display:flex;justify-content:center;height:0;overflow:visible;pointer-events:none;z-index:3}" +
      ".sc-hint button{pointer-events:auto;width:38px;height:38px;margin-top:-46px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:color-mix(in srgb, var(--sb-card) 92%, transparent);color:#fff;font-size:18px;line-height:1;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}" +
      ".sc-hint.off{display:none}" +
      "@media (prefers-color-scheme: light){.sc-hint button{background:rgba(255,255,255,.95);color:var(--sb-card2);border-color:rgba(0,0,0,.12)}}" +
      ".sc-hint.lt button{background:rgba(255,255,255,.95);color:var(--sb-card2);border-color:rgba(0,0,0,.12)}";
    try { var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); } catch (e) {}
  })();
  // يعرض خطأ تحت الحقل (أو تحت الحاوية) ويعلّم الحقل بالأحمر
  function setFieldErr(el, msg) {
    if (!el) return;
    var host = el.closest ? (el.closest(".fwrap") || el.parentNode) : el.parentNode;
    var e = host.querySelector(":scope > .fe");
    if (!msg) { if (e) e.remove(); el.classList.remove("bad"); return; }
    if (!e) { e = document.createElement("div"); e.className = "fe"; e.setAttribute("role", "alert"); host.appendChild(e); }
    e.textContent = msg;
    el.classList.add("bad");
  }
  function clearFieldErrs(root) {
    if (!root) return;
    root.querySelectorAll(".fe").forEach(function (x) { x.remove(); });
    root.querySelectorAll(".bad").forEach(function (x) { x.classList.remove("bad"); });
  }
  // ينقل المستخدم لأول حقل فيه خطأ
  function focusFirstErr(root) {
    var b = root && root.querySelector(".bad");
    if (!b) return false;
    b.scrollIntoView({ block: "center", behavior: "smooth" });
    setTimeout(function () { try { b.focus({ preventScroll: true }); } catch (e) {} }, 250);
    return true;
  }
  // سهم أسفل داخل قائمة قابلة للسكرول: يختفي إذا وصل المستخدم للآخر
  function scrollHint(sc, lightBtn) {
    if (!sc) return;
    var wrap = sc.querySelector(":scope > .sc-hint");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "sc-hint";
      wrap.innerHTML = '<button type="button" aria-label="' + "↓" + '">⌄</button>';
      sc.appendChild(wrap);
      wrap.querySelector("button").addEventListener("click", function () {
        sc.scrollTo({ top: sc.scrollHeight, behavior: "smooth" });
      });
      sc.addEventListener("scroll", function () { upd(); }, { passive: true });
    }
    if (lightBtn) wrap.classList.add("lt");
    function upd() {
      var more = sc.scrollHeight - sc.clientHeight - sc.scrollTop > 12;
      wrap.classList.toggle("off", !more);
    }
    setTimeout(upd, 0);
  }

  window.ShowbizCore = {
    setDockOn: setDockOn,
    setDockOffers: setDockOffers,
    setFooter: function (full) { buildFooter(!!full); },
    theme: themeNow,
    setTheme: setTheme,
    copyright: copyright,
    CONTACT: CONTACT,
    confirmDel: confirmDel,
    icon: icon,
    fillIcons: fillIcons,
    mountFooter: mountFooter,
    nextUrl: nextUrl,
    enforceLogin: enforceLogin,
    markLogin: markLogin,
    clearLogin: clearLogin,
    resetSiteChoices: resetSiteChoices,
    cachedAddresses: cachedAddresses,
    profileComplete: profileComplete,
    accountComplete: accountComplete,
    fetchAddresses: fetchAddresses,
    upsertAddress: upsertAddress,
    deleteAddress: deleteAddress,
    setFieldErr: setFieldErr, clearFieldErrs: clearFieldErrs, focusFirstErr: focusFirstErr, scrollHint: scrollHint
  };
})();

// الرجوع بزر المتصفح يعرض الصفحة من الذاكرة (بدون تحميل)، فتكتب اللغة القديمة من جديد.
// نعيد التحميل لما تكون الصفحة مستعادة من الذاكرة، عشان تقرأ اللغة الحالية من التخزين.
window.addEventListener("pageshow", function (e) { if (e.persisted) location.reload(); });
