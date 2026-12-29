#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""حارس عناوين المتن: لا عنوان يبدأ بسند، ولا وصف فارغ، ولا تنقل يمر بفارغ.

يعمل على عينات ثابتة من غير شبكة (بيانات مدمجة هنا)، فيصلح لـ CI.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import pages_lib as P  # noqa: E402

CASES = [
    ("bukhari", {"n": 1, "t": "حَدَّثَنَا الْحُمَيْدِيُّ، قَالَ: حَدَّثَنَا سُفْيَانُ، عَنْ عُمَرَ بْنِ الْخَطَّابِ، قَالَ: سَمِعْتُ رَسُولَ اللَّهِ ﷺ يَقُولُ: «إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ»", "g": []}),
    ("ahmed", {"n": 9330, "t": "حَدَّثَنَا مُحَمَّدُ بْنُ جَعْفَرٍ، قَالَ: حَدَّثَنَا سَعِيدٌ، عَنْ أَبِي هُرَيْرَةَ، قَالَ: «فِي كُلِّ الصَّلَوَاتِ يَقْرَأُ فِيهَا»", "g": []}),
    ("darimi", {"n": 1, "t": "أَخْبَرَنَا مُحَمَّدٌ، عَنْ أَبِي وَائِلٍ، عَنْ عَبْدِ اللَّهِ قَالَ: قَالَ رَجُلٌ: يَا رَسُولَ اللَّهِ أَيُؤَاخَذُ الرَّجُلُ بِمَا عَمِلَ فِي الْجَاهِلِيَّةِ؟ قَالَ: «مَنْ أَحْسَنَ فِي الْإِسْلَامِ لَمْ يُؤَاخَذْ»", "g": []}),
    ("muslim", {"n": 1, "t": "", "g": []}),
    ("bukhari", {"n": 127, "t": "حَدَّثَنَا عُبَيْدُ اللَّهِ بْنُ مُوسَى عَنْ مَعْرُوفٍ عَنْ أَبِي الطُّفَيْلِ عَنْ عَلِيٍّ بِذَلِكَ.", "g": []}),
]


def main():
    P.SPLITMAP_CACHE.update(P.load_matnmap(ROOT))
    assert sum(len(v) for v in P.SPLITMAP_CACHE.values()) > 60000, "خريطة المتن ناقصة"
    chapters = P.load_chapters(ROOT)
    for bid, row in CASES:
        html = P.render_hadith(bid, row, 0, chapters, "1", "2",
                               prev_info=("1", "١"), next_info=("2", "٢"))
        title = html.split("<title>")[1].split("</title>")[0]
        head = title.split(" — ")[0]
        assert not P.isnad_start(head), "عنوان سند: %s" % title
        desc = html.split('name="description" content="')[1].split('"')[0]
        assert desc.strip(), "وصف فارغ: %s" % title
        assert "application/ld+json" in html
        assert "aria-label" in html
        if not row["t"]:
            assert "noindex" in html and "أقرب الأحاديث بنص" in html
    # التنقل يتخطى الفارغ
    sys.path.insert(0, HERE)
    import regen_h
    rows = [{"n": 1, "t": "نص أول كافٍ للاختبار هنا تمامًا", "g": []},
            {"n": 2, "t": "", "g": []},
            {"n": 3, "t": "نص ثالث كافٍ للاختبار هنا تمامًا", "g": []},
            {"n": 5, "t": "نص خامس كافٍ للاختبار هنا تمامًا", "g": []}]
    pages = dict(regen_h.book_pages("bukhari", rows, {}, "matn", with_chapters=False))
    assert "4.html" in pages, "صفحة الرقم الناقص لم تُولَّد"
    assert 'href="3.html"' in pages["1.html"], "التالي لم يتخطَّ الفارغ"
    assert 'href="1.html"' in pages["3.html"], "السابق لم يتخطَّ الفارغ"
    assert "noindex" in pages["2.html"] and "noindex" in pages["4.html"]
    print("matn titles guard: ok")
    return 0


if __name__ == "__main__":
    sys.exit(main())
