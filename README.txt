MANVEX — النسخة المطوّرة الجاهزة للرفع
====================================

محتويات الحزمة:
- index.html  واجهة الموقع العربية
- style.css   التصميم المتجاوب للهاتف والكمبيوتر
- config.js   إعداد Supabase الحالي ومفتاح Publishable الموجود في مشروعك
- app.js      المكتبة والبحث والتصنيفات وتسجيل الحساب والمفضلة والقارئ

طريقة الاستخدام:
ارفع الملفات الأربعة الموجودة بجانب هذا الملف إلى جذر مستودع Manvesx على GitHub، مع استبدال الملفات القديمة التي تحمل الأسماء نفسها. لا تعدّل أي سطر داخل الملفات.
اترك إعداد GitHub Pages كما هو: Deploy from a branch / main / root.

الاتصال الحالي:
- يستخدم مشروع Supabase الحالي.
- رابط تأكيد الحساب مضبوط في الكود على عنوان GitHub Pages المنشور، وليس على 127.0.0.1.
- المفتاح الموجود من نوع Publishable ومخصص للواجهة الأمامية. لا تضع Secret أو service_role في ملفات الموقع.

الجداول التي يتوقعها الموقع:
- manhwas: id, title (أو name), category, cover_url (أو cover/image_url), description, status, created_at
- chapters: id, manhwa_id, title, chapter_number, created_at
- chapter_pages: id, chapter_id, page_number, image_url
- favorites: user_id, manhwa_id

ملاحظات مهمة:
1) الحزمة لا تنشئ بيانات أو فصولًا تلقائيًا؛ ستظهر الأعمال الموجودة بالفعل في جدول manhwas.
2) المفضلة تحتاج أن يكون جدول favorites وسياسة RLS يسمحان للمستخدم بقراءة/إضافة/حذف صفوفه فقط.
3) رابط تأكيد جديد يجب أن يُنشأ بعد نشر هذه النسخة. الروابط القديمة التي أُرسلت قبل الإصلاح قد تظل تشير إلى 127.0.0.1.
4) حدود إرسال البريد في Supabase (مثل Email rate limit exceeded) مستقلة عن كود الموقع. لا يستطيع الموقع تجاوز حد الإرسال؛ انتظر تجدد الحد قبل طلب رسالة جديدة.
5) فحص JavaScript وملفات الحزمة تم محليًا. لم يتم إجراء اختبار تسجيل/تأكيد بريد حي من داخل حساب Supabase، لذلك لا أزعم أن إرسال البريد تم اختباره.
6) انشر فقط الأعمال والصفحات التي تملك حق توزيعها أو لديك إذن بنشرها.


تفعيل تسجيل الدخول باستخدام Google (مطلوب مرة واحدة):
1) افتح Google Cloud Console وأنشئ OAuth Client ID من نوع Web application.
2) أضف Authorized JavaScript origin: https://omarenjoy2007-del.github.io
3) أضف Authorized redirect URI التالي كما هو: https://jxfnlgkpfamtaiiudnpl.supabase.co/auth/v1/callback
4) من Supabase افتح Authentication ثم Sign In / Providers ثم Google، وفعّل المزود.
5) انسخ Client ID وClient Secret من Google Cloud إلى حقليهما في إعدادات Google داخل Supabase ثم احفظ. لا تضع Client Secret في ملفات الموقع أو ترسله في المحادثة.
6) تأكد من أن Site URL وRedirect URL في Supabase يحتويان على: https://omarenjoy2007-del.github.io/Manvesx/

زر Google أصبح موجودًا في نافذة الحساب ويستخدم Supabase OAuth. سيظل البريد الإلكتروني متاحًا كطريقة بديلة. لا يعمل تسجيل Google قبل إكمال إعداد Google Cloud وSupabase أعلاه.
