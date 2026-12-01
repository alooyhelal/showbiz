/* نافذة تسجيل الدخول فوق الصفحة الحالية (بدون صفحة مستقلة).
   الاستخدام: ShowbizAuth.open({ sb, lang: "ar" | "en", onDone: function () {} })
   sb = عميل Supabase الموجود في الصفحة. */
(function () {
  var T = {
    ar: { title: "تسجيل الدخول", email: "البريد الإلكتروني", pass: "كلمة المرور", forgot: "نسيت كلمة المرور؟",
          submit: "دخول", loading: "جاري الدخول...", or: "أو تابع باستخدام", google: "المتابعة بحساب Google",
          close: "إغلاق", emailBad: "البريد الإلكتروني غير صحيح", passReq: "اكتب كلمة المرور",
          loginFail: "البريد أو كلمة المرور غير صحيحة", rate: "محاولات كثيرة، انتظر قليلاً", generic: "صار خطأ، حاول مرة ثانية" },
    en: { title: "Sign in", email: "Email", pass: "Password", forgot: "Forgot password?",
          submit: "Sign in", loading: "Signing in...", or: "Or continue with", google: "Continue with Google",
          close: "Close", emailBad: "Invalid email address", passReq: "Enter your password",
          loginFail: "Invalid email or password", rate: "Too many attempts, please wait", generic: "Something went wrong, try again" }
  };
  var CSS = "" +
    ".sba-ov{position:fixed;inset:0;background:rgba(5,10,20,.7);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;}" +
    ".sba-card{position:relative;width:100%;max-width:400px;background:#162033;border:1px solid #2c3b5a;border-radius:22px;padding:26px 22px 24px;color:#eef2f7;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.45);max-height:92vh;overflow:auto;}" +
    ".sba-x{position:absolute;top:12px;inset-inline-end:12px;width:36px;height:36px;border:0;border-radius:10px;background:transparent;color:#9aa7bd;font-size:24px;line-height:1;cursor:pointer;}" +
    ".sba-x:hover{background:#1d2a44;}" +
    ".sba-card h2{margin:4px 0 16px;font-size:22px;}" +
    ".sba-card label{display:block;font-size:13px;font-weight:600;color:#9aa7bd;margin:12px 0 6px;}" +
    ".sba-card input{width:100%;padding:13px;border:1px solid #2c3b5a;border-radius:12px;background:#1d2a44;color:#eef2f7;font-size:15px;font-family:inherit;}" +
    ".sba-card input:focus{outline:2px solid #f59e4b;}" +
    ".sba-card input.bad{border-color:#ffb4bf;}" +
    ".sba-ferr{color:#ffb4bf;font-size:13px;margin-top:6px;}" +
    ".sba-msg{margin-top:12px;font-size:14px;border-radius:10px;padding:9px 10px;background:#3b1620;border:1px solid #7a2b3b;color:#ffb4bf;text-align:center;}" +
    ".sba-link{display:inline-block;margin-top:10px;color:#f59e4b;font-weight:700;font-size:14px;text-decoration:none;}" +
    ".sba-btn{display:block;width:100%;margin-top:16px;padding:14px;border:0;border-radius:12px;background:#f59e4b;color:#111;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit;}" +
    ".sba-btn:disabled{opacity:.6;cursor:wait;}" +
    ".sba-div{display:flex;align-items:center;gap:12px;color:#9aa7bd;font-size:13px;margin:20px 0 14px;}" +
    ".sba-div::before,.sba-div::after{content:'';flex:1;height:1px;background:#2c3b5a;}" +
    ".sba-g{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;padding:13px;background:#ffffff;color:#1f1f1f;border:1px solid #dadce0;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit;}" +
    ".sba-g:hover{background:#f8f9fa;}";

  var styleInjected = false;
  function injectStyle() {
    if (styleInjected) return;
    styleInjected = true;
    var s = document.createElement("style");
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function esc(s) { return String(s || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || "").trim()); }

  function errMsg(e, t) {
    var m = String((e && e.message) || e || "");
    if (/invalid login/i.test(m)) return t.loginFail;
    if (/rate|too many|seconds/i.test(m)) return t.rate;
    return t.generic;
  }

  var EYE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';

  function open(opts) {
    opts = opts || {};
    var sb = opts.sb;
    var lang = opts.lang === "en" ? "en" : "ar";
    var t = T[lang];
    injectStyle();
    close();

    var ov = document.createElement("div");
    ov.className = "sba-ov";
    ov.id = "sbAuth";
    ov.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    ov.innerHTML =
      '<div class="sba-card" role="dialog" aria-modal="true">' +
        '<button type="button" class="sba-x" aria-label="' + t.close + '">×</button>' +
        '<h2>' + t.title + '</h2>' +
        '<form id="sbaForm" novalidate>' +
          '<label for="sbaEmail">' + t.email + '</label>' +
          '<input id="sbaEmail" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com">' +
          '<div class="sba-ferr" id="sbaEmailErr" hidden></div>' +
          '<label for="sbaPass">' + t.pass + '</label>' +
          '<div style="position:relative">' +
            '<input id="sbaPass" type="password" dir="ltr" autocomplete="current-password" placeholder="••••••••" style="padding-inline-end:46px">' +
            '<button type="button" id="sbaEye" aria-label="' + t.pass + '" style="position:absolute;top:0;bottom:0;inset-inline-end:0;width:46px;border:0;background:transparent;color:#9aa7bd;cursor:pointer;display:flex;align-items:center;justify-content:center;">' + EYE + '</button>' +
          '</div>' +
          '<div class="sba-ferr" id="sbaPassErr" hidden></div>' +
          '<div><a class="sba-link" href="forgot.html">' + t.forgot + '</a></div>' +
          '<div class="sba-msg" id="sbaMsg" hidden></div>' +
          '<button type="submit" class="sba-btn" id="sbaSubmit">' + t.submit + '</button>' +
        '</form>' +
        '<div class="sba-div">' + t.or + '</div>' +
        '<button type="button" class="sba-g" id="sbaGoogle">' +
          '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.95 4 4 12.95 4 24s8.95 20 20 20 20-8.95 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36 26.7 37 24 37c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C41 35.6 44 30.2 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>' +
          '<span>' + t.google + '</span>' +
        '</button>' +
      '</div>';
    document.body.appendChild(ov);

    var $ = function (id) { return document.getElementById(id); };
    var busy = false;
    function showMsg(m) { var el = $("sbaMsg"); el.textContent = m || ""; el.hidden = !m; }
    function showErr(id, m) { var el = $(id + "Err"); el.textContent = m || ""; el.hidden = !m; $(id).classList.toggle("bad", !!m); }

    ov.querySelector(".sba-x").addEventListener("click", close);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    document.addEventListener("keydown", onKey);
    function onKey(e) { if (e.key === "Escape") close(); }
    $("sbaEye").addEventListener("click", function () {
      var i = $("sbaPass");
      i.type = i.type === "password" ? "text" : "password";
    });

    $("sbaForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      if (busy) return;
      var email = $("sbaEmail").value.trim();
      var pass = $("sbaPass").value;
      showErr("sbaEmail", ""); showErr("sbaPass", ""); showMsg("");
      if (!isEmail(email)) return showErr("sbaEmail", t.emailBad);
      if (!pass) return showErr("sbaPass", t.passReq);
      busy = true;
      $("sbaSubmit").disabled = true; $("sbaSubmit").textContent = t.loading;
      try {
        var r = await sb.auth.signInWithPassword({ email: email, password: pass });
        if (r.error) {
          if (/invalid login/i.test(String(r.error.message || ""))) { showErr("sbaPass", t.loginFail); }
          else showMsg(errMsg(r.error, t));
          return;
        }
        finish();
      } catch (err) {
        showMsg(errMsg(err, t));
      } finally {
        busy = false;
        $("sbaSubmit").disabled = false; $("sbaSubmit").textContent = t.submit;
      }
    });

    $("sbaGoogle").addEventListener("click", async function () {
      showMsg("");
      try {
        // نرجع لنفس الصفحة اللي فيها الزبون، والجلسة تنحفظ وتكمل من مكانه
        var r = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.href } });
        if (r.error) showMsg(errMsg(r.error, t));
      } catch (err) { showMsg(errMsg(err, t)); }
    });

    function finish() {
      close();
      if (typeof opts.onDone === "function") opts.onDone();
    }
    function close() {
      var old = document.getElementById("sbAuth");
      if (old) old.remove();
      document.removeEventListener("keydown", onKey);
    }
  }

  function close() {
    var old = document.getElementById("sbAuth");
    if (old) old.remove();
  }

  window.ShowbizAuth = { open: open, close: close };
})();
