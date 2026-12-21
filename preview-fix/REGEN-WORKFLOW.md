# خطوة التوليد الكاملة بعد الاعتماد

GitHub رفض رفع ملفات `.github/workflows/` بصلاحيات تطبيق Muse الحالية
(403 Resource not accessible by integration)، فالفرع التجريبي فيه كل الإصلاح
ما عدا ملفي workflow. بعد اعتماد يوسف ودمج الفرع في main:

1. أنشئ ملف `.github/workflows/regen-h-matn.yml` بالمحتوى تحت (من واجهة GitHub).
2. من تبويب Actions شغّل «إعادة توليد صفحات الأحاديث بعناوين المتن» واكتب REGEN-H.
3. الـworkflow يعيد توليد h/ كاملة (68,070 صفحة)، يحدّث السايت ماب،
   يشغّل فحوصات الجودة، ويلتزم على نفس الفرع.
4. أضف سطر حارس العناوين في ci.yml:
   `- name: حارس عناوين المتن` ثم `run: python3 tools/test_matn_titles.py`

بديل بلا workflow: تشغيل محلي
`python3 tools/regen_h.py --out h --meta matn --allow-h --confirm REPLACE-H`
ثم `python3 tools/gen_sitemaps.py --touch` ودفع الناتج.

```yaml
name: إعادة توليد صفحات الأحاديث بعناوين المتن

# تشغيل يدوي فقط، وبعد اعتماد يوسف للنسخة التجريبية.
# يعيد توليد h/ كاملة من المصدر: عناوين من المتن لا السند، تخطي
# الأرقام بلا متن في التنقل، صفحات عربية للأرقام الناقصة، ثم
# تحديث السايت ماب بتاريخ صادق وفحص الجودة قبل الالتزام.
on:
  workflow_dispatch:
    inputs:
      confirm:
        description: "اكتب REGEN-H للتأكيد"
        required: true
        default: ""

permissions:
  contents: write

jobs:
  regen:
    if: ${{ github.event.inputs.confirm == 'REGEN-H' }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - name: حارس المولّد
        run: python3 tools/test_guards.py
      - name: إعادة توليد الصفحات بعناوين المتن
        run: python3 tools/regen_h.py --out h --meta matn --allow-h --confirm REPLACE-H
      - name: تحديث السايت ماب
        run: python3 tools/gen_sitemaps.py --touch
      - name: فحوصات قبل الالتزام
        run: |
          python3 tools/counts.py --check
          node tests/search.test.mjs
          node tests/filters.test.mjs
          node tests/topic-progress.test.mjs
          node tests/ui-guards.test.mjs
          python3 tools/check_links.py --sample 800
          python3 tools/gen_sitemaps.py --check
      - name: التزام ودفع على نفس الفرع
        run: |
          git config user.name "github-actions"
          git config user.email "actions@users.noreply.github.com"
          git add h sitemap.xml sitemap-hadith-1.xml sitemap-hadith-2.xml sitemap-hadith-3.xml sitemap-hadith-4.xml
          git diff --cached --quiet && exit 0
          git commit -m "regen hadith pages: matn titles, skip empty in nav, Arabic gap pages"
          for i in 1 2 3; do git pull --rebase origin "${GITHUB_REF_NAME}" && git push origin "HEAD:${GITHUB_REF_NAME}" && break || sleep 5; done
```
