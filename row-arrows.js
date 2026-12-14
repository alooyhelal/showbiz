// أسهم الصفوف اللي تنسحب يمين ويسار: تطلع بالأجهزة اللي فيها ماوس بس (اللابتوب)، وكل سهم يختفي إذا وصل الصف لآخره من جهته
(function () {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var SEL = ".hs, .hz-row, .tiles";
  var layer = document.createElement("div");
  layer.className = "rarw-layer";
  layer.setAttribute("aria-hidden", "true");
  var st = document.createElement("style");
  st.textContent =
    ".rarw-layer{position:absolute;top:0;left:0;width:0;height:0;z-index:30}" +
    ".rarw{position:absolute;width:38px;height:38px;margin-top:-19px;display:flex;align-items:center;justify-content:center;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(24,25,28,.92);color:#f2eee8;box-shadow:0 4px 14px rgba(0,0,0,.35);cursor:pointer;transition:opacity .15s,transform .15s}" +
    ".rarw:hover{transform:scale(1.08);border-color:var(--orange,#e8743b);color:var(--orange,#e8743b)}" +
    ".rarw svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}";
  document.head.appendChild(st);
  var CH = { l: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', r: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>' };
  var pool = [];
  function btn(i) {
    if (!pool[i]) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "rarw"; b.tabIndex = -1;
      b.addEventListener("click", function () {
        var el = b._row; if (!el) return;
        el.scrollBy({ left: (b._side === "l" ? -1 : 1) * Math.max(200, el.clientWidth * 0.8), behavior: "smooth" });
      });
      layer.appendChild(b); pool[i] = b;
    }
    return pool[i];
  }
  var raf = 0;
  function draw() {
    raf = 0;
    if (!layer.isConnected) document.body.appendChild(layer);
    var n = 0, H = innerHeight, sx = scrollX, sy = scrollY;
    document.querySelectorAll(SEL).forEach(function (el) {
      var max = el.scrollWidth - el.clientWidth;
      if (max < 4) return;
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H || r.width < 60) return;
      var cs = getComputedStyle(el);
      if (cs.overflowX !== "auto" && cs.overflowX !== "scroll") return;
      var sl = el.scrollLeft, rtl = cs.direction === "rtl";
      var leftRoom = rtl ? max + sl : sl, rightRoom = rtl ? -sl : max - sl;
      var y = sy + r.top + r.height / 2;
      // صف فيه أيقونة وتحتها اسم (الفئات): السهم بنص الأيقونة مو بنص الصف
      var f = el.classList.contains("hz-row") && el.firstElementChild, ic = f && f.querySelector("img, svg");
      if (ic) { while (ic.parentElement && ic.parentElement !== f) ic = ic.parentElement; var ir = ic.getBoundingClientRect(), fr = f.getBoundingClientRect(); if (ic !== f && ir.height > 20 && ir.height < fr.height - 8) y = sy + ir.top + ir.height / 2; }
      if (leftRoom > 4) { var a = btn(n++); a._row = el; if (a._side !== "l") a.innerHTML = CH.l; a._side = "l"; a.style.left = (sx + r.left - 6) + "px"; a.style.top = y + "px"; a.style.display = "flex"; }
      if (rightRoom > 4) { var c = btn(n++); c._row = el; if (c._side !== "r") c.innerHTML = CH.r; c._side = "r"; c.style.left = (sx + r.right - 32) + "px"; c.style.top = y + "px"; c.style.display = "flex"; }
    });
    for (var i = n; i < pool.length; i++) pool[i].style.display = "none";
  }
  function soon() { if (!raf) raf = requestAnimationFrame(draw); }
  addEventListener("scroll", soon, { capture: true, passive: true });
  addEventListener("resize", soon);
  addEventListener("load", soon);
  new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (!layer.contains(ms[i].target) && ms[i].target !== layer) { soon(); return; } }).observe(document.body, { childList: true, subtree: true });
  setInterval(soon, 1500);
  soon();
})();
