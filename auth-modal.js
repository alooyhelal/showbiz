/* نافذة الدخول والتسجيل فوق الصفحة الحالية (بدون صفحة مستقلة).
   الاستخدام: ShowbizAuth.open({ sb, lang: "ar" | "en", onDone: function () {} })
   sb = عميل Supabase الموجود في الصفحة. */
(function () {
  var T = {
    ar: {
      signin: "تسجيل الدخول", signup: "إنشاء حساب", forgot: "استعادة كلمة المرور",
      email: "البريد الإلكتروني", pass: "كلمة المرور", pass2: "تأكيد كلمة المرور",
      back: "رجوع", submit: "دخول", create: "إنشاء الحساب", sendCode: "إرسال رمز التحقق",
      verify: "تحقق", sendReset: "إرسال رابط الاستعادة", loading: "جاري التنفيذ...",
      or: "أو تابع باستخدام", google: "المتابعة بحساب Google", forgotLink: "نسيت كلمة المرور؟",
      noAcc: "ما عندك حساب؟", signupNow: "سجّل الآن", haveAcc: "عندك حساب؟", signinNow: "سجّل دخول",
      sentTo: "تم إرسال الرمز إلى:", change: "تغيير", resend: "إعادة إرسال الرمز",
      phoneLabel: "رقم الجوال", phoneBad: "اكتب رقم جوال صحيح", enterCode: "اكتب الرمز المكون من 6 أرقام",
      firstName: "الاسم الأول", lastName: "اسم العائلة", namesReq: "هذا الحقل مطلوب",
      passWeak: "٨ أحرف على الأقل، مع حرف كبير وصغير ورقم ورمز", passMismatch: "كلمتا المرور غير متطابقتين",
      forgotSent: "أرسلنا رابط الاستعادة إلى بريدك. افتح الرسالة واتبع الرابط.", notRegistered: "هذا البريد غير مسجّل.",
      close: "إغلاق", emailBad: "البريد الإلكتروني غير صحيح", passReq: "اكتب كلمة المرور",
      loginFail: "البريد أو كلمة المرور غير صحيحة", rate: "محاولات كثيرة، انتظر قليلاً",
      generic: "صار خطأ، حاول مرة ثانية", codeWrong: "الرمز غير صحيح أو منتهي",
      cancelAsk: "هل تبي تلغي إنشاء الحساب؟ ما راح يتسجل شي.", cancelYes: "نعم، ألغِ", cancelNo: "لا، أكمل"
    },
    en: {
      signin: "Sign in", signup: "Create account", forgot: "Reset password",
      email: "Email", pass: "Password", pass2: "Confirm password",
      back: "Back", submit: "Sign in", create: "Create account", sendCode: "Send verification code",
      verify: "Verify", sendReset: "Send reset link", loading: "Please wait...",
      or: "Or continue with", google: "Continue with Google", forgotLink: "Forgot password?",
      noAcc: "Don't have an account?", signupNow: "Sign up", haveAcc: "Already have an account?", signinNow: "Sign in",
      sentTo: "Code sent to:", change: "Change", resend: "Resend code",
      phoneLabel: "Mobile number", phoneBad: "Enter a valid mobile number", enterCode: "Enter the 6-digit code",
      firstName: "First name", lastName: "Last name", namesReq: "Required",
      passWeak: "8+ characters, with upper and lower case, a number and a symbol", passMismatch: "Passwords do not match",
      forgotSent: "We sent a reset link to your email. Open it and follow the link.", notRegistered: "This email is not registered.",
      close: "Close", emailBad: "Invalid email address", passReq: "Enter your password",
      loginFail: "Invalid email or password", rate: "Too many attempts, please wait",
      generic: "Something went wrong, try again", codeWrong: "Wrong or expired code",
      cancelAsk: "Cancel account creation? Nothing will be saved.", cancelYes: "Yes, cancel", cancelNo: "No, continue"
    }
  };
  var DIAL = [
    { c: "+973", ar: "البحرين", en: "Bahrain" }, { c: "+966", ar: "السعودية", en: "Saudi Arabia" },
    { c: "+971", ar: "الإمارات", en: "UAE" }, { c: "+965", ar: "الكويت", en: "Kuwait" },
    { c: "+974", ar: "قطر", en: "Qatar" }, { c: "+968", ar: "عُمان", en: "Oman" },
    { c: "+962", ar: "الأردن", en: "Jordan" }, { c: "+20", ar: "مصر", en: "Egypt" },
    { c: "+1", ar: "أمريكا", en: "USA" }, { c: "+44", ar: "بريطانيا", en: "UK" }
  ];
  var REQUIRE_PHONE = true;
  var COOL_MS = 180000;

  var CSS =
    ".sba-ov{position:fixed;inset:0;background:rgba(5,10,20,.72);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;}" +
    ".sba-card{position:relative;width:100%;max-width:400px;max-height:92vh;overflow:auto;background:#162033;border:1px solid #2c3b5a;border-radius:22px;padding:26px 22px 24px;color:#eef2f7;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.45);}" +
    ".sba-x{position:absolute;top:12px;inset-inline-end:12px;width:36px;height:36px;border:0;border-radius:10px;background:transparent;color:#9aa7bd;font-size:24px;line-height:1;cursor:pointer;}" +
    ".sba-x:hover{background:#1d2a44;}" +
    ".sba-card h2{margin:4px 0 16px;font-size:22px;}" +
    ".sba-card label{display:block;font-size:13px;font-weight:600;color:#9aa7bd;margin:12px 0 6px;}" +
    ".sba-card input,.sba-card select{width:100%;padding:13px;border:1px solid #2c3b5a;border-radius:12px;background:#1d2a44;color:#eef2f7;font-size:15px;font-family:inherit;}" +
    ".sba-card input:focus,.sba-card select:focus{outline:2px solid #f59e4b;}" +
    ".sba-card input:disabled{opacity:.6;}" +
    ".sba-card input.bad{border-color:#ffb4bf;}" +
    ".sba-pw{position:relative;}" +
    ".sba-pw input{padding-right:46px;padding-left:14px;}" +
    ".sba-eye{position:absolute;top:0;bottom:0;right:0;width:46px;border:0;background:transparent;color:#9aa7bd;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;}" +
    ".sba-ov[dir=rtl] .sba-pw input{padding-right:14px;padding-left:46px;}" +
    ".sba-ov[dir=rtl] .sba-eye{right:auto;left:0;}" +
    ".sba-ferr{color:#ffb4bf;font-size:13px;margin-top:6px;}" +
    ".sba-msg{margin-top:12px;font-size:14px;border-radius:10px;padding:9px 10px;background:#3b1620;border:1px solid #7a2b3b;color:#ffb4bf;text-align:center;line-height:1.6;}" +
    ".sba-ok{background:#143323;border-color:#2b6b4a;color:#b8f2d0;}" +
    ".sba-link{display:inline-block;margin-top:10px;background:none;border:0;padding:4px 2px;color:#f59e4b;font-weight:700;font-size:14px;cursor:pointer;font-family:inherit;text-decoration:underline;text-underline-offset:3px;}" +
    ".sba-link:disabled{opacity:.5;cursor:default;text-decoration:none;}" +
    ".sba-row{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;}" +
    ".sba-btn{display:block;width:100%;margin-top:16px;padding:14px;border:0;border-radius:12px;background:#f59e4b;color:#111;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit;}" +
    ".sba-btn:disabled{opacity:.6;cursor:wait;}" +
    ".sba-div{display:flex;align-items:center;gap:12px;color:#9aa7bd;font-size:13px;margin:20px 0 14px;}" +
    ".sba-div::before,.sba-div::after{content:'';flex:1;height:1px;background:#2c3b5a;}" +
    ".sba-g{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;padding:13px;background:#ffffff;color:#1f1f1f;border:1px solid #dadce0;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit;}" +
    ".sba-g:hover{background:#f8f9fa;}" +
    ".sba-g:disabled{opacity:.6;cursor:wait;}" +
    ".sba-switch{text-align:center;margin-top:18px;font-size:14px;color:#9aa7bd;}" +
    ".sba-codes{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;direction:ltr;margin-top:12px;}" +
    ".sba-codes input{text-align:center;font-size:20px;font-weight:700;padding:12px 0;}" +
    ".sba-phone{display:grid;grid-template-columns:130px 1fr;gap:8px;direction:ltr;}" +
    ".sba-sub{color:#9aa7bd;font-size:14px;line-height:1.7;margin:8px 0 0;}" +
    ".sba-addr{direction:ltr;text-align:start;font-weight:700;}" +
    ".sba-done{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px;padding:12px 14px;border:1px solid #2b6b4a;background:#143323;border-radius:12px;color:#b8f2d0;font-size:14px;}" +
    ".sba-done span{direction:ltr;text-align:start;overflow-wrap:anywhere;}" +
    ".sba-sec{margin-top:18px;padding-top:4px;border-top:1px solid #2c3b5a;}";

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
  function digitsOnly(s) { return String(s || "").replace(/\D/g, ""); }
  function pwChecks(p) { return [/[A-Z]/.test(p), /\d/.test(p), /[a-z]/.test(p), /[^A-Za-z0-9]/.test(p)]; }
  function pwStrong(p) { return p.length >= 8 && pwChecks(p).every(Boolean); }
  var EYE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var GOOGLE = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.95 4 4 12.95 4 24s8.95 20 20 20 20-8.95 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36 26.7 37 24 37c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C41 35.6 44 30.2 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  var card = null, S = null, opts = null, t = null;

  function errMsg(e) {
    var m = String((e && e.message) || e || "");
    if (/invalid login/i.test(m)) return t.loginFail;
    if (/rate|too many|seconds/i.test(m)) return t.rate;
    return t.generic;
  }
  function eyeBtn(id) {
    return '<button type="button" class="sba-eye" data-act="eye" data-t="' + id + '" aria-label="' + t.pass + '">' + EYE + '</button>';
  }
  function msgHTML() { return S.msg ? '<div class="sba-msg ' + (S.msgOk ? "sba-ok" : "") + '">' + esc(S.msg) + '</div>' : ""; }
  function ferr(id) { return S.err[id] ? '<div class="sba-ferr">' + esc(S.err[id]) + '</div>' : ""; }
  function bad(id) { return S.err[id] ? " bad" : ""; }
  function cooldownLeft() { return Math.max(0, Math.ceil((S.cool - Date.now()) / 1000)); }
  function googleBlock() {
    return '<div class="sba-div">' + t.or + '</div>' +
      '<button type="button" class="sba-g" data-act="google"' + (S.busy ? " disabled" : "") + '>' + GOOGLE + '<span>' + t.google + '</span></button>';
  }
  function codeBoxes(p) {
    var boxes = "";
    for (var i = 0; i < 6; i++) boxes += '<input class="obox" inputmode="numeric" autocomplete="one-time-code" data-otp="' + p + '" data-i="' + i + '" aria-label="' + (i + 1) + '">';
    return '<div class="sba-codes">' + boxes + '</div>';
  }
  function doneRow(label, value, what) {
    return '<div class="sba-done"><div>' + label + ' ✓<br><span>' + esc(value) + '</span></div>' +
      '<button type="button" class="sba-link" data-act="change-' + what + '"' + (S.busy ? " disabled" : "") + '>' + t.change + '</button></div>';
  }

  function viewSignin() {
    return '<h2>' + t.signin + '</h2>' +
      '<form id="sbaForm" novalidate>' +
        '<label for="sbaEmail">' + t.email + '</label>' +
        '<input id="sbaEmail" class="' + bad("email").trim() + '" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" value="' + esc(S.email) + '">' + ferr("email") +
        '<label for="sbaPass">' + t.pass + '</label>' +
        '<div class="sba-pw"><input id="sbaPass" class="' + bad("pass").trim() + '" type="password" dir="ltr" autocomplete="current-password" placeholder="••••••••">' + eyeBtn("sbaPass") + '</div>' + ferr("pass") +
        '<div><button type="button" class="sba-link" data-act="mode" data-m="forgot">' + t.forgotLink + '</button></div>' +
        msgHTML() +
        '<button type="submit" class="sba-btn"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.submit) + '</button>' +
      '</form>' +
      googleBlock() +
      '<div class="sba-switch">' + t.noAcc + ' <button type="button" class="sba-link" data-act="mode" data-m="signup">' + t.signupNow + '</button></div>';
  }

  function viewForgot() {
    return '<h2>' + t.forgot + '</h2>' +
      (S.msgOk ? msgHTML() :
        '<label for="sbaEmail">' + t.email + '</label>' +
        '<input id="sbaEmail" class="' + bad("email").trim() + '" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" value="' + esc(S.email) + '">' + ferr("email") +
        msgHTML() +
        '<button type="button" class="sba-btn" data-act="forgot-send"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.sendReset) + '</button>') +
      '<div class="sba-switch"><button type="button" class="sba-link" data-act="mode" data-m="signin">' + t.back + '</button></div>';
  }

  // التسجيل: كل الأقسام تحت بعض. القسم يتقفل بعد التحقق ويفتح اللي بعده
  function viewSignup() {
    var h = '<div class="sba-row"><button type="button" class="sba-link" data-act="back-signin">' + t.back + '</button></div>' +
      '<h2>' + t.signup + '</h2>';

    // 1) الإيميل
    if (S.emailVerified) {
      h += doneRow(t.email, S.email, "email");
    } else {
      h += '<label for="sbaEmail">' + t.email + '</label>' +
        '<input id="sbaEmail" class="' + bad("email").trim() + '" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" value="' + esc(S.email) + '"' + (S.emailSent ? " disabled" : "") + '>' + ferr("email");
      if (S.emailSent) {
        var left = cooldownLeft();
        h += '<p class="sba-sub">' + t.sentTo + ' <span class="sba-addr">' + esc(S.email) + '</span></p>' +
          codeBoxes("email") + ferr("code");
      }
      h += msgHTML() +
        (S.emailSent
          ? '<button type="button" class="sba-btn" data-act="verify-email"' + (S.busy ? " disabled" : "") + '>' + t.verify + '</button>' +
            '<div class="sba-row" style="margin-top:6px"><button type="button" class="sba-link" data-act="resend-email"' + (cooldownLeft() ? " disabled" : "") + '>' + t.resend + (cooldownLeft() ? " (" + cooldownLeft() + "s)" : "") + '</button>' +
            '<button type="button" class="sba-link" data-act="change-email">' + t.change + '</button></div>'
          : '<button type="button" class="sba-btn" data-act="send-email-code"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.sendCode) + '</button>');
    }

    // 2) الجوال
    if (S.emailVerified && REQUIRE_PHONE) {
      h += '<div class="sba-sec">';
      if (S.phoneVerified) {
        h += doneRow(t.phoneLabel, S.phone, "phone");
      } else {
        var opt = DIAL.map(function (d) { return '<option value="' + d.c + '"' + (d.c === S.dial ? " selected" : "") + '>' + (S.lang === "en" ? d.en : d.ar) + ' ' + d.c + '</option>'; }).join("");
        h += '<label>' + t.phoneLabel + '</label>' +
          '<div class="sba-phone"><select id="sbaDial" dir="ltr"' + (S.phoneSent ? " disabled" : "") + '>' + opt + '</select>' +
          '<input id="sbaPhone" class="' + bad("phone").trim() + '" type="tel" dir="ltr" inputmode="numeric" placeholder="3xxxxxxx" value="' + esc(S.phoneNum) + '"' + (S.phoneSent ? " disabled" : "") + '></div>' + ferr("phone");
        if (S.phoneSent) {
          h += '<p class="sba-sub">' + t.sentTo + ' <span class="sba-addr">' + esc(S.phone) + '</span></p>' + codeBoxes("sms") + ferr("smsCode");
        }
        h += msgHTML() +
          (S.phoneSent
            ? '<button type="button" class="sba-btn" data-act="verify-phone"' + (S.busy ? " disabled" : "") + '>' + t.verify + '</button>' +
              '<div class="sba-row" style="margin-top:6px"><button type="button" class="sba-link" data-act="resend-phone"' + (cooldownLeft() ? " disabled" : "") + '>' + t.resend + (cooldownLeft() ? " (" + cooldownLeft() + "s)" : "") + '</button>' +
              '<button type="button" class="sba-link" data-act="change-phone">' + t.change + '</button></div>'
            : '<button type="button" class="sba-btn" data-act="send-phone"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.sendCode) + '</button>');
      }
      h += '</div>';
    }

    // 3) الاسم وكلمة المرور (يفتح بعد الجوال، أو بعد الإيميل إذا الجوال غير مطلوب)
    if (S.emailVerified && (S.phoneVerified || !REQUIRE_PHONE)) {
      h += '<div class="sba-sec">' +
        '<label for="sbaFirst">' + t.firstName + '</label><input id="sbaFirst" class="' + bad("first").trim() + '" autocomplete="given-name" value="' + esc(S.first) + '">' + ferr("first") +
        '<label for="sbaLast">' + t.lastName + '</label><input id="sbaLast" class="' + bad("last").trim() + '" autocomplete="family-name" value="' + esc(S.last) + '">' + ferr("last") +
        '<label for="sbaPass">' + t.pass + '</label><div class="sba-pw"><input id="sbaPass" class="' + bad("pass").trim() + '" type="password" dir="ltr" autocomplete="new-password" placeholder="••••••••">' + eyeBtn("sbaPass") + '</div>' + ferr("pass") +
        '<label for="sbaPass2">' + t.pass2 + '</label><div class="sba-pw"><input id="sbaPass2" class="' + bad("pass2").trim() + '" type="password" dir="ltr" autocomplete="new-password" placeholder="••••••••">' + eyeBtn("sbaPass2") + '</div>' + ferr("pass2") +
        msgHTML() +
        '<button type="button" class="sba-btn" data-act="create"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.create) + '</button>' +
        '</div>';
    }

    if (!S.emailSent && !S.emailVerified) {
      h += googleBlock() +
        '<div class="sba-switch">' + t.haveAcc + ' <button type="button" class="sba-link" data-act="mode" data-m="signin">' + t.signinNow + '</button></div>';
    }
    return h;
  }

  function progressed() { return S && S.mode === "signup" && (S.emailSent || S.emailVerified); }

  function render() {
    var body;
    if (S.confirmCancel) {
      body = '<h2>' + t.signup + '</h2><div class="sba-msg">' + t.cancelAsk + '</div>' +
        '<button type="button" class="sba-btn" data-act="cancel-yes">' + t.cancelYes + '</button>' +
        '<button type="button" class="sba-btn" style="background:#1d2a44;color:#eef2f7" data-act="cancel-no">' + t.cancelNo + '</button>';
    } else if (S.mode === "signin") body = viewSignin();
    else if (S.mode === "forgot") body = viewForgot();
    else body = viewSignup();
    card.innerHTML = '<button type="button" class="sba-x" data-act="close" aria-label="' + t.close + '">×</button>' + body;
    if (S.focus) { focusBox(S.focus, 0); S.focus = null; }
  }

  function focusBox(p, i) {
    setTimeout(function () { var el = card.querySelector('[data-otp="' + p + '"][data-i="' + i + '"]'); if (el) el.focus(); }, 0);
  }
  function getCode(p) { return Array.prototype.map.call(card.querySelectorAll('[data-otp="' + p + '"]'), function (x) { return x.value; }).join(""); }
  function clearCode(p) { card.querySelectorAll('[data-otp="' + p + '"]').forEach(function (x) { x.value = ""; }); }
  function setMode(m) {
    S.mode = m; S.msg = ""; S.msgOk = false; S.err = {}; S.busy = false; S.confirmCancel = false;
    if (m === "signup") {
      S.emailSent = false; S.emailVerified = false; S.phoneSent = false; S.phoneVerified = false; S.cool = 0;
    }
    render();
  }
  function fail(e) { S.busy = false; S.msg = errMsg(e); S.msgOk = false; render(); }
  function fromInput(id) { var el = card.querySelector("#" + id); return el ? el.value : null; }

  async function sendEmailCode() {
    S.err = {};
    var v = fromInput("sbaEmail"); if (v !== null) S.email = v.trim();
    if (!isEmail(S.email)) { S.err.email = t.emailBad; return render(); }
    S.busy = true; render();
    try {
      var r = await opts.sb.auth.signInWithOtp({ email: S.email, options: { shouldCreateUser: true } });
      if (r.error) return fail(r.error);
      S.busy = false; S.emailSent = true; S.cool = Date.now() + COOL_MS; S.msg = ""; S.focus = "email"; render();
    } catch (e) { fail(e); }
  }

  async function verifyEmail() {
    var code = getCode("email");
    if (!/^\d{6}$/.test(code)) { S.err = { code: t.enterCode }; return render(); }
    S.busy = true; render();
    try {
      var r = await opts.sb.auth.verifyOtp({ email: S.email, token: code, type: "email" });
      if (r.error) r = await opts.sb.auth.verifyOtp({ email: S.email, token: code, type: "magiclink" });
      if (r.error) { clearCode("email"); S.busy = false; S.err = { code: t.codeWrong }; S.focus = "email"; return render(); }
      S.busy = false; S.emailVerified = true; S.err = {}; S.msg = ""; render();
    } catch (e) { fail(e); }
  }

  async function changeEmail() {
    S.busy = true; render();
    try { await opts.sb.auth.signOut(); } catch (e) {}
    S.busy = false; S.emailSent = false; S.emailVerified = false; S.phoneSent = false; S.phoneVerified = false; S.cool = 0; S.err = {}; S.msg = "";
    render();
  }

  async function sendPhoneCode() {
    S.err = {};
    var v = fromInput("sbaPhone"); if (v !== null) S.phoneNum = digitsOnly(v);
    var d = fromInput("sbaDial"); if (d !== null) S.dial = d;
    if (S.phoneNum.length < 7 || S.phoneNum.length > 12) { S.err.phone = t.phoneBad; return render(); }
    S.phone = S.dial + S.phoneNum;
    S.busy = true; render();
    try {
      var r = await opts.sb.auth.updateUser({ phone: S.phone });
      if (r.error) return fail(r.error);
      S.busy = false; S.phoneSent = true; S.cool = Date.now() + COOL_MS; S.msg = ""; S.focus = "sms"; render();
    } catch (e) { fail(e); }
  }

  async function verifyPhone() {
    var code = getCode("sms");
    if (!/^\d{6}$/.test(code)) { S.err = { smsCode: t.enterCode }; return render(); }
    S.busy = true; render();
    try {
      var r = await opts.sb.auth.verifyOtp({ phone: S.phone, token: code, type: "phone_change" });
      if (r.error) { clearCode("sms"); S.busy = false; S.err = { smsCode: t.codeWrong }; S.focus = "sms"; return render(); }
      S.busy = false; S.phoneVerified = true; S.err = {}; S.msg = ""; render();
    } catch (e) { fail(e); }
  }

  function changePhone() {
    S.phoneSent = false; S.phoneVerified = false; S.err = {}; S.msg = ""; S.cool = 0;
    render();
  }

  async function createAccount() {
    S.err = {};
    S.first = (fromInput("sbaFirst") || "").trim();
    S.last = (fromInput("sbaLast") || "").trim();
    var p1 = fromInput("sbaPass") || "";
    var p2 = fromInput("sbaPass2") || "";
    if (!S.first) S.err.first = t.namesReq;
    if (!S.last) S.err.last = t.namesReq;
    if (!pwStrong(p1)) S.err.pass = t.passWeak;
    if (p1 !== p2) S.err.pass2 = t.passMismatch;
    if (Object.keys(S.err).length) return render();
    S.busy = true; render();
    try {
      var r = await opts.sb.auth.updateUser({ password: p1, data: { first_name: S.first, last_name: S.last } });
      if (r.error) return fail(r.error);
      var s = await opts.sb.auth.getSession();
      var u = s && s.data && s.data.session ? s.data.session.user : null;
      if (u) {
        await opts.sb.from("customers").upsert({ id: u.id, email: u.email, first_name: S.first, last_name: S.last, phone: S.phone || null });
      }
      try { if (window.ShowbizCore && ShowbizCore.markLogin) ShowbizCore.markLogin(); } catch (e) {}
      finish();
    } catch (e) { fail(e); }
  }

  async function signIn() {
    S.err = {};
    var email = (fromInput("sbaEmail") || "").trim();
    var pass = fromInput("sbaPass") || "";
    S.email = email;
    if (!isEmail(email)) { S.err.email = t.emailBad; return render(); }
    if (!pass) { S.err.pass = t.passReq; return render(); }
    S.busy = true; render();
    try {
      var r = await opts.sb.auth.signInWithPassword({ email: email, password: pass });
      if (r.error) {
        if (/invalid login/i.test(String(r.error.message || ""))) { S.err.pass = t.loginFail; S.busy = false; return render(); }
        return fail(r.error);
      }
      try { if (window.ShowbizCore && ShowbizCore.markLogin) ShowbizCore.markLogin(); } catch (e) {}
      finish();
    } catch (e) { fail(e); }
  }

  async function forgotSend() {
    S.err = {};
    var email = (fromInput("sbaEmail") || "").trim();
    S.email = email;
    if (!isEmail(email)) { S.err.email = t.emailBad; return render(); }
    S.busy = true; render();
    try {
      var reg = await opts.sb.rpc("email_registered", { p_email: email });
      if (!reg.error && reg.data === false) { S.busy = false; S.msg = t.notRegistered; S.msgOk = false; return render(); }
      // رابط الاستعادة يفتح forgot.html لأنها الصفحة اللي تكمل تعيين كلمة المرور
      var r = await opts.sb.auth.resetPasswordForEmail(email, { redirectTo: new URL("forgot.html", location.href).href });
      if (r.error) return fail(r.error);
      S.busy = false; S.msg = t.forgotSent; S.msgOk = true; render();
    } catch (e) { fail(e); }
  }

  async function googleSignIn() {
    S.msg = ""; S.busy = true; render();
    try {
      var r = await opts.sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.href } });
      if (r.error) return fail(r.error);
    } catch (e) { fail(e); }
  }

  // الإغلاق أثناء التسجيل يسأل أولاً، وإذا تأكد يطلع الزبون ويلغي الجلسة المؤقتة
  function requestClose() {
    if (progressed()) { S.confirmCancel = true; S.msg = ""; return render(); }
    close();
  }
  async function cancelYes() {
    try { await opts.sb.auth.signOut(); } catch (e) {}
    close();
  }

  function finish() {
    var done = opts.onDone;
    close();
    if (typeof done === "function") done();
  }
  function close() {
    var old = document.getElementById("sbAuth");
    if (old) old.remove();
    document.removeEventListener("keydown", onKey);
    card = null; S = null;
  }
  function onKey(e) { if (e.key === "Escape") requestClose(); }

  function open(o) {
    opts = o || {};
    var lang = opts.lang === "en" ? "en" : "ar";
    t = T[lang];
    injectStyle();
    close();
    var ov = document.createElement("div");
    ov.className = "sba-ov";
    ov.id = "sbAuth";
    ov.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    ov.innerHTML = '<div class="sba-card" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(ov);
    card = ov.firstChild;
    S = { lang: lang, mode: "signin", email: "", phone: "", phoneNum: "", dial: "+973", first: "", last: "",
          busy: false, msg: "", msgOk: false, err: {}, cool: 0, emailSent: false, emailVerified: false,
          phoneSent: false, phoneVerified: false, confirmCancel: false, focus: null };
    document.addEventListener("keydown", onKey);

    ov.addEventListener("click", function (e) { if (e.target === ov) requestClose(); });
    card.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (!b || !card.contains(b) || b.disabled) return;
      var a = b.getAttribute("data-act");
      if (a === "close") return requestClose();
      if (a === "mode") return setMode(b.getAttribute("data-m"));
      if (a === "back-signin") return progressed() ? requestClose() : setMode("signin");
      if (a === "cancel-yes") return cancelYes();
      if (a === "cancel-no") { S.confirmCancel = false; return render(); }
      if (a === "google") return googleSignIn();
      if (a === "send-email-code") return sendEmailCode();
      if (a === "resend-email") { if (cooldownLeft()) return; return sendEmailCode(); }
      if (a === "verify-email") return verifyEmail();
      if (a === "change-email") return changeEmail();
      if (a === "send-phone") return sendPhoneCode();
      if (a === "resend-phone") { if (cooldownLeft()) return; return sendPhoneCode(); }
      if (a === "verify-phone") return verifyPhone();
      if (a === "change-phone") return changePhone();
      if (a === "create") return createAccount();
      if (a === "forgot-send") return forgotSend();
      if (a === "eye") {
        var inp = card.querySelector("#" + b.getAttribute("data-t"));
        if (inp) inp.type = inp.type === "password" ? "text" : "password";
        return;
      }
    });
    card.addEventListener("submit", function (e) {
      e.preventDefault();
      if (S.mode === "signin") return signIn();
      if (S.mode === "forgot") return forgotSend();
    });
    card.addEventListener("input", function (e) {
      var el = e.target;
      if (!(el.dataset && el.dataset.otp)) return;
      var p = el.dataset.otp, i = Number(el.dataset.i);
      var digits = digitsOnly(el.value).slice(0, 6);
      var submit = function () { if (getCode(p).length === 6) (p === "email" ? verifyEmail : verifyPhone)(); };
      if (digits.length > 1) {
        // الكود كامل من الكيبورد أو الرسالة: نوزعه على الخانات
        var start = digits.length === 6 ? 0 : i;
        Array.prototype.forEach.call(digits, function (d, k) {
          var box = card.querySelector('[data-otp="' + p + '"][data-i="' + (start + k) + '"]');
          if (box) box.value = d;
        });
        focusBox(p, Math.min(start + digits.length, 5));
        return submit();
      }
      el.value = digits.slice(-1);
      if (el.value && i < 5) focusBox(p, i + 1);
      submit();
    });
    card.addEventListener("keydown", function (e) {
      var el = e.target;
      if (el.dataset && el.dataset.otp && e.key === "Backspace" && !el.value && Number(el.dataset.i) > 0) {
        e.preventDefault();
        var prev = card.querySelector('[data-otp="' + el.dataset.otp + '"][data-i="' + (Number(el.dataset.i) - 1) + '"]');
        if (prev) { prev.value = ""; prev.focus(); }
      }
    });
    card.addEventListener("paste", function (e) {
      var el = e.target;
      if (!(el.dataset && el.dataset.otp)) return;
      e.preventDefault();
      var digits = digitsOnly((e.clipboardData || window.clipboardData).getData("text")).slice(0, 6);
      if (!digits) return;
      var p = el.dataset.otp, start = Number(el.dataset.i);
      Array.prototype.forEach.call(digits, function (d, k) {
        var box = card.querySelector('[data-otp="' + p + '"][data-i="' + (start + k) + '"]');
        if (box) box.value = d;
      });
      focusBox(p, Math.min(start + digits.length, 5));
      if (getCode(p).length === 6) (p === "email" ? verifyEmail : verifyPhone)();
    });

    render();
  }

  window.ShowbizAuth = { open: open, close: close };
})();
