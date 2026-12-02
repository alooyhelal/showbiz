/* أعلام الدول كصور PNG من مجلد flags/ (الملفات باسم رمز الدولة: bh, sa, om, ae, qa, kw, us).
   الاستخدام:
   ShowbizFlags.img("BH")          -> <img> جاهز للإدراج في HTML
   ShowbizFlags.attach(selectEl)   -> يعرض علم الدولة المختارة جنب القائمة ويحدّثه تلقائياً
   ShowbizFlags.len("BH")          -> عدد أرقام الجوال المسموح لكل دولة */
(function () {
  var NAMES = { BH: "البحرين", SA: "السعودية", AE: "الإمارات", KW: "الكويت", QA: "قطر", OM: "عُمان", US: "أمريكا" };
  var LEN = { BH: 8, SA: 9, AE: 9, KW: 8, QA: 8, OM: 8, US: 10 };
  var DIAL = { BH: "+973", SA: "+966", AE: "+971", KW: "+965", QA: "+974", OM: "+968", US: "+1" };

  function has(code) { return !!NAMES[code]; }
  function uri(code) {
    if (!has(code)) return "";
    return "flags/" + code.toLowerCase() + ".png";
  }
  function img(code, cls) {
    if (!has(code)) return "";
    return '<img class="' + (cls || "cflag") + '" src="' + uri(code) + '" alt="' + NAMES[code] + '" width="24" height="18">';
  }
  // علم جنب قائمة منسدلة: يعرض علم الخيار المختار ويتحدث عند التغيير
  function attach(sel) {
    if (!sel) return;
    if (sel.dataset.flagAttached) { if (sel._fUpd) sel._fUpd(); return; }
    sel.dataset.flagAttached = "1";
    var wrap = document.createElement("span");
    wrap.className = "fsel-wrap";
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    var fl = document.createElement("img");
    fl.className = "fsel-flag";
    fl.alt = "";
    fl.width = 24; fl.height = 18;
    wrap.appendChild(fl);
    var update = function () {
      var v = sel.value;
      var code = Object.keys(DIAL).find(function (c) { return DIAL[c] === v; }) || (has(v) ? v : "");
      fl.src = code ? uri(code) : "";
      fl.style.display = code ? "" : "none";
    };
    sel.addEventListener("change", update);
    sel._fUpd = update;
    update();
    setTimeout(update, 0);
  }
  var css = ".fsel-wrap{position:relative;display:block;min-width:0}" +
    ".fsel-wrap select{padding-inline-start:44px !important}" +
    ".fsel-flag{position:absolute;top:50%;transform:translateY(-50%);inset-inline-start:12px;width:24px;height:18px;border-radius:2px;object-fit:cover;pointer-events:none;box-shadow:0 0 0 1px rgba(0,0,0,.15)}" +
    ".cflag{width:24px;height:18px;border-radius:2px;object-fit:cover;vertical-align:middle;box-shadow:0 0 0 1px rgba(0,0,0,.15)}";
  try { var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); } catch (e) {}
  window.ShowbizFlags = { img: img, uri: uri, attach: attach, len: function (c) { return LEN[c] || 8; }, dial: function (c) { return DIAL[c] || ""; }, names: NAMES, LEN: LEN, DIAL: DIAL };
})();
