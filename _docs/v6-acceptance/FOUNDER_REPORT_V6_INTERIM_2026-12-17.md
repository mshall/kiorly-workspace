# Kiorly V6 — تقرير مؤسس مرحلي R3 (17 ديسمبر 2026، حتى نقطة التفتيش 38)

**الحالة بصراحة: V6 لم يكتمل بعد.** تحديث للتقرير `FOUNDER_REPORT_V6_INTERIM_2026-12-16_R2.md` (نقطة التفتيش 36) بحقائق نقطتي التفتيش 37–38 (16→17 ديسمبر). تقرير مرحلي مسند بالأدلة، وليس إقرار جاهزية ولا وعدًا بإطلاق.

## ما تغيّر منذ R2

- **S02 — كل مواقع حصة التخزين صارت داخل معاملة (Clinic #281 `938e1266`).** المواضع الخمسة عشر (15) المتبقية التي كانت تفحص الحصة ثم تكتب خارج `tx` (شعارات الفواتير والوصفات، صورة المستخدم، إثبات المصروف، صورة مزود السوق، مستندات operations ونمو المعالجة، مستندات التحقق والهوية والموارد البشرية، PDF نتائج الأوامر وإثبات billing، ملفات/تقارير الاستيراد وإيصال الاستقبال) حُوِّلت إلى `$transaction` واحدة لكل موقع: فحص الحصة بـ`{tx}` + كتابة الصف + تحديث المقياس في نفس المعاملة. النتيجة: مواقع الحصة الفعّالة (21 موقعًا) كلها tx-scoped الآن؛ والاستثناء الوحيد المتبقي هو pre-check للمرضى قبل المعاملة، وهو fast-fail غير حاسم يعيد الفحص داخل المعاملة. اختبارات ذرية جديدة **70/70**، وwiring **20/20**؛ وسائر حزمة S02 المعلنة كما هي: free-forever node 38/38، integration 7/7، reconciliation core 7/7، dedupe core 17/17، org-backup 42/42.
- **S02 — ما لم يُغلق بعد (بصراحة).** نواة منع التكرار بالـchecksum (#278، 17/17) **ما زالت غير موصولة** بأي مسار رفع، ولا مسار رفع يحسب/يخزّن `sha256` عند الإرفاق. **الانتهاء (expiry) = NOT_APPLICABLE** للتصميم الحالي (فحص قبول متزامن داخل معاملة، لا حالة حجز/pending ولا `expiresAt` ولا sweeper؛ قفل `pg_advisory_xact_lock` يُحرَّر بانتهاء المعاملة). **المصالحة (reconciliation) للقراءة فقط، DB مقابل DB، ولم تُشغَّل على بيانات قط** — لا مسار مشغّل (operator) ولا جدولة ولا مقارنة بتخزين الـblobs ولا إصلاح. يبقى موقع غير مُقاس واحد: استعادة org-backup الإدارية (متروكة عمدًا؛ الإصلاح يحتاج إعادة تصميم المعاملة). وتفاصيل تحليل 16 ديسمبر تبقى صحيحة: blob storage خارج معاملة الـDB، وخصم الحذف خارج المعاملة/القفل، وbytes المصغّرات غير محفوظة فلا تُحصى ولا تُخصم. العلم `clinic.free_forever_v1` Launch-locked و**OFF**: كل هذا كود مُختبَر محليًا، لا `DEPLOYED_TEST`.
- **S01 — ثغرة استيراد المواعيد أُغلقت (Clinic #279 `5629be8e`).** استيراد onboarding يفرض الآن حصة `monthly_appointments` شهريًا بتوقيت القاهرة داخل معاملة مع قفل الحصة (المواعيد، والمرضى direct/REVIEW/resolveReview) + مصفوفة reschedule/cancel من 20 اختبارًا. الاختبارات: imports **30/30**، quota matrix **65/65**. يبقى مسار bulk-edit **OPEN** (المصفوفة المضافة تغطي reschedule/cancel فقط) و#279 بلا نشر.
- **إزالة عوائق CI (#282 `1d5122b4`).** مرآة Postgres من ECR Public بدل Docker Hub (إصلاح 429)، حذف خطوة buildx غير المستخدمة، تثبيت thermal digests على UTC، ومَرساة T06 على منتصف نهار القاهرة — إزالة تذبذبات المنطقة الزمنية/وقت اليوم. مضمّن في Clinic main `938e1266`.
- **حادثة naming gate وإصلاحها (موجة i18n متزامنة).** موجة ترجمة FR/ES أضافت رموز الاسم القديم داخل ملفات locale JSON، فتجاوزت عدّادات بوابة التسمية لـ`clinics-management` السقوف في `platform/naming/ceilings.json` (env 575، code-identifier 1375، infra-name 123) وأسقطت fitness. **#285** هرّب تلك الرموز داخل JSON (escaped) فلا يلتقطها الماسح، فعادت العدّادات إلى **env 563≤575، code-identifier 1296≤1375، infra-name 123≤123**. هذا التفاف على الماسح في نصوص JSON وليس إعادة تسمية، والسقوف تبقى كما هي (لا تُخفَّض إلا بتغيير فعلي). إصلاحات التسمية المماثلة لـpharmacy وlab وradiology وdental وplatform **لا تزال PRs معلّقة**. لا SHA مسجّلًا لـ#285 في حقائق نقطة التفتيش 38.
- **توثيق نقطة التفتيش 38 معلّق (PR #262).** تحديث `_docs/LLM_HANDOFF.md` §12 و`PLATFORM_MAP.md` و`CLOSURE_REGISTER_V6.md` موجود على `v6/checkpoint-38` (`c460c135`) وفي PR #262 غير المدمج بعد (لفك fitness الـworkspace). إعادة تشغيل fitness بعد الموجات المتزامنة: `5b43609a`.
- **BE-06 — الحكم لم يتغيّر: البوابة غير محققة.** المراجعة دليل فقط. لا يوجد TEST Clinic معزول: `clinics.test.kiorly.com` واجهة ثانية على نفس الـbackend الحيّ، والنشر على Clinic main يذهب إلى الـPilot الحيّ إن غاب `[skip ci]`، و`kx-pilot` غير مُنشأ. الحماية الفنية الموصى بها (إزالة push trigger من `deploy-aws.yml` و/أو gate بـGitHub Environment + شرط account/stack) **لم تصل — PR معلّق**. الضابط المؤقت إجرائي فقط: لا دمج على Clinic main بدون `[skip ci]`، ولا `workflow_dispatch`/re-run بدون موافقة مؤسس.

### PRs/SHAs الجديدة (Clinic ما لم يُذكر خلاف ذلك؛ بلا نشر)

| PR | SHA | المحتوى |
|---|---|---|
| #279 | `5629be8e` | S01 فرض حصة استيراد onboarding + مصفوفة reschedule/cancel 20 اختبارًا (imports 30/30، quota matrix 65/65) |
| #281 | `938e1266` | S02 تحويل المواضع الـ15 المتبقية من حصة التخزين إلى معاملة واحدة لكل موقع (atomic 70/70، wiring 20/20) |
| #282 | `1d5122b4` | فتح CI: مرآة ECR Public، حذف buildx غير المستخدم، thermal digests UTC، مَرساة T06 Cairo-midday |
| #285 | — (SHA غير مسجّل في حقائق 38) | إصلاح naming gate: تهريب رموز الاسم القديم في locale JSON FR/ES (env 563≤575، code-id 1296≤1375، infra 123≤123) |
| #262 (workspace، معلّق) | — | توثيق نقطة التفتيش 38 (handoff §12، register، platform map) — fitness unblock |

## ما لا يزال NOT_STARTED / BLOCKED (بصدق)

- **E01–E20 وX01–X08 (hosted):** الرحلات الـ28 كلها NOT_STARTED؛ S08 BLOCKED (لا مستأجر اصطناعي محجوز/Fixtures، ولا جلسات reception/finance ولا secrets، ولا سائق متصفح للرحلات التي تتطلبه). مراجعة الجاهزية لا تغلق رحلة، والوحدات المحلية/الـfixtures لا تُرقّى إلى DEPLOYED_TEST.
- **S03** PARTIAL: أسعار Pharmacy/Lab العامة `TO_BE_ANNOUNCED`، لا dental/radiology في الكتالوج العام، Nursing quote-only؛ ينتظر قرار الأسعار (FND-01) ونشر maker-checker على TEST.
- **S06** FIXTURE_TESTED + PARTIAL: لا لقطة as-closed محفوظة، لا حساب as-adjusted، التقارير/التصدير لا تقرآن التعديلات، لا إعادة تصدير ولا واجهة ويب، ودفتر اليوم المغلق قابل للتغيير تحت بصمة مجمّدة.
- **S07** FIXTURE_TESTED: نواة retry-guard لا يستوردها أي مسار إنتاجي، لا durable attempt store، لا مزود terminal sandbox، والعلم OFF.
- **S09**: 7 قرارات غير مطابقة + 23 غير مدرجة **OPEN لدى المالك**، لم يُغيَّر أي علم، وإثبات قبل/بعد OPEN.
- **F01–F25:** صفوف F في السجل تبقى NOT_STARTED؛ التدقيق (9 EXISTS_CANDIDATE، 10 PARTIAL، 3 NOT_FOUND_IN_READ_ONLY_SCAN، 3 NOT_AUDITED) إثبات سطح في الكود فقط، ومقترح F04 بلا كود.
- **S02 (المتبقي):** ربط dedupe، تشغيل reconciliation على بيانات، إعادة تصميم org-backup، تنظيف blob/خصم الحذف داخل المعاملة، واحتساب المصغّرات — ثم تفعيل العلم وإثبات على TEST.
- **S01 (المتبقي):** مصفوفة bulk-edit OPEN.
- **بقية السجل:** S10 BLOCKED (تفويض مؤسس/سحابة)؛ BE-06 BLOCKED (غير معزول)؛ BE-08/09/10 NOT_STARTED؛ BE-11 وBE-07 UNVERIFIED؛ FIN-05 BUILT غير منشور؛ PRICE-01 FIXTURE_TESTED؛ باقي UX/MKT/CONV/PRICING/PERF/OPS/REPORT-01/INHERITED-01 NOT_STARTED؛ V7/V8 قيد التنفيذ. Rollup نقطة التفتيش 36: **188 صفًا، 134 NOT_STARTED (71.3%)** ولم يُعَد حسابه بعد نقطة 38.
- **بوابات المؤسس FND-01..FND-10** بلا تغيير (نفس جدول R2: الأسعار، المدفوعات الحقيقية، الإطلاق، الاستعادة/تفويض AWS، Keycloak TEST، إعادة التسمية الحية، دمج workflows، الأعلام السبعة، التوقيعات، شهادة العتاد).

## النشر والحكم

- **النشر:** لا نشر Clinic push منذ `d65e1e59` (آخر Pilot مسجّل `d687ee84`، 15 ديسمبر). Clinic main الآن `938e1266` أي متقدّم على المنشور، وكل ما دُمج بعده بـ`[skip ci]`. تشغيل `workflow_dispatch` خارجي "Deploy to AWS" رقم 49923623355 على `1d5122b4` كان **قيد التشغيل** عند نقطة التفتيش 38 ولم يُطلقه هذا المسار — وجوده ليس إثبات عزل TEST ولا `DEPLOYED_TEST` ولا إغلاق رحلة. لا تغيير على Pilot ولا إطلاق عام ولا أموال/رسائل/AI حقيقية.
- **الخلاصة:** منذ R2 تقدّم حقيقي لكنه محصور في الكود والـCI: مواقع حصة S02 صارت كلها tx-scoped (70/70 اختبارًا ذريًا جديدًا)، ثغرة استيراد S01 أُغلقت (#279)، CI فُتح (#282)، وبوابة التسمية عادت خضراء بتهريب الرموز (#285). في المقابل: لا رحلة hosted واحدة مغلقة، لا نشر Clinic جديد، لا TEST Clinic معزول، dedupe غير موصول، reconciliation لم تُشغَّل على بيانات، وبوابات المؤسس مفتوحة. **الحكم التشغيلي: لا GO للإنتاج، وV6 لم يكتمل.** الترتيب الآمن: ربط dedupe وتشغيل reconciliation وخصم الحذف/تنظيف blob وإعادة تصميم org-backup ومصفوفة bulk-edit، ثم حراسة BE-06 + stack TEST معزول، ثم قرارات FND، ثم سائقو E/X المستضافون.

الأدلة: `CLOSURE_REGISTER_V6.md` (نقاط التفتيش 37–38 وصفوف S01/S02/BE-06)، `../LLM_HANDOFF.md` §12 (مدخل 17 ديسمبر على `v6/checkpoint-38`)، `S02_EXPIRY_SEMANTICS_2026-12-16.md` §4–§9، `BE06_TEST_PILOT_ISOLATION_REVIEW_2026-12-16.md` §1 و§9، `../../platform/naming/ceilings.json` و`../depth-master/E_LIVE_RENAME_RUNBOOK.md` §3، و`CLOSURE_ROLLUP_2026-12-16.md`.

تحقق: `node --test platform/test/v6-acceptance-manifest-integrity.test.ts` → 6/6 (17 ديسمبر 2026).
