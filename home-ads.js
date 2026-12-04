/* إعلانات الصفحة الرئيسية (مجموعات صور بين الأقسام)
   - تنحفظ في جدول settings بالمفتاح home_ads: { groups: [ { count, images: [ { url, link } ] } ] }
   - الترتيب في الصفحة: الخصومات ثم المجموعة 1، وبعدها كل قسمين تجي المجموعة التالية، وتتكرر من الأول
   - الصورة الفاضية تظهر بصورة مرقمة مؤقتة لين تنحط صورة من لوحة التحكم */
(function () {
  var KEY = "home_ads";
  var COUNTS = [4, 2, 3];

  function blankGroup(count) {
    var images = [];
    for (var i = 0; i < count; i++) images.push({ url: "", link: "" });
    return { count: count, images: images };
  }
  function defaults() {
    return { groups: COUNTS.map(blankGroup) };
  }
  var httpsOnly = function (u) {
    var s = String(u || "").trim();
    return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : "";
  };
  // ينظف القيمة اللي جت من القاعدة: عدد الصور 2 أو 3 أو 4، والروابط https فقط
  function clean(value) {
    var src = value && Array.isArray(value.groups) && value.groups.length ? value.groups : defaults().groups;
    return {
      groups: src.map(function (g) {
        var count = COUNTS.indexOf(Number(g && g.count)) >= 0 ? Number(g.count) : 4;
        var imgs = Array.isArray(g && g.images) ? g.images : [];
        var out = blankGroup(count);
        out.images = out.images.map(function (b, i) {
          var im = imgs[i] || {};
          return { url: httpsOnly(im.url), link: httpsOnly(im.link) };
        });
        return out;
      })
    };
  }
  // صورة مؤقتة مرقمة: "تصنيف 1 · صورة 2"
  var TONES = ["#1d2a44", "#22314f", "#1a2540", "#26365a"];
  function placeholder(groupNo, imgNo, lang) {
    var en = lang === "en";
    var bg = TONES[(groupNo + imgNo) % TONES.length];
    var t1 = en ? "Group " + groupNo : "تصنيف " + groupNo;
    var t2 = en ? "Image " + imgNo : "صورة " + imgNo;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">' +
      '<rect width="400" height="400" fill="' + bg + '"/>' +
      '<rect x="12" y="12" width="376" height="376" rx="12" fill="none" stroke="#eef2f7" stroke-opacity=".12" stroke-dasharray="8 8"/>' +
      '<text x="200" y="210" text-anchor="middle" font-family="IBM Plex Sans Arabic,IBM Plex Sans,system-ui,sans-serif" font-size="120" font-weight="600" fill="#f59e4b">' + imgNo + "</text>" +
      '<text x="200" y="270" text-anchor="middle" font-family="IBM Plex Sans Arabic,IBM Plex Sans,system-ui,sans-serif" font-size="26" fill="#98a3b6">' + t1 + " · " + t2 + "</text></svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  async function load(sb) {
    try {
      var r = await sb.from("settings").select("value").eq("key", KEY).maybeSingle();
      if (r.error) throw r.error;
      return clean(r.data && r.data.value);
    } catch (e) {
      console.warn("home_ads:", e && e.message || e);
      return defaults();
    }
  }
  async function save(sb, value) {
    var v = clean(value);
    var r = await sb.from("settings").upsert({ key: KEY, value: v, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (r.error) throw r.error;
    return v;
  }
  window.ShowbizHomeAds = { KEY: KEY, COUNTS: COUNTS, defaults: defaults, blankGroup: blankGroup, clean: clean, placeholder: placeholder, load: load, save: save, httpsOnly: httpsOnly };
})();
