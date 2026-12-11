# سكربت تصميم إعلانات شوبيز بالذكاء الاصطناعي (12 إعلان)

## طريقة الاستخدام
1. انسخ **الأساس المشترك** وحطه قبل وصف كل إعلان، في أي أداة صور (ChatGPT أو Midjourney أو Ideogram أو غيرها).
2. اطلب المقاس المكتوب لكل إعلان. إذا الأداة ما تدعم المقاس بالضبط، اختر أقرب نسبة (المكتوبة بين قوسين) وقص الصورة بعدين للمقاس.
3. كل إعلان له نسخة عربية ونسخة إنجليزية. ارفع العربي في خانة «عربي» والإنجليزي في خانة «إنجليزي» من لوحة التحكم > اعلانات الموقع العامة.
4. أدوات الصور أحياناً تخرّب الكتابة العربية. إذا طلعت الحروف غلط، اطلب الصورة **بدون أي كتابة** (أضف للسكربت: `no text, no letters`) وحط الكتابة بنفسك في Canva بخط IBM Plex Sans Arabic.
5. الصيغة PNG أو JPG أو WEBP، والحجم أقل من 5MB.

## المقاسات
| المكان | العدد | المقاس | النسبة |
|---|---|---|---|
| البانر المتحرك فوق | 3 | 1200×500 بكسل | 12:5 (أو 21:9) |
| الشبكة 4 صور (الأطفال، مستلزمات الشعر، الألعاب، القرطاسية) | 4 | 800×600 بكسل | 4:3 |
| صورتين أدوات المطبخ | 2 | 800×600 بكسل | 4:3 |
| 3 صور (البنات، مستلزمات الشعر، القرطاسية) | 3 | 600×800 بكسل | 3:4 |

**المنطقة الآمنة:** في البانر خل الكتابة بعيد 150 بكسل عن الطرفين اليمين واليسار، لأن أسهم التنقل تكون فوقها. وفي باقي الصور خل الكتابة بعيد 48 بكسل عن الحواف.

## ألوان الموقع
| اللون | الكود |
|---|---|
| خوخي (الأساسي) | `#D9734E` |
| خوخي غامق | `#C2603C` |
| خوخي فاتح | `#F0B49B` |
| فحمي | `#2B2B2B` |
| كريمي | `#FBF6F2` |
| أبيض | `#FFFFFF` |

---

## الأساس المشترك (انسخه قبل كل إعلان)
```
Modern, premium e-commerce advertising banner for an online store called "SHOWBIZ".
Brand palette ONLY: peach #D9734E, dark peach #C2603C, soft peach #F0B49B, charcoal #2B2B2B, cream #FBF6F2, white #FFFFFF. No other dominant colors.
Style: clean minimal layout, soft studio lighting, realistic product photography, gentle shadows, rounded shapes, subtle dot pattern and small four-point sparkle accents, large circular soft-peach shape behind the products, generous empty space for the headline.
Typography: bold modern sans-serif (IBM Plex Sans Arabic for Arabic, IBM Plex Sans for English), headline large and highly readable on a phone screen.
No watermark, no extra logos, no prices, no fake brand names on products, no people's faces.
```

---

## البانر المتحرك فوق (3 إعلانات، 1200×500)

### 1. عروض الموسم
```
Size 1200x500 px (aspect 12:5). Charcoal #2B2B2B background with a soft gradient.
Left half: a big peach price tag with a "%" symbol, surrounded by a few assorted products (a small toy, a hair dryer, a notebook) floating with soft shadows, on a large dark-peach circle.
Right half (text area, keep 150px away from the edges):
Arabic version text, right-aligned:
  small peach pill label: "عروض الموسم"
  headline in white: "خصومات الموسم وصلت"
  subline in light grey: "تشكيلة مختارة بأسعار أقل لفترة محدودة"
  peach rounded button: "تسوّق الآن"
English version: mirror the layout (products on the right, text left-aligned):
  label "Seasonal offers", headline "Season sale is here", subline "Selected picks at lower prices, for a limited time", button "Shop now".
Small "SHOWBIZ" wordmark at the bottom corner.
```

### 2. أبرز الفئات
```
Size 1200x500 px (aspect 12:5). Peach #D9734E background.
Left half: a neat 2x2 grid of cream rounded cards, each card shows one real product: a teddy bear, a hair dryer, colorful toy blocks, a cooking pot.
Right half (text area, keep 150px away from the edges):
Arabic version, right-aligned:
  charcoal pill label: "أبرز الفئات"
  headline in white: "كل اللي تحتاجه في مكان واحد"
  subline in cream: "أطفال، شعر، ألعاب، قرطاسية ومطبخ"
  charcoal rounded button: "اكتشف الفئات"
English version: mirror the layout:
  label "Top categories", headline "Everything you need in one place", subline "Kids, hair, toys, stationery and kitchen", button "Explore".
```

### 3. عروض عامة
```
Size 1200x500 px (aspect 12:5). Cream #FBF6F2 background.
Left half: a peach shopping bag next to a soft-peach gift box tied with a charcoal ribbon, on a large soft-peach circle.
Right half (text area, keep 150px away from the edges):
Arabic version, right-aligned:
  charcoal pill label: "عروض شوبيز"
  headline in charcoal: "عروض كل يوم"
  subline in warm grey: "منتجات منوّعة بأسعار تناسبك"
  peach rounded button: "تسوّق الآن"
English version: mirror the layout:
  label "Showbiz deals", headline "Deals every day", subline "A wide range at prices that suit you", button "Shop now".
```

---

## الشبكة 4 صور (800×600)
كل صورة: العنوان كبير فوق في جهة البداية (يمين للعربي، يسار للإنجليزي)، تحته خط خوخي قصير وسطر صغير، والمنتج في الزاوية المقابلة تحت فوق دائرة كبيرة، وسهم دائري صغير في الزاوية تحت.

### 4. الأطفال
```
Size 800x600 px (aspect 4:3). Peach #D9734E background.
Products: a cute cream teddy bear, a baby bottle and soft baby clothes, bottom corner on a dark-peach circle.
Arabic: headline "الأطفال" in white, subline "كل ما يحتاجه طفلك", right-aligned at the top.
English: headline "Kids", subline "Everything your little one needs", left-aligned at the top.
```

### 5. مستلزمات الشعر
```
Size 800x600 px (aspect 4:3). Charcoal #2B2B2B background.
Products: a peach hair dryer, a wide-tooth comb and a round brush, bottom corner on a soft dark-peach circle.
Arabic: headline "مستلزمات الشعر" in white, subline "عناية وتصفيف".
English: headline "Hair Essentials", subline "Care & styling".
```

### 6. الألعاب
```
Size 800x600 px (aspect 4:3). Charcoal #2B2B2B background.
Products: stacked wooden toy blocks in peach and cream with simple shapes (star, circle, triangle), a small ball, a toy car, bottom corner.
Arabic: headline "الألعاب" in white, subline "لعب ومرح وتعلّم".
English: headline "Toys", subline "Play, fun & learning".
```

### 7. القرطاسية
```
Size 800x600 px (aspect 4:3). Peach #D9734E background.
Products: a charcoal spiral notebook, pencils, a ruler and colored markers, bottom corner on a dark-peach circle.
Arabic: headline "القرطاسية" in white, subline "جاهزين للمدرسة".
English: headline "Stationery", subline "Ready for school".
```

---

## صورتين أدوات المطبخ (800×600)

### 8. أدوات المطبخ (القدور)
```
Size 800x600 px (aspect 4:3). Cream #FBF6F2 background.
Products: a peach cooking pot with lid and light steam, a frying pan, bottom corner on a soft-peach circle.
Arabic: headline "أدوات المطبخ" in charcoal, subline "أواني وقدور للطبخ".
English: headline "Kitchenware", subline "Pots & cookware".
```

### 9. أدوات المطبخ (الأدوات)
```
Size 800x600 px (aspect 4:3). Peach #D9734E background.
Products: a cream utensil holder with a whisk, spatula and wooden spoon, a cutting board, bottom corner on a dark-peach circle.
Arabic: headline "أدوات المطبخ" in white, subline "أدوات تسهّل شغلك".
English: headline "Kitchen Tools", subline "Tools that make cooking easy".
```

---

## 3 صور (600×800 طولية)
العنوان فوق على سطرين بالكثير، والمنتج في النص تحت، والسهم في الزاوية تحت.

### 10. البنات
```
Size 600x800 px (aspect 3:4, portrait). Charcoal #2B2B2B background.
Products: a peach hair bow, a small girls' handbag and cute accessories, lower half on a dark-peach circle.
Arabic: headline "البنات" in white, subline "إكسسوارات وموضة".
English: headline "Girls", subline "Accessories & style".
```

### 11. مستلزمات الشعر (ربطات)
```
Size 600x800 px (aspect 3:4, portrait). Peach #D9734E background.
Products: cream and charcoal scrunchies, hair clips and claw clips, lower half on a dark-peach circle.
Arabic: headline "مستلزمات الشعر" in white (two lines), subline "ربطات وإكسسوارات".
English: headline "Hair Essentials" (two lines), subline "Ties & clips".
```

### 12. القرطاسية (حقائب)
```
Size 600x800 px (aspect 3:4, portrait). Cream #FBF6F2 background.
Products: a peach school backpack with a pencil case and a few pencils, lower half on a soft-peach circle.
Arabic: headline "القرطاسية" in charcoal, subline "حقائب وأدوات".
English: headline "Stationery", subline "Bags & supplies".
```

---

## أسماء الملفات الجاهزة في الموقع
التصاميم الحالية في `assets/ads/ar` و`assets/ads/en`:
`hero-1` `hero-2` `hero-3` (البانر)، `g1-1` إلى `g1-4` (الشبكة 4)، `g2-1` `g2-2` (المطبخ)، `g3-1` إلى `g3-3` (الثلاث).
