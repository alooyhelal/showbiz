# رقم النسخة: يتحدّث مع كل PR عشان الزائر يشوف آخر نسخة مباشرة
# الاستخدام (من مجلد المشروع):  python tools/stamp_build.py v188
# - يكتب build.json بالرقم الجديد
# - يحط في كل صفحة HTML سكربت صغير: يقرأ build.json من السيرفر بدون كاش، ولو الرقم أجدد من الصفحة تتحدّث مرة وحدة
# - يضيف ?v=الرقم لملفات js و css المحلية، عشان المتصفح ما يستخدم نسخة قديمة منها
import glob, json, os, re, sys

v = sys.argv[1] if len(sys.argv) > 1 else ""
if not re.fullmatch(r"v\d+", v):
    sys.exit("اكتب رقم النسخة، مثلاً: python tools/stamp_build.py v188")
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# الصفحة تبقى مخفية لين يتأكد إنها آخر نسخة (بحد أقصى ثانية ونص)، عشان ما تطلع النسخة القديمة وبعدها تتبدّل
SNIP = ('<!--sb-build--><script>window.SB_BUILD="%s";(function(){var h=document.documentElement,s=function(){h.style.visibility=""};try{'
        'h.style.visibility="hidden";setTimeout(s,1500);'
        'var u=new URL(location.href);if(u.searchParams.has("_v")){u.searchParams.delete("_v");history.replaceState(null,"",u.pathname+u.search+u.hash);}'
        'fetch("build.json?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){'
        'var k="sb_build_reload";if(!j||!j.v||j.v===window.SB_BUILD||sessionStorage.getItem(k)===j.v)return s();'
        'sessionStorage.setItem(k,j.v);var n=new URL(location.href);n.searchParams.set("_v",j.v);location.replace(n.href);'
        '}).catch(s);}catch(e){s()}})();</script><!--/sb-build-->') % v

asset = re.compile(r'((?:src|href)=")((?![a-z]+:|//|#)[^"?#]+\.(?:js|css))(\?v=[^"]*)?(")')
for path in sorted(glob.glob(os.path.join(root, "*.html"))):
    s = open(path, encoding="utf-8").read()
    o = s
    s = re.sub(r"<!--sb-build-->.*?<!--/sb-build-->\n?", "", s, flags=re.S)
    m = re.search(r"<meta charset=[^>]*>\n?", s, re.I) or re.search(r"<head[^>]*>\n?", s, re.I)
    s = s[:m.end()] + SNIP + "\n" + s[m.end():]
    s = asset.sub(lambda x: x.group(1) + x.group(2) + "?v=" + v + x.group(4), s)
    if s != o:
        open(path, "w", encoding="utf-8", newline="").write(s)
        print("stamped", os.path.basename(path))
open(os.path.join(root, "build.json"), "w", encoding="utf-8").write(json.dumps({"v": v}) + "\n")
print("build.json =", v)
