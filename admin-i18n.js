/* لغة لوحة التحكم: عربي (الأساسي) أو إنجليزي.
   الإنجليزي يقلب اللوحة من اليسار لليمين ويترجم كل نصوصها من القاموس تحت.
   أي نص جديد في اللوحة: أضف ترجمته هنا. الأرقام داخل النص تنكتب في القاموس كأي رقم وتنطابق تلقائياً. */
(function () {
  "use strict";
  var KEY = "sbadm_lang";
  var lang = "ar";
  try { lang = localStorage.getItem(KEY) === "en" ? "en" : "ar"; } catch (e) {}
  var root = document.documentElement;
  root.lang = lang;
  root.dir = lang === "en" ? "ltr" : "rtl";

  var D = {
    // الدخول
    "تسجيل الدخول": "Sign in",
    "أدخل بيانات حساب لوحة التحكم للمتابعة.": "Enter your dashboard account details to continue.",
    "إنشاء كلمة المرور": "Create password",
    "اكتب كلمة مرور لحسابك (8 أحرف على الأقل)": "Choose a password for your account (at least 8 characters)",
    "البريد الإلكتروني": "Email",
    "البريد الإلكتروني *": "Email *",
    "كلمة المرور": "Password",
    "أدخل كلمة المرور": "Enter password",
    "إظهار كلمة المرور": "Show password",
    "إخفاء كلمة المرور": "Hide password",
    "نسيت كلمة المرور؟": "Forgot password?",
    "إلغاء": "Cancel",
    "دخول": "Sign in",
    "كلمة المرور الجديدة": "New password",
    "تأكيد كلمة المرور": "Confirm password",
    "حفظ كلمة المرور": "Save password",
    "انتهت مدة الجلسة (ساعة)، سجّل دخولك من جديد": "Your session expired (1 hour). Please sign in again",
    "الرابط منتهي، اطلب رابطاً جديداً من نسيت كلمة المرور": "The link has expired. Request a new one from Forgot password",
    "اكتب بريدك الإلكتروني أولاً": "Enter your email first",
    "إذا كان الحساب موجوداً، وصلك بريد فيه رابط إنشاء كلمة المرور": "If the account exists, you'll get an email with a link to set your password",
    "كلمة المرور لازم تكون 8 أحرف على الأقل": "Password must be at least 8 characters",
    "كلمتا المرور غير متطابقتين": "Passwords don't match",
    "تعذر الحفظ، اطلب رابطاً جديداً": "Couldn't save. Request a new link",
    "تم حفظ كلمة المرور، سجّل الدخول الآن": "Password saved. Sign in now",
    "الدخول مقفول مؤقتاً، جرّب بعد 5 ثانية": "Sign-in is locked. Try again in 5 seconds",
    "اكتب البريد وكلمة المرور": "Enter your email and password",
    "جاري التحقق...": "Checking...",
    "تم قفل الدخول دقيقتين بعد محاولات كثيرة": "Sign-in locked for 2 minutes after too many attempts",
    "بيانات الدخول غير صحيحة": "Incorrect sign-in details",
    "ما قدرنا نتحقق من صلاحية الحساب، جرّب مرة ثانية": "Couldn't verify account access. Try again",
    "ما قدرنا نوصل للخادم، جرّب مرة ثانية": "Couldn't reach the server. Try again",
    "تم تسجيل الخروج": "Signed out",
    "انتهت الجلسة، سجّل الدخول من جديد": "Session ended. Please sign in again",
    "انتهت مهلة الطلب، جرّب مرة ثانية": "The request timed out. Try again",
    "انتهت الجلسة": "Session ended",

    // الهيكل
    "لوحة التحكم | Showbiz": "Dashboard | Showbiz",
    "فتح القائمة": "Open menu",
    "القائمة": "Menu",
    "إغلاق": "Close",
    "تأكيد": "Confirm",
    "تحديث البيانات": "Refresh data",
    "تحديث": "Refresh",
    "بيانات الحساب": "Account details",
    "عرض الموقع": "View site",
    "تسجيل الخروج": "Sign out",
    "تغيير اللغة": "Change language",
    "الرئيسية": "Home",
    "المتجر": "Store",
    "المنتجات": "Products",
    "الفئات": "Categories",
    "الإعلانات": "Ads",
    "إعلانات الموقع": "Site ads",
    "الإعلانات المتحركة": "Moving ads",
    "المبيعات": "Sales",
    "الطلبات": "Orders",
    "الزبائن": "Customers",
    "الإعدادات": "Settings",
    "اعدادات المتجر": "Store settings",
    "إدارة وضع الصيانة": "Maintenance mode",
    "الفوتر (Footer)": "Footer",
    "تواصل معنا": "Contact us",
    "الحساب و الصلاحيات": "Account & permissions",
    "الحساب والصلاحيات": "Account & permissions",
    "تعذر تحميل القسم:": "Couldn't load this section:",
    "بعض البيانات ما انحملت": "Some data didn't load",
    "جاري التحميل...": "Loading...",
    "غالباً لازم تشغّل ملف": "You probably need to run the file",
    "في Supabase SQL Editor.": "in the Supabase SQL Editor.",
    "هذا القسم قيد البناء، وبيتفعّل في التحديث الجاي.": "This section is under construction and will be enabled in the next update.",
    "نعم": "Yes",
    "لا": "No",
    "نعم، احذف": "Yes, delete",
    "حذف": "Delete",
    "حفظ": "Save",
    "إضافة": "Add",
    "+ إضافة": "+ Add",
    "تعديل": "Edit",
    "إظهار": "Show",
    "إخفاء": "Hide",
    "مخفي": "Hidden",
    "ظاهر": "Visible",
    "إظهار أو إخفاء": "Show or hide",
    "تم الحفظ": "Saved",
    "تم التحديث": "Updated",
    "تعذر الحفظ:": "Couldn't save:",
    "تعذر التحديث:": "Couldn't update:",
    "تعذر الحذف:": "Couldn't delete:",
    "تعذر الإضافة:": "Couldn't add:",
    "التفاصيل": "Details",
    "الكل": "All",

    // الرئيسية
    "أهلاً بك": "Welcome",
    "ملخص سريع للمتجر.": "A quick summary of the store.",
    "المنتجات الظاهرة": "Visible products",
    "المنتجات المخفية": "Hidden products",
    "جدول الطلبات ما انوصل له:": "Couldn't reach the orders table:",

    // المنتجات
    "انتهت مهلة جلب منتجات CJ (أكثر من 45 ثانية). حدّث الصفحة بعد شوي": "Loading CJ products timed out (over 45 seconds). Refresh the page shortly",
    "تعذر جلب منتجات CJ:": "Couldn't load CJ products:",
    "تعذر جلب منتجات CJ": "Couldn't load CJ products",
    "تعذر تحديث منتجات CJ، وهذي آخر نسخة محفوظة:": "Couldn't refresh CJ products. Showing the last saved list:",
    "الوسيط رجّع قائمة فاضية": "The worker returned an empty list",
    "الظاهرة": "Visible",
    "المخفية": "Hidden",
    "لا توجد فئة": "No category",
    "متأكد من إخفاء هذا المنتج؟": "Hide this product?",
    "تصفية": "Filter",
    "معلومات المنتج": "Product info",
    "الصور والفيديو": "Photos and video",
    "الخيارات والأسعار": "Options and prices",
    "الوصف بالعربي": "Arabic description",
    "الوصف بالإنجليزي": "English description",
    "غلاف": "Cover",
    "تعيين كغلاف": "Set as cover",
    "الصورة": "Image",
    "تطلع بدون حفظ؟ التعديلات بتروح.": "Leave without saving? Your changes will be lost.",
    "تم الحفظ، والفئات غير منشورة": "Saved. Categories aren't published yet",
    "بعض منتجات CJ ما وصلت:": "Some CJ products didn't load:",
    "انتهت مهلة جلب منتجات CJ": "Loading CJ products timed out",
    "كلها من CJ. التعديلات تنحفظ في قاعدة البيانات، والمنتج المخفي ما يظهر للزبون.": "All from CJ. Changes are saved to the database, and hidden products aren't shown to customers.",
    "ما فيه منتجات تطابق الفلترة": "No products match the filter",
    "تعرض أول 60 منتج، ضيّق البحث لتشوف الباقي": "Showing the first 60 products. Narrow the search to see more",
    "ابحث بالاسم أو رقم المنتج": "Search by name or product ID",
    "فلترة": "Filter",
    "بدون فئة": "No category",
    "الاسم الأصلي:": "Original name:",
    "الاسم بالعربي": "Arabic name",
    "الاسم بالإنجليزي": "English name",
    "رابط الصورة (https فقط)": "Image link (https only)",
    "هامش الربح %": "Profit margin %",
    "شحن إضافي (USD)": "Extra shipping (USD)",
    "يظهر تحت الفئات (يصح أكثر من فئة)": "Shows under categories (more than one allowed)",
    "ما فيه فئات بعد": "No categories yet",
    "سعر تقريبي: $": "Approx. price: $",
    "· سعر CJ: $": "· CJ price: $",
    "رابط الصورة لازم يبدأ بـ https://": "Image link must start with https://",
    "تم حفظ المنتج": "Product saved",
    "إخفاء هذا المنتج؟ ما يظهر للزبون أبداً حتى ترجعه.": "Hide this product? Customers won't see it until you show it again.",
    "تم إخفاء المنتج": "Product hidden",
    "تم إظهار المنتج": "Product shown",

    // الفئات
    "الأقسام والفئات": "Sections & categories",
    "الأقسام": "Sections",
    "كل الفئات": "All categories",
    "خط فاصل": "Divider",
    "كل المنتجات": "All products",
    "العروض": "Offers",
    "ثابت": "Static",
    "قسم ثابت": "Locked item",
    "الفروع": "Subcategories",
    "تحرير الترتيب": "Edit order",
    "إضافة فرعية": "Add subcategory",
    "اسحب لترتيب التصنيف": "Drag to reorder",
    "غير منشور": "Unpublished",
    "مخفية مع منتجاتها": "Hidden with products",
    "مخفية": "Hidden",
    "ظاهرة": "Visible",
    "مخفي مع منتجاته": "Hidden with products",
    "إخفاء القسم": "Hide section",
    "إخفاء مع منتجاته": "Hide with its products",
    "إخفاء الفئة": "Hide category",
    "إخفاء الفئة مع منتجاتها": "Hide category with its products",
    "إخفاء كل المنتجات من الموقع؟": "Hide all products from the site?",
    "إخفاء الفئة مع كل منتجاتها؟ المنتجات تبقى في الفئات الأخرى وفي كل المنتجات.": "Hide the category with all its products? They stay in other categories and in All products.",
    "نشر التعديلات": "Publish changes",
    "كل شي منشور": "Everything is published",
    "فيه 3 تعديل غير منشور": "3 unpublished changes",
    "ما انحملت كل البيانات، حدّث الصفحة وحاول مرة ثانية": "Not all data loaded. Refresh the page and try again",
    "لا يوجد أي تعديلات لم يتم نشرها": "There are no unpublished changes",
    "تعذر النشر:": "Couldn't publish:",
    "تم النشر بنجاح": "Published",
    "تعذر حفظ الترتيب:": "Couldn't save the order:",
    "تم حفظ الترتيب (غير منشور)": "Order saved (unpublished)",
    "تعذر الترتيب": "Couldn't reorder",
    "إضافة قسم": "Add section",
    "إضافة فئة": "Add category",
    "الرابط (اختياري)": "Link (optional)",
    "مثلاً: سيارات": "e.g. سيارات",
    "مثلاً: Cars": "e.g. Cars",
    "تعديل الاسم": "Edit name",
    "الاسم بالعربي مطلوب": "Arabic name is required",
    "اسم الفئة بالعربي مطلوب": "Arabic category name is required",
    "هذا الرابط مستخدم، غيّره": "This link is taken. Change it",
    "تمت الإضافة (غير منشورة)": "Added (unpublished)",
    "تم حفظ الاسم": "Name saved",
    "حذف من الفئات والأقسام": "Delete from categories and sections",
    "حذف من الأقسام والفئات": "Delete from sections and categories",
    "حذف من الفئات فقط": "Delete from categories only",
    "حذف من الأقسام فقط": "Delete from sections only",
    "هل أنت متأكد أن تريد حذف هذه الفئة أو هذا القسم؟": "Are you sure you want to delete this category or section?",
    "تم الحذف، وينحذف من الموقع بعد النشر": "Deleted. It will be removed from the site after publishing",
    "ما فيه منتجات في هذه الفئة بعد": "No products in this category yet",
    "تحريك لأعلى": "Move up",
    "تحريك لأسفل": "Move down",
    "رجوع": "Back",
    "المحدد": "Selected",
    "غير المحدد": "Not selected",
    "المخفي": "Hidden",
    "تم الحفظ (غير منشور)": "Saved (unpublished)",
    "فيه تعديلات ما انحفظت. تطلع بدونها؟": "You have unsaved changes. Leave without saving?",
    "طلوع": "Leave",

    // إعلانات الموقع
    "الإعلانات الرئيسية": "Main ads",
    "التصنيفات": "Categories",
    "عربي": "Arabic",
    "إنجليزي": "English",
    "التصميم الافتراضي": "Default design",
    "تغيير الصورة": "Change image",
    "رفع صورة": "Upload image",
    "رابط عند الضغط (اختياري)": "Link on tap (optional)",
    "الشريحة رقم 1": "Slide 1",
    "حذف الشريحة": "Delete slide",
    "+ إضافة شريحة": "+ Add slide",
    "تصنيف رقم 1": "Category 1",
    "الصورة 1": "Image 1",
    "عدد الصور": "Number of images",
    "+ تصنيف جديد": "+ New category",
    "اسم التصنيف": "Category name",
    "تحريك للأعلى": "Move up",
    "تحريك للأسفل": "Move down",
    "نسخ التصنيف": "Duplicate category",
    "حذف التصنيف": "Delete category",
    "صورة أقل": "Fewer images",
    "صورة أكثر": "More images",
    "حفظ التعديلات": "Save changes",
    "فيه تعديلات ما انحفظت": "You have unsaved changes",
    "اختر صورة PNG أو JPG أو WEBP أو GIF": "Choose a PNG, JPG, WEBP or GIF image",
    "حجم الصورة لازم يكون أقل من 5MB": "Image must be under 5MB",
    "جاري رفع الصورة...": "Uploading image...",
    "تعذر رفع الصورة:": "Couldn't upload the image:",
    "تم رفع الصورة. اضغط حفظ التعديلات": "Image uploaded. Tap Save changes",
    "لازم تبقى شريحة وحدة على الأقل": "Keep at least one slide",
    "متأكد إنك تبي تحذف الشريحة رقم 1؟": "Delete slide 1?",
    "لازم يبقى تصنيف واحد على الأقل": "Keep at least one category",
    "رابط الضغط لازم يبدأ بـ https://": "The link must start with https://",
    "تم حفظ التعديلات": "Changes saved",

    // الإعلانات المتحركة
    "لكل الدول": "All countries",
    "لكل الدول (نص لكل دولة)": "All countries (text per country)",
    "إعلانات تتبدّل": "rotating ads",
    "2 إعلانات تتبدّل": "2 rotating ads",
    "فاضي": "Empty",
    "الإعلان": "Ad",
    "الإعلان 1": "Ad 1",
    "تنسيق خاص": "Custom style",
    "اسحب لتغيير المكان": "Drag to move",
    "مكان شريط فوق الهيدر": "Strip above the header",
    "الهيدر: الشعار والبحث": "Header: logo and search",
    "تحت الإعلانات الرئيسية": "Below main ads",
    "الفئات وعروض اليوم": "Categories and today's deals",
    "تحت الفئات": "Below categories",
    "تحت القسم 1": "Below section 1",
    "القسم 1: الخصومات": "Section 1: Discounts",
    "القسم 1: الفئات": "Section 1: Categories",
    "الخصومات": "Discounts",
    "متأكد إنك تبي تحذف هالإعلان؟": "Delete this ad?",
    "متأكد إنك تبي تحذف هالإعلان وكل اللي داخل مجموعته؟": "Delete this ad and everything in its group?",
    "انضاف للمجموعة، ويتبدّلون في نفس المكان": "Added to the group. They'll rotate in the same spot",
    "تعديل الإعلان": "Edit ad",
    "إضافة إعلان متحرك": "Add moving ad",
    "الدول": "Countries",
    "كل الدول": "All countries",
    "كل الدول (نص واحد)": "All countries (one text)",
    "حسب الدولة (نص لكل دولة)": "By country (text per country)",
    "النص عربي": "Arabic text",
    "النص إنجليزي (اختياري)": "English text (optional)",
    "مثلاً: توصيل مجاني لكل الطلبات": "e.g. توصيل مجاني لكل الطلبات",
    "شكل العنصر": "Element shape",
    "طريقة العرض": "Display",
    "السرعة": "Speed",
    "الحجم": "Size",
    "الوزن": "Weight",
    "الخط": "Font",
    "الخلفية": "Background",
    "لون الخط": "Text color",
    "درجة اللون": "Hue",
    "الفتاحة": "Lightness",
    "كود اللون": "Color code",
    "وقت انتهاء العدّاد": "Timer end",
    "يختفي بعد فترة": "Hide after a while",
    "يختفي في": "Hides at",
    "المعاينة": "Preview",
    "رجوع للطبيعي": "Reset to default",
    "اختر دولة وحدة على الأقل.": "Choose at least one country.",
    "اختر دولة وحدة على الأقل": "Choose at least one country",
    "اكتب النص عشان تشوف المعاينة": "Type the text to see the preview",
    "الكود لازم يكون مثل #D9734E": "Code must look like #D9734E",
    "اكتب النص العربي": "Enter the Arabic text",
    "اكتب النص العربي لـ:": "Enter the Arabic text for:",
    "اختر وقت انتهاء العدّاد": "Choose the timer end time",
    "اختر وقت الاختفاء": "Choose the hide time",
    "تم التعديل. اضغط حفظ التعديلات": "Edited. Tap Save changes",
    "انضاف في بداية الصفحة. اسحبه للمكان اللي تبيه، وبعدين اضغط حفظ التعديلات": "Added at the top of the page. Drag it where you want, then tap Save changes",
    "شريط كامل": "Full strip",
    "كبسولة": "Pill",
    "شريط مع أيقونة": "Strip with icon",
    "بطاقة": "Card",
    "شريط مع عدّاد": "Strip with timer",
    "متحرك": "Scrolling",
    "نبض": "Pulse",
    "بطيء": "Slow",
    "طبيعي": "Normal",
    "سريع": "Fast",
    "سريع جداً": "Very fast",
    "صغير": "Small",
    "كبير": "Large",
    "كبير جداً": "Very large",
    "عادي": "Regular",
    "عريض": "Bold",
    "خوخي": "Peach",
    "خوخي غامق": "Dark peach",
    "خوخي فاتح": "Light peach",
    "فحمي": "Charcoal",
    "كريمي": "Cream",
    "أبيض": "White",
    "البحرين": "Bahrain",
    "السعودية": "Saudi Arabia",
    "الإمارات": "UAE",
    "الكويت": "Kuwait",
    "قطر": "Qatar",
    "عُمان": "Oman",

    // الطلبات والزبائن
    "ما انقرأت الطلبات:": "Couldn't read orders:",
    "آخر 100 طلب. اضغط على الطلب لتغيير الحالة أو إضافة رقم التتبع.": "Last 100 orders. Tap an order to change its status or add a tracking number.",
    "التاريخ": "Date",
    "رقم الطلب": "Order no.",
    "الحالة": "Status",
    "الإجمالي": "Total",
    "التتبع": "Tracking",
    "ما فيه طلبات بعد": "No orders yet",
    "الطلب": "Order",
    "تم حفظ الطلب": "Order saved",
    "· الإجمالي:": "· Total:",
    "رقم التتبع": "Tracking number",
    "ما انقرأ الزبائن:": "Couldn't read customers:",
    "الاسم": "Name",
    "الجوال": "Mobile",
    "الإيميل": "Email",
    "ما فيه زبائن تطابق البحث": "No customers match the search",
    "زبون (أول 500)": "customers (first 500)",
    "ابحث بالاسم أو الجوال أو الإيميل": "Search by name, mobile or email",

    // الإعدادات
    "تنحفظ في قاعدة البيانات. الموقع يقراها عند التحديث.": "Saved to the database. The site reads them on refresh.",
    "رسوم الشحن لكل دولة": "Shipping fee per country",
    "الرمز مثل BH أو SA، والقيمة بعملة الدولة.": "Code like BH or SA, value in the country's currency.",
    "أسعار الصرف (مقابل الدولار)": "Exchange rates (per USD)",
    "مثل SAR = 3.75": "e.g. SAR = 3.75",
    "مثل SAR": "e.g. SAR",
    "شركات الشحن المسموحة": "Allowed shipping carriers",
    "اكتب كل شركة في سطر.": "One carrier per line.",
    "تم حفظ الإعدادات": "Settings saved",
    "+ دولة": "+ Country",
    "+ عملة": "+ Currency",
    "الرمز": "Code",
    "القيمة": "Value",
    "الصفحة الرئيسية للموقع": "Site home page",
    "صفحة التصفح وتفاصيل المنتج": "Browse and product pages",
    "السلة والدفع": "Cart and checkout",
    "سلة المشتريات وخطوات الدفع": "Shopping cart and checkout steps",
    "الحساب والطلبات": "Account and orders",
    "صفحات حساب العميل وطلباته": "Customer account and orders pages",
    "تسجيل الدخول وإنشاء الحساب": "Sign in and sign up",
    "صفحة التواصل": "Contact page",
    "في وضع الصيانة": "In maintenance",
    "يعمل بشكل طبيعي": "Running normally",
    "فعّل وضع الصيانة للموقع الذي تريد إيقافه مؤقتاً للزوار. المواقع غير المفعّلة تستمر بالعمل بشكل طبيعي.": "Turn on maintenance for any part you want to pause for visitors. The rest keeps running normally.",
    "لا يتم تطبيق أي تغيير على المواقع إلا بعد الضغط على حفظ ونشر التغييرات. جميع المواقع تكون خارج وضع الصيانة افتراضياً ما لم تحفظ حالة أخرى.": "Nothing changes on the site until you tap Save and publish. Everything is out of maintenance by default unless you save otherwise.",
    "حفظ ونشر التغييرات": "Save and publish",
    "تم حفظ ونشر التغييرات": "Saved and published",

    // الحساب
    "حسابات لوحة التحكم وصلاحياتها.": "Dashboard accounts and their permissions.",
    "إدارة الحسابات والصلاحيات والمعاينة من مكان واحد.": "Manage accounts, permissions and previews in one place.",
    "إدارة بيانات حسابك وصلاحياتك وأمان تسجيل الدخول": "Manage your account details, permissions and sign-in security",
    "· معاينة": "· Preview",
    "ارجع للحساب الأساسي أولاً": "Go back to the main account first",
    "تعذرت المعاينة:": "Couldn't open preview:",
    "تعذرت العودة، سجّل الدخول من جديد": "Couldn't go back. Please sign in again",
    "أنت في وضع المعاينة، ارجع للحساب الأساسي أولاً": "You're in preview mode. Go back to the main account first",
    "أنت الآن تعاين حساب": "You're previewing the account",
    ". تقدر ترجع للحساب الأساسي بدون تسجيل دخول.": ". You can return to the main account without signing in.",
    "العودة للحساب السابق": "Back to previous account",
    "الحساب الأساسي": "Main account",
    "تبديل الحساب": "Switch account",
    "تبديل الحسابات": "Switch accounts",
    "التبديل بين الحسابات": "Switching accounts",
    "الصلاحيات": "Permissions",
    "جميع الصلاحيات": "All permissions",
    "كل الصلاحيات": "All permissions",
    "صلاحية": "permissions",
    "الصلاحيات الممنوحة لهذا الحساب": "Permissions granted to this account",
    "لا توجد صلاحيات ممنوحة لهذا الحساب بعد.": "No permissions granted to this account yet.",
    "تعاين حساب أي مشرف إضافي بدون كلمة مروره، لتشوف صلاحياته كما يشوفها.": "Preview any extra admin's account without their password, to see it as they do.",
    "جاري تحميل الحسابات...": "Loading accounts...",
    "اسم الحساب الظاهر": "Display name",
    "رقم الهاتف": "Phone number",
    "تغيير رقم الهاتف": "Change phone number",
    "إرسال رمز التحقق": "Send verification code",
    "رمز التحقق (OTP)": "Verification code (OTP)",
    "تأكيد الرقم": "Confirm number",
    "حفظ بيانات الحساب": "Save account details",
    "تغيير كلمة المرور": "Change password",
    "كلمة المرور الحالية": "Current password",
    "كلمة المرور الجديدة (8 أحرف على الأقل)": "New password (at least 8 characters)",
    "تأكيد كلمة المرور الجديدة": "Confirm new password",
    "لتغيير كلمة المرور يجب كتابة كلمة المرور الحالية أولاً، ثم كلمة المرور الجديدة وتأكيدها.": "To change your password, enter the current one first, then the new one twice.",
    "اكتب رقماً جديداً يختلف عن الحالي": "Enter a new number different from the current one",
    "تعذر إرسال الرمز:": "Couldn't send the code:",
    "أرسلنا رمز التحقق إلى الرقم الجديد": "We sent a verification code to the new number",
    "رمز التحقق غلط": "Wrong verification code",
    "تم تغيير رقم الهاتف": "Phone number changed",
    "كلمة المرور الجديدة 8 أحرف على الأقل": "New password must be at least 8 characters",
    "كلمة المرور الحالية غلط": "Current password is wrong",
    "تعذر التغيير:": "Couldn't change:",
    "تم تغيير كلمة المرور": "Password changed",
    "ما فيه حسابات إضافية بعد": "No extra accounts yet",
    "حساب": "account",
    "حساب إضافي": "Extra account",
    "لم يسجل دخول بعد": "Hasn't signed in yet",
    "مسموح": "Allowed",
    "غير مسموح": "Not allowed",
    "آخر دخول": "Last sign-in",
    "إضافة حساب جديد": "Add new account",
    "يوصل الإيميل للمستخدم لينشئ كلمة المرور بنفسه": "The user gets an email to set their own password",
    "البريد الإلكتروني مطلوب": "Email is required",
    "تم إنشاء الحساب وإرسال الإيميل": "Account created and email sent",
    "معلومات الحساب": "Account info",
    "تم حفظ الحساب": "Account saved",
    "تم حذف الحساب": "Account deleted",
    "اختر الحساب": "Choose account",
    "إعادة المحاولة": "Try again",
    "مفعّل": "Active",
    "مقفل": "Locked",
    "بانتظار أول دخول": "Awaiting first sign-in",
    "إدارة الحساب": "Manage account",
    "الحساب مفعّل": "Account active",
    "المشرف المسؤول عن التنبيهات": "Admin in charge of alerts",
    "حفظ وإرسال الدعوة": "Save and send invite",
    "معاينة الحساب": "Preview account",
    "تفتح لوحة هذا الحساب كما يراها، بدون كلمة مروره. ترجع للحساب الأساسي بزر واحد.": "Opens this account's dashboard as they see it, without their password. One tap takes you back.",
    "فتح المعاينة": "Open preview",
    "حفظ التغييرات": "Save changes",
    "حذف الحساب": "Delete account"
  };

  // نطابق النص بعد ما نحط مكان كل رقم علامة، فيصير «الشريحة رقم 3» مثل «الشريحة رقم 1»
  var NUM = /\d+(?:\.\d+)?/g;
  var MAP = {};
  Object.keys(D).forEach(function (k) {
    var kn = k.trim().replace(NUM, "\u0001"), v = D[k];
    var kc = (k.match(NUM) || []).length, vc = (v.match(NUM) || []).length;
    MAP[kn] = kc && kc === vc ? v.replace(NUM, "\u0001") : v;
  });
  function look(t) {
    var nums = t.match(NUM) || [];
    var v = MAP[t.replace(NUM, "\u0001")];
    if (v == null) return null;
    var i = 0;
    return v.indexOf("\u0001") < 0 ? v : v.replace(/\u0001/g, function () { return nums[i++] || ""; });
  }
  var AR = /[؀-ۿ]/;
  // نصوص فيها اسم (فئة أو دولة أو حساب) داخل جملة ثابتة
  var PATTERNS = [
    [/^فقط (.+)$/, function (m) { return "Only " + tr(m[1]); }],
    [/^حسب الدولة: (.+)$/, function (m) { return "By country: " + m[1].split("، ").map(tr).join(", "); }],
    [/^تعديل نسخة (.+)$/, function (m) { return "Edit " + tr(m[1]) + " version"; }],
    [/^متأكد إنك تبي تحذف نسخة (.+)؟$/, function (m) { return "Delete the " + tr(m[1]) + " version?"; }],
    [/^متأكد إنك تبي تحذف «(.+)»؟$/, function (m) { return "Delete “" + m[1] + "”?"; }],
    [/^حذف "(.+)"؟$/, function (m) { return "Delete “" + m[1] + "”?"; }],
    [/^حذف حساب "(.+)" نهائياً؟$/, function (m) { return "Permanently delete the account “" + m[1] + "”?"; }],
    [/^فئة فرعية داخل (.+)$/, function (m) { return "Subcategory in " + m[1]; }],
    [/^تعديل (.+)$/, function (m) { var x = tr(m[1]); return x !== m[1] ? "Edit " + x : null; }],
    [/^حذف (.+)$/, function (m) { var x = tr(m[1]); return x !== m[1] ? "Delete " + x : null; }],
    [/^اكتب النص العربي لـ: (.+)$/, function (m) { return "Enter the Arabic text for: " + m[1].split("، ").map(tr).join(", "); }]
  ];
  function tr(t) {
    if (!t || !AR.test(t)) return t;
    var v = look(t);
    if (v != null) return v;
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = t.match(PATTERNS[i][0]);
      if (m) { var r = PATTERNS[i][1](m); if (r != null) return r; }
    }
    // «رسالة: تفاصيل الخطأ»
    var c = t.indexOf(": ");
    if (c > 0) { var p = look(t.slice(0, c + 1)); if (p != null) return p + " " + t.slice(c + 2); }
    return t;
  }
  function trNode(n) {
    var raw = n.nodeValue;
    if (!raw || !AR.test(raw)) return;
    var lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0], core = raw.trim();
    var out = tr(core);
    if (out !== core) n.nodeValue = lead + out + tail;
  }
  var ATTRS = ["placeholder", "aria-label", "title"];
  function trEl(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = el.getAttribute(ATTRS[i]);
      if (a && AR.test(a)) { var o = tr(a.trim()); if (o !== a.trim()) el.setAttribute(ATTRS[i], o); }
    }
  }
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1 };
  function skip(el) { return !el || SKIP[el.nodeName] || (el.closest && el.closest("[data-noi18n]")); }
  function walk(node) {
    if (node.nodeType === 3) { if (!skip(node.parentElement)) trNode(node); return; }
    if (node.nodeType !== 1 || skip(node)) return;
    trEl(node);
    var w = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    var n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) { if (!skip(n.parentElement)) trNode(n); }
      else if (!skip(n)) trEl(n);
    }
  }
  function start() {
    document.title = tr(document.title);
    walk(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === "characterData") { if (!skip(m.target.parentElement)) trNode(m.target); }
        else if (m.type === "attributes") { if (!skip(m.target)) trEl(m.target); }
        else m.addedNodes.forEach(walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (lang === "en") {
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  }

  window.ShowbizI18n = {
    lang: lang,
    tr: function (t) { return lang === "en" ? tr(t) : t; },
    // تغيير اللغة يعيد تحميل اللوحة، والجلسة تبقى
    set: function (l) {
      try { localStorage.setItem(KEY, l === "en" ? "en" : "ar"); } catch (e) {}
      location.reload();
    }
  };
})();
