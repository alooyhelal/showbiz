/* شعارات العملات كرسم متجه (SVG) بلون النص الحالي، وتعرض الرمز أو الشعار حسب اللغة.
   ShowbizCur.sym(code, country, lang)   -> الرمز أو الشعار اللي يطلع بعد الرقم
   ShowbizCur.label(code, country, lang) -> النص في قائمة التفضيلات */
(function () {
  var LOGO = {
    SA: '<svg class="curlogo" viewBox="0 0 89 100" aria-hidden="true"><path fill-rule="evenodd" d="M88 81 L83 83 L79 83 L78 84 L74 84 L73 85 L65 86 L60 88 L56 88 L54 91 L53 98 L52 99 L54 98 L58 98 L59 97 L63 97 L68 95 L77 94 L82 92 L85 92 L87 88ZM62 6 L59 7 L52 14 L52 45 L50 47 L46 47 L45 48 L42 48 L41 47 L41 0 L31 9 L31 50 L30 51 L27 51 L22 53 L18 53 L17 54 L9 55 L7 57 L6 62 L5 63 L5 66 L7 66 L8 65 L16 64 L21 62 L30 61 L31 62 L31 74 L28 76 L24 76 L19 78 L15 78 L14 79 L10 79 L9 80 L5 80 L3 81 L1 85 L0 91 L31 85 L36 80 L41 72 L41 59 L45 57 L49 57 L50 56 L52 57 L52 77 L56 77 L61 75 L65 75 L66 74 L75 73 L80 71 L84 71 L86 69 L88 60 L82 61 L81 62 L77 62 L76 63 L72 63 L71 64 L67 64 L66 65 L63 65 L62 64 L62 55 L64 53 L85 49 L88 41 L88 38 L87 39 L79 40 L78 41 L74 41 L73 42 L65 43 L64 44 L62 43Z"/></svg>',
    OM: '<svg class="curlogo" viewBox="0 0 192 100" aria-hidden="true"><path fill-rule="evenodd" d="M190 49 L84 49 L78 43 L77 40 L75 38 L75 33 L79 28 L83 26 L94 26 L95 27 L97 27 L107 33 L118 44 L119 39 L121 35 L122 28 L124 24 L124 20 L125 19 L125 15 L118 8 L108 2 L105 2 L100 0 L93 0 L86 3 L81 8 L77 14 L70 29 L70 33 L69 34 L69 38 L68 39 L68 48 L67 49 L32 49 L30 51 L29 54 L27 56 L26 59 L20 68 L75 68 L81 76 L82 79 L81 80 L11 80 L1 98 L59 98 L60 99 L159 99 L170 80 L133 80 L132 79 L127 78 L124 76 L122 76 L110 69 L111 68 L179 68 L190 51Z"/></svg>',
    AE: '<svg class="curlogo" viewBox="0 0 115 100" aria-hidden="true"><path fill-rule="evenodd" d="M11 0 L14 6 L14 10 L15 11 L15 34 L14 35 L3 35 L0 33 L0 37 L4 43 L6 44 L14 44 L15 45 L15 54 L14 55 L3 55 L0 53 L0 57 L4 63 L6 64 L14 64 L15 65 L15 89 L11 99 L54 99 L55 98 L66 97 L78 92 L88 84 L93 77 L98 64 L111 64 L114 66 L114 62 L110 56 L108 55 L100 55 L99 54 L99 45 L100 44 L111 44 L114 46 L114 42 L112 38 L108 35 L98 35 L91 19 L82 10 L76 6 L65 2 L55 1 L54 0ZM29 94 L29 65 L30 64 L80 64 L81 65 L81 68 L76 80 L74 83 L66 90 L56 94 L51 94 L50 95 L30 95ZM29 45 L30 44 L81 44 L82 45 L83 50 L81 55 L30 55 L29 54ZM29 5 L30 4 L52 4 L53 5 L57 5 L65 8 L68 10 L77 20 L78 24 L80 27 L81 34 L80 35 L30 35 L29 34Z"/></svg>'
  };
  // الرموز اللي تطلع كشعار أو كلمة لوحدها (بدون رمز ISO بعدها)
  var ALONE = { SA: true, OM: true, AE: true };
  function sym(code, c, lang) {
    var ar = lang !== "en";
    if (code === "SA" || code === "OM") return ar ? LOGO[code] : c.iso;
    if (code === "AE") return ar ? "درهم إماراتي" : LOGO.AE;
    return ar ? c.sym.ar : c.sym.en;
  }
  // التفضيلات: كل عملة لها زوجين ثابتين (الرمز والكود). بالعربي: A · B، وبالإنجليزي تنعكس: B · A
  function label(code, c, lang) {
    var A, B;
    if (code === "SA" || code === "OM") { A = LOGO[code]; B = c.iso; }
    else if (code === "AE") { A = c.sym.ar; B = LOGO.AE; }
    else { A = c.sym.ar; B = c.iso; }
    return lang === "en" ? B + " · " + A : A + " · " + B;
  }
  try { var st = document.createElement("style"); st.textContent = ".curlogo{height:1em;width:auto;vertical-align:-.12em;display:inline-block;fill:currentColor}"; document.head.appendChild(st); } catch (e) {}
  // نص عادي بدون شعار (للخيارات والنصوص اللي ما تقدر تعرض صورة): بالعربي الرمز، بالإنجليزي الكود
  function text(code, c, lang) {
    if (code === "USD") return "$";
    return lang === "en" ? c.iso : c.sym.ar;
  }
  window.ShowbizCur = { sym: sym, label: label, text: text };
})();
