/* نافذة الدخول والتسجيل فوق الصفحة الحالية (بدون صفحة مستقلة).
   الاستخدام: ShowbizAuth.open({ sb, lang: "ar" | "en", onDone: function () {} })
   sb = عميل Supabase الموجود في الصفحة. */
(function () {
  var T = {
    ar: {
      signin: "تسجيل الدخول", signup: "إنشاء حساب", forgot: "استعادة كلمة المرور",
      email: "البريد الإلكتروني", pass: "كلمة المرور", pass2: "تأكيد كلمة المرور",
      forgotLink: "نسيت كلمة المرور؟", back: "رجوع",
      submit: "دخول", create: "إنشاء الحساب", sendCode: "إرسال رمز التحقق", verify: "تأكيد",
      sendReset: "إرسال رابط الاستعادة", loading: "جاري التنفيذ...",
      or: "أو تابع باستخدام", google: "المتابعة بحساب Google",
      noAcc: "ما عندك حساب؟", signupNow: "سجّل الآن", haveAcc: "عندك حساب؟", signinNow: "سجّل دخول",
      sentTo: "تم إرسال الرمز إلى:", changeEmail: "تغيير البريد", resend: "إعادة إرسال الرمز",
      wait: "تقدر تعيد الإرسال بعد", phoneLabel: "رقم الجوال", phoneBad: "اكتب رقم جوال صحيح",
      enterCode: "اكتب الرمز المكون من 6 أرقام", firstName: "الاسم الأول", lastName: "اسم العائلة",
      namesReq: "اكتب الاسم", passWeak: "٨ أحرف على الأقل، مع حرف كبير وصغير ورقم ورمز",
      passMismatch: "كلمتا المرور غير متطابقتين", forgotSent: "أرسلنا رابط الاستعادة إلى بريدك. افتح الرسالة واتبع الرابط.",
      notRegistered: "هذا البريد غير مسجّل.", close: "إغلاق",
      emailBad: "البريد الإلكتروني غير صحيح", passReq: "اكتب كلمة المرور",
      loginFail: "البريد أو كلمة المرور غير صحيحة", rate: "محاولات كثيرة، انتظر قليلاً",
      generic: "صار خطأ، حاول مرة ثانية", codeWrong: "الرمز غير صحيح أو منتهي"
    },
    en: {
      signin: "Sign in", signup: "Create account", forgot: "Reset password",
      email: "Email", pass: "Password", pass2: "Confirm password",
      forgotLink: "Forgot password?", back: "Back",
      submit: "Sign in", create: "Create account", sendCode: "Send verification code", verify: "Verify",
      sendReset: "Send reset link", loading: "Please wait...",
      or: "Or continue with", google: "Continue with Google",
      noAcc: "Don't have an account?", signupNow: "Sign up", haveAcc: "Already have an account?", signinNow: "Sign in",
      sentTo: "Code sent to:", changeEmail: "Change email", resend: "Resend code",
      wait: "You can resend in", phoneLabel: "Mobile number", phoneBad: "Enter a valid mobile number",
      enterCode: "Enter the 6-digit code", firstName: "First name", lastName: "Last name",
      namesReq: "Required", passWeak: "8+ characters, with upper and lower case, a number and a symbol",
      passMismatch: "Passwords do not match", forgotSent: "We sent a reset link to your email. Open it and follow the link.",
      notRegistered: "This email is not registered.", close: "Close",
      emailBad: "Invalid email address", passReq: "Enter your password",
      loginFail: "Invalid email or password", rate: "Too many attempts, please wait",
      generic: "Something went wrong, try again", codeWrong: "Wrong or expired code"
    }
  };
  var DIAL = [
    { c: "+973", ar: "البحرين", en: "Bahrain" }, { c: "+966", ar: "السعودية", en: "Saudi Arabia" },
    { c: "+971", ar: "الإمارات", en: "UAE" }, { c: "+965", ar: "الكويت", en: "Kuwait" },
    { c: "+974", ar: "قطر", en: "Qatar" }, { c: "+968", ar: "عُمان", en: "Oman" },
    { c: "+962", ar: "الأردن", en: "Jordan" }, { c: "+20", ar: "مصر", en: "Egypt" },
    { c: "+1", ar: "أمريكا", en: "USA" }, { c: "+44", ar: "بريطانيا", en: "UK" }
  ];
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
    ".sba-sub{color:#9aa7bd;font-size:14px;line-height:1.7;margin:0 0 6px;}" +
    ".sba-addr{direction:ltr;text-align:start;font-weight:700;margin-bottom:6px;}";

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
  function badCls(id) { return S.err[id] ? " bad" : ""; }
  function googleBlock() {
    return '<div class="sba-div">' + t.or + '</div>' +
      '<button type="button" class="sba-g" data-act="google"' + (S.busy ? " disabled" : "") + '>' + GOOGLE + '<span>' + t.google + '</span></button>';
  }
  function codeBoxes(p) {
    var boxes = "";
    for (var i = 0; i < 6; i++) boxes += '<input class="obox" inputmode="numeric" autocomplete="one-time-code" data-otp="' + p + '" data-i="' + i + '" aria-label="' + (i + 1) + '">';
    return '<div class="sba-codes">' + boxes + '</div>';
  }
  function cooldownLeft() { return Math.max(0, Math.ceil((S.cool - Date.now()) / 1000)); }

  function viewSignin() {
    return '<h2>' + t.signin + '</h2>' +
      '<form id="sbaForm" novalidate>' +
        '<label for="sbaEmail">' + t.email + '</label>' +
        '<input id="sbaEmail" class="' + badCls("email").trim() + '" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" value="' + esc(S.email) + '">' + ferr("email") +
        '<label for="sbaPass">' + t.pass + '</label>' +
        '<div class="sba-pw"><input id="sbaPass" class="' + badCls("pass").trim() + '" type="password" dir="ltr" autocomplete="current-password" placeholder="••••••••">' + eyeBtn("sbaPass") + '</div>' + ferr("pass") +
        '<div><button type="button" class="sba-link" data-act="mode" data-m="forgot">' + t.forgotLink + '</button></div>' +
        msgHTML() +
        '<button type="submit" class="sba-btn"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.submit) + '</button>' +
      '</form>' +
      googleBlock() +
      '<div class="sba-switch">' + t.noAcc + ' <button type="button" class="sba-link" data-act="mode" data-m="signup">' + t.signupNow + '</button></div>';
  }

  function viewSignupEmail() {
    if (S.step === "code") {
      var left = cooldownLeft();
      return '<h2>' + t.signup + '</h2>' +
        '<p class="sba-sub">' + t.sentTo + '</p><div class="sba-addr">' + esc(S.email) + '</div>' +
        codeBoxes("email") + ferr("code") + msgHTML() +
        '<button type="button" class="sba-btn" data-act="verify-email"' + (S.busy ? " disabled" : "") + '>' + t.verify + '</button>' +
        '<div class="sba-row" style="margin-top:8px"><button type="button" class="sba-link" data-act="resend-email"' + (left ? " disabled" : "") + '>' + t.resend + (left ? " (" + left + "s)" : "") + '</button>' +
        '<button type="button" class="sba-link" data-act="change-email">' + t.changeEmail + '</button></div>';
    }
    return '<h2>' + t.signup + '</h2>' +
      '<form id="sbaForm" novalidate>' +
        '<label for="sbaEmail">' + t.email + '</label>' +
        '<input id="sbaEmail" class="' + badCls("email").trim() + '" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" value="' + esc(S.email) + '">' + ferr("email") +
        msgHTML() +
        '<button type="submit" class="sba-btn"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.sendCode) + '</button>' +
      '</form>' +
      googleBlock() +
      '<div class="sba-switch">' + t.haveAcc + ' <button type="button" class="sba-link" data-act="mode" data-m="signin">' + t.signinNow + '</button></div>';
  }

  function viewPhone() {
    if (S.step === "phoneCode") {
      var left = cooldownLeft();
      return '<h2>' + t.signup + '</h2>' +
        '<p class="sba-sub">' + t.sentTo + '</p><div class="sba-addr">' + esc(S.phone) + '</div>' +
        codeBoxes("sms") + ferr("code") + msgHTML() +
        '<button type="button" class="sba-btn" data-act="verify-phone"' + (S.busy ? " disabled" : "") + '>' + t.verify + '</button>' +
        '<div class="sba-row" style="margin-top:8px"><button type="button" class="sba-link" data-act="resend-phone"' + (left ? " disabled" : "") + '>' + t.resend + (left ? " (" + left + "s)" : "") + '</button>' +
        '<button type="button" class="sba-link" data-act="change-phone">' + t.changeEmail + '</button></div>';
    }
    var opt = DIAL.map(function (d) { return '<option value="' + d.c + '"' + (d.c === S.dial ? " selected" : "") + '>' + (S.lang === "en" ? d.en : d.ar) + ' ' + d.c + '</option>'; }).join("");
    return '<h2>' + t.signup + '</h2>' +
      '<label>' + t.phoneLabel + '</label>' +
      '<div class="sba-phone"><select id="sbaDial" dir="ltr">' + opt + '</select>' +
      '<input id="sbaPhone" class="' + badCls("phone").trim() + '" type="tel" dir="ltr" inputmode="numeric" placeholder="3xxxxxxx" value="' + esc(S.phoneNum) + '"></div>' + ferr("phone") +
      msgHTML() +
      '<button type="button" class="sba-btn" data-act="send-phone"' + (S.busy ? " disabled" : "") + '>' + t.sendCode + '</button>';
  }

  function viewDetails() {
    return '<h2>' + t.signup + '</h2>' +
      '<label for="sbaFirst">' + t.firstName + '</label><input id="sbaFirst" class="' + badCls("first").trim() + '" autocomplete="given-name" value="' + esc(S.first) + '">' + ferr("first") +
      '<label for="sbaLast">' + t.lastName + '</label><input id="sbaLast" class="' + badCls("last").trim() + '" autocomplete="family-name" value="' + esc(S.last) + '">' + ferr("last") +
      '<label for="sbaPass">' + t.pass + '</label><div class="sba-pw"><input id="sbaPass" class="' + badCls("pass").trim() + '" type="password" dir="ltr" autocomplete="new-password" placeholder="••••••••">' + eyeBtn("sbaPass") + '</div>' + ferr("pass") +
      '<label for="sbaPass2">' + t.pass2 + '</label><div class="sba-pw"><input id="sbaPass2" class="' + badCls("pass2").trim() + '" type="password" dir="ltr" autocomplete="new-password" placeholder="••••••••">' + eyeBtn("sbaPass2") + '</div>' + ferr("pass2") +
      msgHTML() +
      '<button type="button" class="sba-btn" data-act="create"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.create) + '</button>';
  }

  function viewForgot() {
    return '<h2>' + t.forgot + '</h2>' +
      (S.msgOk ? msgHTML() :
        '<label for="sbaEmail">' + t.email + '</label>' +
        '<input id="sbaEmail" class="' + badCls("email").trim() + '" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" value="' + esc(S.email) + '">' + ferr("email") +
        msgHTML() +
        '<button type="button" class="sba-btn" data-act="forgot-send"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.sendReset) + '</button>') +
      '<div class="sba-switch"><button type="button" class="sba-link" data-act="mode" data-m="signin">' + t.back + '</button></div>';
  }

  function render() {
    var body;
    if (S.mode === "signin") body = viewSignin();
    else if (S.mode === "forgot") body = viewForgot();
    else if (S.step === "phone" || S.step === "phoneCode") body = viewPhone();
    else if (S.step === "details") body = viewDetails();
    else body = viewSignupEmail();
    card.innerHTML = '<button type="button" class="sba-x" data-act="close" aria-label="' + t.close + '">×</button>' + body;
    if (S.mode === "signup" && S.step === "code") focusBox("email", 0);
    if (S.mode === "signup" && S.step === "phoneCode") focusBox("sms", 0);
  }

  function setMode(m) {
    S.mode = m; S.step = m === "signup" ? "email" : ""; S.msg = ""; S.msgOk = false; S.err = {}; S.busy = false;
    render();
  }

  function getCode(p) { return Array.prototype.map.call(card.querySelectorAll('[data-otp="' + p + '"]'), function (x) { return x.value; }).join(""); }
  function clearCode(p) { card.querySelectorAll('[data-otp="' + p + '"]').forEach(function (x) { x.value = ""; }); }
  function focusBox(p, i) {
    setTimeout(function () { var el = card.querySelector('[data-otp="' + p + '"][data-i="' + i + '"]'); if (el) el.focus(); }, 0);
  }
  function setBusy(v) { S.busy = v; render(); }
  function fail(e) { S.busy = false; S.msg = errMsg(e); S.msgOk = false; render(); }
  function ok(m) { S.msg = m; S.msgOk = true; }

  async function sendEmailCode() {
    S.err = {};
    var email = (card.querySelector("#sbaEmail") || {}).value || S.email;
    S.email = String(email).trim();
    if (!isEmail(S.email)) { S.err.email = t.emailBad; return render(); }
    setBusy(true);
    try {
      var r = await opts.sb.auth.signInWithOtp({ email: S.email, options: { shouldCreateUser: true } });
      if (r.error) return fail(r.error);
      S.busy = false; S.step = "code"; S.cool = Date.now() + COOL_MS; S.msg = ""; render();
    } catch (e) { fail(e); }
  }

  async function verifyEmail() {
    var code = getCode("email");
    if (!/^\d{6}$/.test(code)) { S.err.code = t.enterCode; return render(); }
    setBusy(true);
    try {
      var r = await opts.sb.auth.verifyOtp({ email: S.email, token: code, type: "email" });
      if (r.error) r = await opts.sb.auth.verifyOtp({ email: S.email, token: code, type: "magiclink" });
      if (r.error) { clearCode("email"); S.busy = false; S.err.code = t.codeWrong; return render(); }
      S.busy = false; S.step = "phone"; S.err = {}; S.msg = ""; render();
    } catch (e) { fail(e); }
  }

  async function sendPhoneCode() {
    S.err = {};
    var num = digitsOnly((card.querySelector("#sbaPhone") || {}).value || S.phoneNum);
    S.dial = (card.querySelector("#sbaDial") || {}).value || S.dial;
    S.phoneNum = num;
    if (num.length < 7 || num.length > 12) { S.err.phone = t.phoneBad; return render(); }
    S.phone = S.dial + num;
    setBusy(true);
    try {
      var r = await opts.sb.auth.updateUser({ phone: S.phone });
      if (r.error) return fail(r.error);
      S.busy = false; S.step = "phoneCode"; S.cool = Date.now() + COOL_MS; S.msg = ""; render();
    } catch (e) { fail(e); }
  }

  async function verifyPhone() {
    var code = getCode("sms");
    if (!/^\d{6}$/.test(code)) { S.err.code = t.enterCode; return render(); }
    setBusy(true);
    try {
      var r = await opts.sb.auth.verifyOtp({ phone: S.phone, token: code, type: "phone_change" });
      if (r.error) { clearCode("sms"); S.busy = false; S.err.code = t.codeWrong; return render(); }
      S.busy = false; S.step = "details"; S.err = {}; S.msg = ""; render();
    } catch (e) { fail(e); }
  }

  async function createAccount() {
    S.err = {};
    S.first = ((card.querySelector("#sbaFirst") || {}).value || "").trim();
    S.last = ((card.querySelector("#sbaLast") || {}).value || "").trim();
    var p1 = (card.querySelector("#sbaPass") || {}).value || "";
    var p2 = (card.querySelector("#sbaPass2") || {}).value || "";
    if (!S.first) S.err.first = t.namesReq;
    if (!S.last) S.err.last = t.namesReq;
    if (!pwStrong(p1)) S.err.pass = t.passWeak;
    if (p1 !== p2) S.err.pass2 = t.passMismatch;
    if (Object.keys(S.err).length) return render();
    setBusy(true);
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
    var email = ((card.querySelector("#sbaEmail") || {}).value || "").trim();
    var pass = (card.querySelector("#sbaPass") || {}).value || "";
    S.email = email;
    if (!isEmail(email)) { S.err.email = t.emailBad; return render(); }
    if (!pass) { S.err.pass = t.passReq; return render(); }
    setBusy(true);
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
    var email = ((card.querySelector("#sbaEmail") || {}).value || "").trim();
    S.email = email;
    if (!isEmail(email)) { S.err.email = t.emailBad; return render(); }
    setBusy(true);
    try {
      var reg = await opts.sb.rpc("email_registered", { p_email: email });
      if (!reg.error && reg.data === false) { S.busy = false; S.msg = t.notRegistered; S.msgOk = false; return render(); }
      // رابط الاستعادة يفتح صفحة forgot.html لأن هي اللي تكمل تعيين كلمة المرور
      var r = await opts.sb.auth.resetPasswordForEmail(email, { redirectTo: new URL("forgot.html", location.href).href });
      if (r.error) return fail(r.error);
      S.busy = false; ok(t.forgotSent); render();
    } catch (e) { fail(e); }
  }

  async function googleSignIn() {
    S.msg = ""; S.busy = true; render();
    try {
      var r = await opts.sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.href } });
      if (r.error) return fail(r.error);
    } catch (e) { fail(e); }
  }

  function finish() {
    close();
    if (typeof opts.onDone === "function") opts.onDone();
  }
  function close() {
    var old = document.getElementById("sbAuth");
    if (old) old.remove();
    document.removeEventListener("keydown", onKey);
    card = null; S = null;
  }
  function onKey(e) { if (e.key === "Escape") close(); }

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
    S = { lang: lang, mode: "signin", step: "", email: "", phone: "", phoneNum: "", dial: "+973", first: "", last: "", busy: false, msg: "", msgOk: false, err: {}, cool: 0 };
    document.addEventListener("keydown", onKey);

    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    card.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (!b || !card.contains(b)) return;
      var a = b.getAttribute("data-act");
      if (a === "close") return close();
      if (a === "mode") return setMode(b.getAttribute("data-m"));
      if (a === "google") return googleSignIn();
      if (a === "send-email-code" || a === "resend-email") { if (a === "resend-email" && cooldownLeft()) return; return sendEmailCode(); }
      if (a === "verify-email") return verifyEmail();
      if (a === "change-email") { S.step = "email"; S.msg = ""; S.err = {}; return render(); }
      if (a === "send-phone") return sendPhoneCode();
      if (a === "resend-phone") { if (cooldownLeft()) return; return sendPhoneCode(); }
      if (a === "verify-phone") return verifyPhone();
      if (a === "change-phone") { S.step = "phone"; S.msg = ""; S.err = {}; return render(); }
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
      if (S.mode === "signup" && S.step === "email") return sendEmailCode();
    });
    card.addEventListener("input", function (e) {
      var el = e.target;
      if (el.dataset && el.dataset.otp) {
        var p = el.dataset.otp, i = Number(el.dataset.i);
        var digits = digitsOnly(el.value).slice(0, 6);
        if (digits.length > 1) {
          // الكود كامل من الكيبورد أو الرسالة: نوزعه على الخانات
          var start = digits.length === 6 ? 0 : i;
          Array.prototype.forEach.call(digits, function (d, k) {
            var box = card.querySelector('[data-otp="' + p + '"][data-i="' + (start + k) + '"]');
            if (box) box.value = d;
          });
          focusBox(p, Math.min(start + digits.length, 5));
          if (getCode(p).length === 6) (p === "email" ? verifyEmail : verifyPhone)();
          return;
        }
        el.value = digits.slice(-1);
        if (el.value && i < 5) focusBox(p, i + 1);
        if (getCode(p).length === 6) (p === "email" ? verifyEmail : verifyPhone)();
      }
    });
    card.addEventListener("keydown", function (e) {
      var el = e.target;
      if (el.dataset && el.dataset.otp) {
        var p = el.dataset.otp, i = Number(el.dataset.i);
        if (e.key === "Backspace" && !el.value && i > 0) {
          e.preventDefault();
          var prev = card.querySelector('[data-otp="' + p + '"][data-i="' + (i - 1) + '"]');
          if (prev) { prev.value = ""; prev.focus(); }
        }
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
