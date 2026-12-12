/* نافذة الدخول والتسجيل فوق الصفحة الحالية.
   ShowbizAuth.open({ sb, lang, onDone })    يفتح النافذة
   ShowbizAuth.resume({ sb, lang, onDone })  يكمل خطوات التسجيل بعد الرجوع من Google (تستدعيها الصفحة عند التحميل)
   sb = عميل Supabase الموجود في الصفحة. */
(function () {
  var GKEY = "sba_google_flow";
  var T = {
    ar: {
      welcome: "أهلاً بك في شوبيز", signin: "تسجيل الدخول", signup: "إنشاء حساب",
      emailSignup: "إنشاء حساب عبر البريد الإلكتروني", forgot: "استعادة كلمة المرور",
      email: "البريد الإلكتروني", pass: "كلمة المرور", pass2: "تأكيد كلمة المرور",
      back: "رجوع", submit: "دخول", create: "إنشاء الحساب", sendCode: "إرسال رمز التحقق",
      verify: "تحقق", sendReset: "إرسال رابط الاستعادة", loading: "جاري التنفيذ...",
      or: "أو تابع باستخدام", google: "المتابعة بحساب جوجل", forgotLink: "نسيت كلمة المرور؟",
      noAccFoot: "ما عندك حساب؟", haveAccFoot: "عندك حساب؟", signupNow: "سجّل الآن", signinNow: "سجّل الدخول",
      sentTo: "تم إرسال الرمز إلى:", change: "تغيير", resend: "إعادة إرسال الرمز", verifiedTxt: "تم التحقق",
      step1: "البريد الإلكتروني", step2: "رقم الجوال", step3: "معلومات الحساب", step4: "كلمة المرور",
      lockedHint: "يفتح بعد الخطوة السابقة", googleNoPass: "ما تحتاج كلمة مرور، لأن الدخول يتم عن طريق Google.",
      next: "التالي", phoneLabel: "رقم الجوال", phoneBad: "اكتب رقم جوال صحيح",
      enterCode: "اكتب الرمز المكون من 6 أرقام", firstName: "الاسم الأول", lastName: "اسم العائلة",
      namesReq: "هذا الحقل مطلوب", passWeak: "كلمة المرور لازم تكون قوية حسب الشروط",
      passMismatch: "كلمتا المرور غير متطابقتين", pwRules: ["٨ أحرف", "حرف كبير", "حرف صغير", "رقم", "رمز"],
      pwStrength: "قوة كلمة المرور", pwWeak: "ضعيفة", pwMid: "متوسطة", pwStrong: "قوية",
      forgotSent: "أرسلنا رابط الاستعادة إلى بريدك. افتح الرسالة واتبع الرابط.", notRegistered: "هذا البريد غير مسجّل.", accExists: "هذا الحساب موجود، سجّل دخول",
      close: "إغلاق", emailBad: "البريد الإلكتروني غير صحيح", passReq: "اكتب كلمة المرور",
      loginFail: "البريد أو كلمة المرور غير صحيحة", rate: "محاولات كثيرة، انتظر قليلاً",
      generic: "صار خطأ، حاول مرة ثانية", codeWrong: "الرمز غير صحيح أو منتهي",
      cancelAsk: "هل تبي تلغي إنشاء الحساب؟ ما راح يتسجل شي.", cancelYes: "نعم، ألغِ", cancelNo: "لا، أكمل",
      googleClosed: "أغلقت نافذة Google، حاول مرة ثانية"
    },
    en: {
      welcome: "Welcome to Showbiz", signin: "Sign in", signup: "Create account",
      emailSignup: "Create account with email", forgot: "Reset password",
      email: "Email", pass: "Password", pass2: "Confirm password",
      back: "Back", submit: "Sign in", create: "Create account", sendCode: "Send verification code",
      verify: "Verify", sendReset: "Send reset link", loading: "Please wait...",
      or: "Or continue with", google: "Continue with Google", forgotLink: "Forgot password?",
      noAccFoot: "Don't have an account?", haveAccFoot: "Already have an account?", signupNow: "Sign up", signinNow: "Sign in",
      sentTo: "Code sent to:", change: "Change", resend: "Resend code", verifiedTxt: "Verified",
      step1: "Email", step2: "Mobile number", step3: "Account details", step4: "Password",
      lockedHint: "Opens after the previous step", googleNoPass: "No password needed, you sign in with Google.",
      next: "Next", phoneLabel: "Mobile number", phoneBad: "Enter a valid mobile number",
      enterCode: "Enter the 6-digit code", firstName: "First name", lastName: "Last name",
      namesReq: "Required", passWeak: "Password must meet all the rules",
      passMismatch: "Passwords do not match", pwRules: ["8+ chars", "Uppercase", "Lowercase", "Number", "Symbol"],
      pwStrength: "Password strength", pwWeak: "Weak", pwMid: "Medium", pwStrong: "Strong",
      forgotSent: "We sent a reset link to your email. Open it and follow the link.", notRegistered: "This email is not registered.", accExists: "This account already exists, log in",
      close: "Close", emailBad: "Invalid email address", passReq: "Enter your password",
      loginFail: "Invalid email or password", rate: "Too many attempts, please wait",
      generic: "Something went wrong, try again", codeWrong: "Wrong or expired code",
      cancelAsk: "Cancel account creation? Nothing will be saved.", cancelYes: "Yes, cancel", cancelNo: "No, continue",
      googleClosed: "The Google window was closed, try again"
    }
  };
  var DIAL = [
    { k: "BH", c: "+973", ar: "البحرين", en: "Bahrain" }, { k: "SA", c: "+966", ar: "السعودية", en: "Saudi Arabia" },
    { k: "AE", c: "+971", ar: "الإمارات", en: "UAE" }, { k: "KW", c: "+965", ar: "الكويت", en: "Kuwait" },
    { k: "QA", c: "+974", ar: "قطر", en: "Qatar" }, { k: "OM", c: "+968", ar: "عُمان", en: "Oman" },
    { k: "US", c: "+1", ar: "أمريكا", en: "USA", phone: false }
  ];
  var REQUIRE_PHONE = true;
  var COOL_MS = 180000;

  var CSS =
    ".sba-ov{position:fixed;inset:0;background:color-mix(in srgb, var(--sb-bg-2) 72%, transparent);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;}" +
    ".sba-card{position:relative;width:100%;max-width:400px;max-height:92vh;display:flex;flex-direction:column;background:var(--sb-card);border:1px solid var(--sb-line);border-radius:22px;padding:26px 22px 24px;color:var(--sb-fg);font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.45);}" +
    ".sba-body{flex:1;min-height:0;overflow-y:auto;padding:4px 2px 8px;}" +
    ".sba-foot{flex:none;border-top:1px solid var(--sb-line);padding-top:12px;text-align:center;font-size:14px;color:var(--sb-muted);}" +
    ".sba-x{position:absolute;top:12px;inset-inline-end:12px;width:36px;height:36px;border:0;border-radius:10px;background:transparent;color:var(--sb-muted);font-size:24px;line-height:1;cursor:pointer;z-index:1;}" +
    ".sba-x:hover{background:var(--sb-card2);}" +
    ".sba-card h2{margin:8px 0 14px;font-size:22px;}" +
    ".sba-card label{display:block;font-size:13px;font-weight:600;color:var(--sb-muted);margin:12px 0 6px;}" +
    ".sba-card input,.sba-card select{width:100%;padding:13px;border:1px solid var(--sb-line);border-radius:12px;background:var(--sb-card2);color:var(--sb-fg);font-size:15px;font-family:inherit;}" +
    ".sba-card input:focus,.sba-card select:focus{outline:2px solid var(--sb-acc);}" +
    ".sba-card input:disabled,.sba-card select:disabled{opacity:.6;}" +
    ".sba-card input.bad{border-color:#ffb4bf;}" +
    ".sba-pw{position:relative;}" +
    ".sba-pw input{padding:13px 46px;}" +
    ".sba-eye{position:absolute;top:0;bottom:0;right:0;width:46px;border:0;background:transparent;color:var(--sb-muted);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;}" +
    ".sba-ferr{color:#ffb4bf;font-size:13px;margin-top:6px;}" +
    ".sba-dialwrap{position:relative;min-width:0;}" +
    ".sba-dialbtn{width:100%;display:flex;align-items:center;gap:8px;padding:13px;border:1px solid var(--sb-line);border-radius:12px;background:var(--sb-card2);color:var(--sb-fg);font-size:15px;font-family:inherit;cursor:pointer;}" +
    ".sba-dialbtn:disabled{opacity:.6;cursor:default;}" +
    ".sba-caret{margin-inline-start:auto;color:var(--sb-muted);}" +
    ".sba-dialist{position:absolute;top:100%;left:0;right:0;margin-top:6px;z-index:5;border:1px solid var(--sb-line);border-radius:12px;background:var(--sb-card2);max-height:240px;overflow-y:auto;box-shadow:0 12px 30px rgba(0,0,0,.45);}" +
    ".sba-dialopt{width:100%;display:flex;align-items:center;gap:10px;padding:11px 13px;border:0;background:transparent;color:var(--sb-fg);font-size:15px;font-family:inherit;cursor:pointer;text-align:start;}" +
    ".sba-dialopt.on{background:#243353;}" +
    ".sba-dialopt:hover{background:#243353;}" +
    ".sba-msg{margin-top:14px;font-size:14px;border-radius:10px;padding:9px 10px;background:#3b1620;border:1px solid #7a2b3b;color:#ffb4bf;text-align:center;line-height:1.6;}" +
    ".sba-ok{background:#143323;border-color:#2b6b4a;color:#b8f2d0;}" +
    ".sba-link{display:inline-block;margin-top:10px;background:none;border:0;padding:4px 2px;color:var(--sb-acc);font-weight:700;font-size:14px;cursor:pointer;font-family:inherit;text-decoration:underline;text-underline-offset:3px;}" +
    ".sba-link:disabled{opacity:.5;cursor:default;text-decoration:none;}" +
    ".sba-row{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;}" +
    ".sba-btn{display:block;width:100%;margin-top:16px;padding:14px;border:0;border-radius:12px;background:var(--sb-acc);color:var(--sb-on-acc);font-size:15px;font-weight:700;cursor:pointer;font-family:inherit;}" +
    ".sba-btn:disabled{opacity:.6;cursor:wait;}" +
    ".sba-btn.alt{background:var(--sb-card2);color:var(--sb-fg);border:1px solid var(--sb-line);}" +
    ".sba-div{display:flex;align-items:center;gap:12px;color:var(--sb-muted);font-size:13px;margin:20px 0 14px;}" +
    ".sba-div::before,.sba-div::after{content:'';flex:1;height:1px;background:var(--sb-line);}" +
    ".sba-g{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;padding:13px;background:#ffffff;color:#1f1f1f;border:1px solid #dadce0;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit;}" +
    ".sba-g:hover{background:#f8f9fa;}" +
    ".sba-g:disabled{opacity:.6;cursor:wait;}" +
    ".sba-codes{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;direction:ltr;margin-top:12px;}" +
    ".sba-codes input{text-align:center;font-size:20px;font-weight:700;padding:12px 0;}" +
    ".sba-phone{display:grid;grid-template-columns:130px 1fr;gap:8px;direction:ltr;}" +
    ".sba-sub{color:var(--sb-muted);font-size:14px;line-height:1.7;margin:8px 0 0;}" +
    ".sba-addr{direction:ltr;unicode-bidi:isolate;font-weight:700;}" +
    ".sba-step-h{display:flex;align-items:center;gap:10px;margin-top:22px;font-weight:700;font-size:15px;}" +
    ".sba-lock{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin-top:22px;color:var(--sb-muted);font-weight:700;font-size:15px;}" +
    ".sba-lock small{flex-basis:100%;padding-inline-start:36px;font-weight:400;font-size:12px;color:var(--sb-muted);}" +
    ".sba-num{width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--sb-line);color:var(--sb-muted);font-size:13px;flex:none;}" +
    ".sba-num.on{background:var(--sb-acc);color:var(--sb-on-acc);}" +
    ".sba-step{padding-inline-start:36px;}" +
    ".sba-done{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:22px;padding:12px 14px;border:1px solid #2b6b4a;background:#143323;border-radius:12px;color:#b8f2d0;font-size:14px;}" +
    ".sba-done .sba-dv{direction:ltr;text-align:start;overflow-wrap:anywhere;font-weight:700;}" +
    ".sba-pen{border:0;background:transparent;color:#b8f2d0;padding:6px;border-radius:8px;cursor:pointer;display:flex;flex:none;}" +
    ".sba-pen:hover{background:var(--sb-card2);}" +
    ".sba-pen:disabled{opacity:.5;cursor:default;}" +
    ".sba-rules{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;}" +
    ".sba-chip{font-size:12px;padding:4px 9px;border-radius:999px;border:1px solid var(--sb-line);color:var(--sb-muted);}" +
    ".sba-chip.ok{border-color:#2b6b4a;background:#143323;color:#b8f2d0;}" +
    ".sba-bar{height:6px;border-radius:99px;background:var(--sb-line);margin-top:10px;overflow:hidden;}" +
    ".sba-bar i{display:block;height:100%;width:0;background:#ffb4bf;transition:width .2s,background .2s;}" +
    ".sba-pwlbl{font-size:12px;color:var(--sb-muted);margin-top:6px;min-height:16px;}" +
    ".sba-na{color:var(--sb-muted);font-size:14px;line-height:1.7;margin:10px 0 0;}";

  var PEN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  var EYE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var GOOGLE = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.95 4 4 12.95 4 24s8.95 20 20 20 20-8.95 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 36 26.7 37 24 37c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C41 35.6 44 30.2 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  var card = null, S = null, opts = null, t = null;

  function freshState(lang) {
    return { lang: lang, mode: "start", email: "", phone: "", phoneNum: "", dial: "+973",
      first: "", last: "", p1: "", p2: "", google: false,
      emailSent: false, emailVerified: false, phoneSent: false, phoneVerified: false, namesSaved: false,
      cool: 0, busy: false, msg: "", msgOk: false, err: {}, confirmCancel: false, afterCancel: null, focus: null };
  }
  function resetSignup() {
    S.google = false; S.emailSent = false; S.emailVerified = false; S.phoneSent = false; S.phoneVerified = false;
    S.namesSaved = false; S.cool = 0; S.first = ""; S.last = ""; S.p1 = ""; S.p2 = "";
  }

  function esc(s) { return String(s || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || "").trim()); }
  function digitsOnly(s) { return String(s || "").replace(/\D/g, ""); }
  function pwChecksAll(p) { return [p.length >= 8, /[A-Z]/.test(p), /[a-z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)]; }
  function pwStrong(p) { return pwChecksAll(p).every(Boolean); }
  function injectStyle() {
    if (document.getElementById("sbaStyle")) return;
    var s = document.createElement("style");
    s.id = "sbaStyle";
    s.textContent = CSS;
    document.head.appendChild(s);
  }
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
    var boxes = "", st = S.otp && S.otp.p === p ? " is-" + S.otp.k : "";
    for (var i = 0; i < 6; i++) boxes += '<input inputmode="numeric" autocomplete="one-time-code" data-otp="' + p + '" data-i="' + i + '" style="--gx:' + Math.round((2.5 - i) * 48) + 'px" aria-label="' + (i + 1) + '">';
    return '<div class="sba-codes' + st + '">' + boxes + '</div>';
  }
  function activeHead(n, label) {
    return '<div class="sba-step-h"><span class="sba-num on">' + n + '</span><span>' + label + '</span></div>';
  }
  function lockHead(n, label) {
    return '<div class="sba-lock"><span class="sba-num">' + n + '</span><span>' + label + '</span><small>' + t.lockedHint + '</small></div>';
  }
  function doneBlock(n, label, value, act) {
    var pen = act ? '<button type="button" class="sba-pen" data-act="' + act + '" aria-label="' + t.change + '" title="' + t.change + '"' + (S.busy ? " disabled" : "") + '>' + PEN + '</button>' : "";
    return '<div class="sba-done"><div><b>' + n + '. ' + label + '</b> · ' + t.verifiedTxt + '<br><span class="sba-dv">' + esc(value) + '</span></div>' + pen + '</div>';
  }

  // ===== الشاشات =====
  function viewStart() {
    return '<h2>' + t.welcome + '</h2>' +
      '<button type="button" class="sba-btn" data-act="start-signin">' + t.signin + '</button>' +
      '<button type="button" class="sba-btn alt" data-act="start-signup">' + t.emailSignup + '</button>' +
      googleBlock();
  }

  // بعد "سجّل الآن": يختار بين التسجيل بالبريد أو بحساب Google
  function viewChoose() {
    return '<h2>' + t.signup + '</h2>' +
      '<button type="button" class="sba-btn alt" data-act="choose-email">' + t.emailSignup + '</button>' +
      googleBlock();
  }

  function viewSignin() {
    return '<h2>' + t.signin + '</h2>' +
      '<form id="sbaForm" novalidate>' +
        '<label for="sbaEmail">' + t.email + '</label>' +
        '<input id="sbaEmail" class="' + bad("email").trim() + '" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" value="' + esc(S.email) + '">' + ferr("email") +
        '<label for="sbaPass">' + t.pass + '</label>' +
        '<div class="sba-pw"><input id="sbaPass" class="' + bad("pass").trim() + '" type="password" dir="ltr" autocomplete="current-password" placeholder="••••••••">' + eyeBtn("sbaPass") + '</div>' + ferr("pass") +
        '<div><button type="button" class="sba-link" data-act="mode" data-m="forgot">' + t.forgotLink + '</button></div>' +
        '<button type="submit" class="sba-btn"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.submit) + '</button>' +
      '</form>' +
      googleBlock();
  }

  function viewForgot() {
    return '<h2>' + t.forgot + '</h2>' +
      (S.msgOk ? "" :
        '<label for="sbaEmail">' + t.email + '</label>' +
        '<input id="sbaEmail" class="' + bad("email").trim() + '" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" value="' + esc(S.email) + '">' + ferr("email") +
        '<button type="button" class="sba-btn" data-act="forgot-send"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.sendReset) + '</button>');
  }

  // الخطوات الأربع تظهر من البداية. كل خطوة تنفتح بعد اللي قبلها
  function step1() {
    if (S.emailVerified) return doneBlock(1, t.step1, S.email, S.google ? null : "change-email");
    var h = activeHead(1, t.step1) +
      '<div class="sba-step">' +
      '<label for="sbaEmail">' + t.email + '</label>' +
      '<input id="sbaEmail" class="' + bad("email").trim() + '" type="email" dir="ltr" autocomplete="email" placeholder="name@example.com" value="' + esc(S.email) + '"' + (S.emailSent ? " disabled" : "") + '>' + ferr("email");
    if (S.emailSent) {
      h += '<p class="sba-sub">' + t.sentTo + ' <span class="sba-addr">' + esc(S.email) + '</span></p>' + codeBoxes("email") + ferr("code") +
        '<button type="button" class="sba-btn" data-act="verify-email"' + (S.busy ? " disabled" : "") + '>' + t.verify + '</button>' +
        '<div class="sba-row" style="margin-top:6px"><button type="button" class="sba-link" data-act="resend-email"' + (cooldownLeft() ? " disabled" : "") + '>' + t.resend + (cooldownLeft() ? " (" + cooldownLeft() + "s)" : "") + '</button>' +
        '<button type="button" class="sba-link" data-act="change-email">' + t.change + '</button></div>';
    } else {
      h += '<button type="button" class="sba-btn" data-act="send-email-code"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.sendCode) + '</button>';
    }
    return h + '</div>';
  }

  function step2() {
    if (!S.emailVerified) return lockHead(2, t.step2);
    if (S.phoneVerified) return doneBlock(2, t.phoneLabel, S.phone, "change-phone");
    var cur = DIAL.filter(function (d) { return d.c === S.dial; })[0] || DIAL[0];
    var flagOf = function (d) { return window.ShowbizFlags ? ShowbizFlags.img(d.k, "cflag") : ""; };
    var list = "";
    if (S.dialOpen && !S.phoneSent) {
      list = '<div class="sba-dialist">' + DIAL.filter(function (d) { return d.phone !== false; }).map(function (d) {
        return '<button type="button" class="sba-dialopt' + (d.c === S.dial ? " on" : "") + '" data-act="dial-pick" data-c="' + d.c + '">' + flagOf(d) + '<span dir="ltr">' + d.c + '</span></button>';
      }).join("") + '</div>';
    }
    var h = activeHead(2, t.step2) + '<div class="sba-step">' +
      '<label>' + t.phoneLabel + '</label>' +
      '<div class="sba-phone"><div class="sba-dialwrap"><button type="button" class="sba-dialbtn" data-act="dial-toggle"' + (S.phoneSent ? " disabled" : "") + '>' + flagOf(cur) + '<span dir="ltr">' + cur.c + '</span><span class="sba-caret">&#9662;</span></button>' + list + '</div>' +
      '<input type="hidden" id="sbaDial" value="' + cur.c + '">' +
      '<input id="sbaPhone" class="' + bad("phone").trim() + '" type="tel" dir="ltr" inputmode="numeric" placeholder="3xxxxxxx" value="' + esc(S.phoneNum) + '"' + (S.phoneSent ? " disabled" : "") + '></div>' + ferr("phone");
    if (S.phoneSent) {
      h += '<p class="sba-sub">' + t.sentTo + ' <span class="sba-addr">' + esc(S.phone) + '</span></p>' + codeBoxes("sms") + ferr("smsCode") +
        '<button type="button" class="sba-btn" data-act="verify-phone"' + (S.busy ? " disabled" : "") + '>' + t.verify + '</button>' +
        '<div class="sba-row" style="margin-top:6px"><button type="button" class="sba-link" data-act="resend-phone"' + (cooldownLeft() ? " disabled" : "") + '>' + t.resend + (cooldownLeft() ? " (" + cooldownLeft() + "s)" : "") + '</button>' +
        '<button type="button" class="sba-link" data-act="change-phone">' + t.change + '</button></div>';
    } else {
      h += '<button type="button" class="sba-btn" data-act="send-phone"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.sendCode) + '</button>';
    }
    return h + '</div>';
  }

  function step3() {
    if (!S.phoneVerified) return lockHead(3, t.step3);
    if (S.namesSaved) return doneBlock(3, t.step3, (S.first + " " + S.last).trim(), "change-names");
    return activeHead(3, t.step3) + '<div class="sba-step">' +
      '<label for="sbaFirst">' + t.firstName + '</label>' +
      '<input id="sbaFirst" data-f="first" class="' + bad("first").trim() + '" autocomplete="given-name" value="' + esc(S.first) + '">' + ferr("first") +
      '<label for="sbaLast">' + t.lastName + '</label>' +
      '<input id="sbaLast" data-f="last" class="' + bad("last").trim() + '" autocomplete="family-name" value="' + esc(S.last) + '">' + ferr("last") +
      '<button type="button" class="sba-btn" data-act="save-names"' + (S.busy ? " disabled" : "") + '>' + t.next + '</button>' +
      '</div>';
  }

  function chipsHTML(rs) {
    return rs.map(function (ok, i) { return '<span class="sba-chip' + (ok ? " ok" : "") + '">' + t.pwRules[i] + '</span>'; }).join("");
  }
  function pwBlock() {
    return '<label for="sbaPass">' + t.pass + '</label>' +
      '<div class="sba-pw"><input id="sbaPass" data-f="p1" class="' + bad("pass").trim() + '" type="password" dir="ltr" autocomplete="new-password" placeholder="••••••••" value="' + esc(S.p1) + '">' + eyeBtn("sbaPass") + '</div>' + ferr("pass") +
      '<div class="sba-rules" id="sbaRules">' + chipsHTML(pwChecksAll(S.p1)) + '</div>' +
      '<div class="sba-bar"><i id="sbaBar"></i></div><div class="sba-pwlbl" id="sbaPwLbl"></div>' +
      '<label for="sbaPass2">' + t.pass2 + '</label>' +
      '<div class="sba-pw"><input id="sbaPass2" data-f="p2" class="' + bad("pass2").trim() + '" type="password" dir="ltr" autocomplete="new-password" placeholder="••••••••" value="' + esc(S.p2) + '">' + eyeBtn("sbaPass2") + '</div>' + ferr("pass2");
  }
  // يحدّث شريط القوة والشروط بدون إعادة رسم الحقول
  function paintPw() {
    if (!card) return;
    var rs = pwChecksAll(S.p1 || "");
    var n = rs.filter(Boolean).length;
    var rules = card.querySelector("#sbaRules");
    if (rules) rules.innerHTML = chipsHTML(rs);
    var bar = card.querySelector("#sbaBar");
    if (bar) { bar.style.width = (n * 20) + "%"; bar.style.background = n <= 2 ? "#ffb4bf" : (n <= 4 ? "#f5c25b" : "#5fd39a"); }
    var lbl = card.querySelector("#sbaPwLbl");
    if (lbl) lbl.textContent = S.p1 ? t.pwStrength + ": " + (n <= 2 ? t.pwWeak : (n <= 4 ? t.pwMid : t.pwStrong)) : "";
  }

  function step4() {
    if (!S.namesSaved) return lockHead(4, t.step4);
    if (S.google) {
      return activeHead(4, t.step4) + '<div class="sba-step"><p class="sba-na">' + t.googleNoPass + '</p>' +
        '<button type="button" class="sba-btn" data-act="create"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.create) + '</button></div>';
    }
    return activeHead(4, t.step4) + '<div class="sba-step">' + pwBlock() +
      '<button type="button" class="sba-btn" data-act="create"' + (S.busy ? " disabled" : "") + '>' + (S.busy ? t.loading : t.create) + '</button></div>';
  }

  function viewSignup() {
    return '<h2>' + t.signup + '</h2>' + step1() + step2() + step3() + step4();
  }

  function viewConfirm() {
    return '<h2>' + t.signup + '</h2><div class="sba-msg">' + t.cancelAsk + '</div>' +
      '<button type="button" class="sba-btn" data-act="cancel-yes">' + t.cancelYes + '</button>' +
      '<button type="button" class="sba-btn alt" data-act="cancel-no">' + t.cancelNo + '</button>';
  }

  function progressed() { return !!S && S.mode === "signup" && (S.emailSent || S.emailVerified || S.google); }

  function render() {
    if (!card || !S) return;
    var body = "", foot = "";
    if (S.confirmCancel) {
      body = viewConfirm();
    } else if (S.mode === "start") {
      body = viewStart();
    } else if (S.mode === "choose") {
      body = viewChoose();
      foot = t.haveAccFoot + ' <button type="button" class="sba-link" data-act="go-signin">' + t.signinNow + '</button>';
    } else if (S.mode === "signin") {
      body = viewSignin();
      foot = t.noAccFoot + ' <button type="button" class="sba-link" data-act="go-signup">' + t.signupNow + '</button>';
    } else if (S.mode === "forgot") {
      body = viewForgot();
      foot = '<button type="button" class="sba-link" data-act="go-signin">' + t.back + '</button>';
    } else {
      body = viewSignup();
      foot = t.haveAccFoot + ' <button type="button" class="sba-link" data-act="go-signin">' + t.signinNow + '</button>';
    }
    if (!S.confirmCancel) body += msgHTML();
    card.innerHTML = '<button type="button" class="sba-x" data-act="close" aria-label="' + t.close + '">×</button>' +
      '<div class="sba-body">' + body + '</div>' + (foot ? '<div class="sba-foot">' + foot + '</div>' : "");
    if (S.mode === "signup" && !S.confirmCancel) paintPw();
    if (S.focus) { focusBox(S.focus, 0); S.focus = null; }
  }

  function focusBox(p, i) {
    setTimeout(function () { var el = card && card.querySelector('[data-otp="' + p + '"][data-i="' + i + '"]'); if (el) el.focus(); }, 0);
  }
  function getCode(p) { return Array.prototype.map.call(card.querySelectorAll('[data-otp="' + p + '"]'), function (x) { return x.value; }).join(""); }
  function clearCode(p) { card.querySelectorAll('[data-otp="' + p + '"]').forEach(function (x) { x.value = ""; }); }
  function fail(e) { if (!S) return; S.busy = false; S.msg = errMsg(e); S.msgOk = false; render(); }
  function fromInput(id) { var el = card && card.querySelector("#" + id); return el ? el.value : null; }
  function clearFlag() { try { localStorage.removeItem(GKEY); } catch (e) {} }

  function setMode(m) {
    S.mode = m; S.msg = ""; S.msgOk = false; S.err = {}; S.busy = false; S.confirmCancel = false; S.afterCancel = null;
    if (m === "signup") resetSignup();
    render();
  }

  // ===== البريد =====
  async function sendEmailCode() {
    S.err = {};
    var v = fromInput("sbaEmail"); if (v !== null) S.email = v.trim();
    if (!isEmail(S.email)) { S.err.email = t.emailBad; return render(); }
    S.busy = true; render();
    try {
      // الإيميل عنده حساب مكتمل: ما نرسل كود، يسجّل دخول بدل ما ينشئ حساب ثاني
      var st = await opts.sb.rpc("account_status", { p_email: S.email });
      if (!st.error && st.data === "complete") { S.busy = false; S.err.email = t.accExists; return render(); }
      var r = await opts.sb.auth.signInWithOtp({ email: S.email, options: { shouldCreateUser: true } });
      if (r.error) return fail(r.error);
      S.busy = false; S.emailSent = true; S.cool = Date.now() + COOL_MS; S.msg = ""; S.focus = "email"; render();
    } catch (e) { fail(e); }
  }

  async function verifyEmail() {
    var code = getCode("email");
    if (!/^\d{6}$/.test(code)) { S.err = { code: t.enterCode }; return render(); }
    S.busy = true; S.otp = { p: "email", k: "busy" }; render();
    try {
      var r = await opts.sb.auth.verifyOtp({ email: S.email, token: code, type: "email" });
      if (r.error) r = await opts.sb.auth.verifyOtp({ email: S.email, token: code, type: "magiclink" });
      if (r.error) { clearCode("email"); S.busy = false; S.otp = { p: "email", k: "err" }; S.err = { code: t.codeWrong }; S.focus = "email"; return render(); }
      S.busy = false; S.otp = { p: "email", k: "ok" }; S.err = {}; S.msg = ""; render();
      setTimeout(function () { if (!S) return; S.otp = null; S.emailVerified = true; render(); }, 800);
    } catch (e) { S.otp = null; fail(e); }
  }

  async function changeEmail() {
    S.busy = true; render();
    await signOutQuick();
    S.busy = false; resetSignup(); S.err = {}; S.msg = ""; render();
  }
  // تسجيل الخروج بحد أقصى ثلاث ثوان، حتى ما تتعلق النافذة لو الشبكة بطيئة
  function signOutQuick() {
    if (!opts || !opts.sb) return Promise.resolve();
    return Promise.race([opts.sb.auth.signOut().catch(function () {}), new Promise(function (r) { setTimeout(r, 3000); })]);
  }

  // ===== الجوال =====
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
    S.busy = true; S.otp = { p: "sms", k: "busy" }; render();
    try {
      var r = await opts.sb.auth.verifyOtp({ phone: S.phone, token: code, type: "phone_change" });
      if (r.error) { clearCode("sms"); S.busy = false; S.otp = { p: "sms", k: "err" }; S.err = { smsCode: t.codeWrong }; S.focus = "sms"; return render(); }
      S.busy = false; S.otp = { p: "sms", k: "ok" }; S.err = {}; S.msg = ""; render();
      setTimeout(function () { if (!S) return; S.otp = null; S.phoneVerified = true; render(); }, 800);
    } catch (e) { S.otp = null; fail(e); }
  }

  function changePhone() {
    S.phoneSent = false; S.phoneVerified = false; S.namesSaved = false; S.err = {}; S.msg = ""; S.cool = 0;
    render();
  }

  // ===== الاسم وكلمة المرور وإنشاء الحساب =====
  function saveNames() {
    S.err = {};
    S.first = String(S.first || "").trim();
    S.last = String(S.last || "").trim();
    if (!S.first) S.err.first = t.namesReq;
    if (!S.last) S.err.last = t.namesReq;
    if (Object.keys(S.err).length) return render();
    S.namesSaved = true; S.msg = "";
    render();
  }

  async function createAccount() {
    S.err = {};
    if (!S.google) {
      if (!pwStrong(S.p1)) S.err.pass = t.passWeak;
      if (S.p1 !== S.p2) S.err.pass2 = t.passMismatch;
      if (Object.keys(S.err).length) return render();
    }
    S.busy = true; render();
    try {
      var upd = { data: { first_name: S.first, last_name: S.last } };
      if (!S.google) upd.password = S.p1;
      var r = await opts.sb.auth.updateUser(upd);
      if (r.error) return fail(r.error);
      var s = await opts.sb.auth.getSession();
      var u = s && s.data && s.data.session ? s.data.session.user : null;
      if (u) {
        var ctry = null;
        try { ctry = (JSON.parse(localStorage.getItem("showbiz_state") || "{}") || {}).country || null; } catch (e) {}
        var cr = await opts.sb.from("customers").upsert({ id: u.id, email: u.email, first_name: S.first, last_name: S.last, phone: S.phone || null, country: ctry });
        if (cr.error) return fail(cr.error);
      }
      clearFlag();
      try { if (window.ShowbizCore && ShowbizCore.markLogin) ShowbizCore.markLogin(); } catch (e) {}
      finish();
    } catch (e) { fail(e); }
  }

  // ===== الدخول وكلمة المرور المنسية =====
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
      clearFlag();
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

  // ===== Google =====
  // يفتح Google في نافذة منفصلة، فصفحة الموقع ما تتحول، وزر الرجوع ما يمر على اختيار الحساب
  async function googleSignIn() {
    S.msg = ""; S.busy = true; render();
    try { localStorage.setItem(GKEY, "1"); } catch (e) {}
    var w = null;
    try { w = window.open("", "sba_google", "width=480,height=680"); } catch (e) { w = null; }
    if (!w) { console.warn("[ShowbizAuth] popup blocked, using redirect"); return googleRedirect(); }
    try {
      var r = await opts.sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.href, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } } });
      if (r.error || !r.data || !r.data.url) { console.error("[ShowbizAuth] oauth start failed", r.error && r.error.message); try { w.close(); } catch (e) {} clearFlag(); return fail(r.error || {}); }
      w.location.href = r.data.url;
      waitForGoogle(w, 0);
    } catch (e) { console.error("[ShowbizAuth] oauth exception", e && e.message); try { w.close(); } catch (x) {} clearFlag(); fail(e); }
  }

  async function googleRedirect() {
    try {
      var r = await opts.sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.href, queryParams: { prompt: "select_account" } } });
      if (r.error) { clearFlag(); return fail(r.error); }
    } catch (e) { clearFlag(); fail(e); }
  }

  // ينتظر الجلسة من نافذة Google. إذا وصلت نكمل داخل النافذة الرئيسية
  function waitForGoogle(w, n) {
    setTimeout(async function () {
      if (!card || !S) return; // النافذة انقفلت
      try {
        var s = await opts.sb.auth.getSession();
        var u = s && s.data && s.data.session ? s.data.session.user : null;
        if (u) { console.info("[ShowbizAuth] session received from google window"); try { w.close(); } catch (e) {} return afterGoogle(u); }
      } catch (e) { console.error("[ShowbizAuth] getSession failed", e && e.message); }
      if (w.closed || n > 300) {
        console.warn("[ShowbizAuth] google window closed without a session");
        clearFlag();
        if (S) { S.busy = false; S.msg = t.googleClosed; S.msgOk = false; render(); }
        return;
      }
      waitForGoogle(w, n + 1);
    }, 1000);
  }

  // الحساب مكتمل إذا له صف في customers فيه الاسم والجوال والإيميل (ينحفظ بس عند «إنشاء الحساب»)
  function accountComplete(sb, u) {
    return window.ShowbizCore && ShowbizCore.accountComplete ? ShowbizCore.accountComplete(sb, u.id) : Promise.resolve(false);
  }

  // بعد دخول Google أو بعد تحميل الصفحة: إذا الحساب مكتمل نخلص، وإذا لا نفتح الخطوات الباقية من المكان اللي وقفت عنده
  async function afterGoogle(u) {
    if (!card || !S) return;
    if (await accountComplete(opts.sb, u)) {
      console.info("[ShowbizAuth] complete account, signing in");
      clearFlag();
      try { if (window.ShowbizCore && ShowbizCore.markLogin) ShowbizCore.markLogin(); } catch (e) {}
      return finish();
    }
    var md = u.user_metadata || {};
    var full = String(md.full_name || md.name || "").trim().split(/\s+/);
    S.busy = false; S.msg = ""; S.msgOk = false;
    S.mode = "signup";
    S.google = !!(u.app_metadata && u.app_metadata.provider === "google");
    S.emailVerified = true;
    S.email = u.email || "";
    S.phoneVerified = !!u.phone;
    S.phone = u.phone ? "+" + String(u.phone).replace(/^\+/, "") : "";
    S.first = md.first_name || md.given_name || full[0] || "";
    S.last = md.last_name || md.family_name || full.slice(1).join(" ") || "";
    S.namesSaved = !!(md.first_name && md.last_name);
    S.err = {};
    console.info("[ShowbizAuth] incomplete account, opening steps at", S.phoneVerified ? "name" : "phone");
    render();
  }

  // ===== الإغلاق والإلغاء =====
  function requestClose() {
    if (progressed()) { S.confirmCancel = true; S.afterCancel = null; S.msg = ""; return render(); }
    close();
  }
  function goSignin() {
    if (progressed()) { S.confirmCancel = true; S.afterCancel = "signin"; S.msg = ""; return render(); }
    setMode("signin");
  }
  async function cancelYes() {
    var next = S.afterCancel;
    S.busy = true; render();
    await signOutQuick();
    clearFlag();
    S.busy = false;
    if (next === "signin") return setMode("signin");
    close();
    // نرجع الصفحة لحالتها بعد الخروج
    try { location.reload(); } catch (e) {}
  }

  function finish() {
    var done = opts && opts.onDone;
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

  // يبني الغلاف ويربط الأحداث، بدون ما يرسم شي
  function mount(o) {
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
    S = freshState(lang);
    S.mode = "signin";
    document.addEventListener("keydown", onKey);

    ov.addEventListener("click", function (e) { if (e.target === ov) requestClose(); });
    card.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (!b || !card.contains(b) || b.disabled) return;
      var a = b.getAttribute("data-act");
      if (a === "close") return requestClose();
      if (a === "start-signin") return setMode("signin");
      if (a === "start-signup") return setMode("choose");
      if (a === "go-signup") return setMode("choose");
      if (a === "choose-email") return setMode("signup");
      if (a === "go-signin") return goSignin();
      if (a === "mode") return setMode(b.getAttribute("data-m"));
      if (a === "cancel-yes") return cancelYes();
      if (a === "cancel-no") { S.confirmCancel = false; S.afterCancel = null; return render(); }
      if (a === "google") return googleSignIn();
      if (a === "send-email-code") return sendEmailCode();
      if (a === "resend-email") { if (cooldownLeft()) return; return sendEmailCode(); }
      if (a === "verify-email") return verifyEmail();
      if (a === "change-email") return changeEmail();
      if (a === "dial-toggle" || a === "dial-pick") {
        var typed = fromInput("sbaPhone"); if (typed !== null) S.phoneNum = digitsOnly(typed);
        if (a === "dial-toggle") S.dialOpen = !S.dialOpen;
        else { S.dial = b.getAttribute("data-c"); S.dialOpen = false; }
        return render();
      }
      if (a === "send-phone") return sendPhoneCode();
      if (a === "resend-phone") { if (cooldownLeft()) return; return sendPhoneCode(); }
      if (a === "verify-phone") return verifyPhone();
      if (a === "change-phone") return changePhone();
      if (a === "save-names") return saveNames();
      if (a === "change-names") { S.namesSaved = false; S.err = {}; S.msg = ""; return render(); }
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
      if (el.dataset && el.dataset.f) {
        S[el.dataset.f] = el.value;
        if (el.dataset.f === "p1") paintPw();
        return;
      }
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
      el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
      if (S.otp && S.otp.k === "err") { S.otp = null; var bx = el.closest(".sba-codes"); if (bx) bx.classList.remove("is-err"); }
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
  }

  function open(o) {
    mount(o);
    render();
  }

  // يُستدعى عند تحميل الصفحة. داخل نافذة Google تقفل نفسها بعد ما تحفظ الجلسة،
  // وفي النافذة الرئيسية (لو رجعت بالتحويل العادي) تكمل الخطوات الباقية
  async function resume(o) {
    if (!o || !o.sb) return;
    if (window.name === "sba_google") {
      try { await o.sb.auth.getSession(); } catch (e) {}
      try { window.close(); } catch (e) {}
      return;
    }
    clearFlag();
    try {
      var s = await o.sb.auth.getSession();
      var u = s && s.data && s.data.session ? s.data.session.user : null;
      console.info("[ShowbizAuth] page load: session", !!u);
      if (!u) return;
      // حساب ما كمل بياناته: نفتح الخطوات الباقية
      if (await accountComplete(o.sb, u)) return;
      mount(o);
      await afterGoogle(u);
    } catch (e) { console.error("[ShowbizAuth] resume failed", e && e.message); }
  }

  // يبدأ تسجيل الدخول بجوجل من أي صفحة، ويفتح الخطوات الباقية داخل النافذة
  function startGoogle(o) {
    mount(o);
    googleSignIn();
  }

  window.ShowbizAuth = { open: open, close: close, resume: resume, startGoogle: startGoogle };
})();
