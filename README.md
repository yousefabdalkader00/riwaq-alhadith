# رواق الحديث

موقع للبحث في الحديث النبوي في الكتب التسعة، صفحة واحدة تعمل على GitHub Pages:
<https://yousefabdalkader00.github.io/riwaq-alhadith/>

## الاسم واللينك من مكان واحد

`site.json` في الجذر هو المصدر الوحيد لاسم الموقع ولينكه. أي سكربت بايثون بيحتاجه
بيقراه من `tools/sitecfg.py`:

```python
import sitecfg
sitecfg.NAME       # رواق الحديث
sitecfg.SITE_URL   # https://yousefabdalkader00.github.io/riwaq-alhadith/
sitecfg.RAW_BASE   # نفس اللينك على raw.githubusercontent
```

ممنوع كتابة الاسم أو اللينك بالأيدي في أي سكربت جديد. الصفحات المولّدة
(`h/` و`book-*.html` و`topic-*.html`) بتاخد الاسم واللينك من `sitecfg` وقت التوليد.

## خريطة الريبو

| المسار | إيه ده |
| --- | --- |
| `index.html` | التطبيق كله: الهيكل والتصميم والبحث |
| `next-app.js` | منطق التطبيق (الكتب، البحث، الشرح، المفضلة، المشاركة) |
| `reader.js` / `reader.css` | صفحات الحديث المستقلة |
| `design2.css` | نظام التصميم ٢.٠ (بيتزامن جوه `index.html` بالسكربت) |
| `riwaq.css` | تنسيق صفحات الكتب والموضوعات |
| `sw.js` / `OneSignalSDKWorker.js` | عامل الخدمة والكاش + إشعار OneSignal |
| `manifest.webmanifest` | بيانات تثبيت التطبيق |
| `h/<book>/<n>.html` | صفحة ثابتة لكل حديث (٦٨ ألف صفحة) — مولّدة |
| `book-*.html` / `books.html` | صفحات الكتب التسعة وفهرسها — مولّدة |
| `topic-t*.html` | صفحات الموضوعات (٥٢) — مولّدة |
| `d-*.gz` / `d-matn-*.js` / `hadith-daily.json` | بيانات المتون والشروح والخرائط |
| `sitemap*.xml` / `sitemap.html` | خرائط الموقع لجوجل |
| `progress/` / `push/` | صفحة التقدّم وصور إشعار اليوم — مولّدة |
| `tools/` | السكربتات |
| `docs/` | تقارير ومراجعات داخلية (مش جزء من الموقع المنشور) |
| `.github/workflows/` | إشعار حديث اليوم + توليد صفحات الأحاديث |

## السكربتات

| السكربت | بيعمل إيه |
| --- | --- |
| `tools/daily_push.py` | يبعت إشعار حديث اليوم على OneSignal (بيشتغل من الـworkflow الساعة ٦/٧/٨ ص UTC = ٩/١٠/١١ ص بتوقيت القاهرة) |
| `tools/make_push_image.py` | صورة الإشعار ١٢٠٠×٦٣٠ |
| `tools/gen_pages.py` | يولّد `h/<book>/<n>.html` لكل حديث |
| `tools/gen_daily_window.py` | يولّد `d-daily.json` (حديث اليوم لجزء من الأيام بحجم صغير) |
| `tools/gen_progress.py` | يولّد `progress/index.html` من `progress-status.json` |
| `tools/build_manifest.py` | يولّد `manifest.webmanifest` من `site.json` |
| `tools/sync_design2.py` | يزامن `design2.css` جوه بلوك `<style id="design2">` في `index.html` |
| `tools/preview_noindex.py` | يحوّل أي شجرة صفحات لنسخة معاينة: `noindex` + canonical على المعاينة |
| `tools/build_preview.py` | يبني مجلد `preview/` للنشر على ريبو المعاينة |
| `tools/apply_design2.py` | سكربت هجرة قديم (حَقَن التصميم ٢.٠ مرة واحدة) — مش بيتشغّل تاني |

بعد أي تعديل في `design2.css`: `python3 tools/sync_design2.py`.

## قواعد لازم تفضل ثابتة

- **مسارات الصفحات علنية ومفهرسة في جوجل**: `/h/<book>/<n>.html` و`book-*.html`
  و`topic-t*.html`. تغيير أي مسار بيكسر روابط المشاركة وفهرسة البحث.
- **الصفحات المولّدة متتعدّلش بالأيدي** — عدّل السكربت المولّد وأعد التوليد.
- **النشر**: أي push على `main` بيبني الموقع على GitHub Pages في دقيقة تقريبًا.
  تأكد بعد النشر إن الرئيسية وصفحة حديث وفهرس الكتب وصفحة موضوع بيفتحوا.
- `site.json` مصدر واحد للاسم واللينك. مفيش اسم موقع مكتوب في أي مكان تاني.
