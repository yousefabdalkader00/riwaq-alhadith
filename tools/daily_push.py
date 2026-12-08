#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""إشعار حديث اليوم — ترتيب متسلسل من البخاري إلى الدارمي.

يقرأ daily-push-state.json (آخر حديث أُرسل)، ينتقل للحديث اللي بعده بنفس فلتر
التطبيق (استبعاد أي حديث نصه فاضي/عنوان باب)، يبعت الإشعار عبر OneSignal،
وبعد نجاح الإرسال يكتب الحالة الجديدة.

الاستخدام:
  python3 tools/daily_push.py            # الإرسال الفعلي (schedule)
  TEST_ID=<subscription> python3 tools/daily_push.py   # تجربة لاشتراك واحد فقط
"""
import gzip
import json
import os
import sys
import datetime
import urllib.request
import urllib.error
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Africa/Cairo")
STATE_PATH = "daily-push-state.json"
SITE = "https://yousefabdalkader00.github.io/rawdat-alhadith/"
IMAGE_URL = os.environ.get("PUSH_IMAGE_URL", "").strip()
RAW = "https://raw.githubusercontent.com/yousefabdalkader00/rawdat-alhadith/main/"
APP_ID = "7a4e9513-4c4a-4083-a565-8f9540d21cb7"
FAWAZ = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/"
MAX_TEXT = 280
FULL_TEXT = 700

BOOKS = [
    {"id": "bukhari",  "name": "صحيح البخاري",  "kind": "fawaz", "src": "ara-bukhari.min.json"},
    {"id": "muslim",   "name": "صحيح مسلم",     "kind": "fawaz", "src": "ara-muslim.min.json"},
    {"id": "abudawud", "name": "سنن أبي داود",  "kind": "fawaz", "src": "ara-abudawud.min.json"},
    {"id": "tirmidhi", "name": "سنن الترمذي",   "kind": "fawaz", "src": "ara-tirmidhi.min.json"},
    {"id": "nasai",    "name": "سنن النسائي",   "kind": "fawaz", "src": "ara-nasai.min.json"},
    {"id": "ibnmajah", "name": "سنن ابن ماجه",  "kind": "fawaz", "src": "ara-ibnmajah.min.json"},
    {"id": "malik",    "name": "موطأ مالك",     "kind": "fawaz", "src": "ara-malik.min.json"},
    {"id": "ahmed",    "name": "مسند أحمد",     "kind": "embed-ahmad",  "src": ["d-ahmad1.gz", "d-ahmad2.gz", "d-ahmad3.gz"]},
    {"id": "darimi",   "name": "سنن الدارمي",   "kind": "embed-darimi", "src": ["d-darimi.gz"]},
]

AR_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")


def load_book(book):
    """قائمة [(رقم الحديث, النص)] بنفس ترتيب المصدر وبعد فلتر التطبيق."""
    if book["kind"] == "fawaz":
        url = FAWAZ + book["src"]
        with urllib.request.urlopen(url, timeout=120) as r:
            data = json.loads(r.read().decode("utf-8"))
        raw = [(h.get("hadithnumber"), h.get("text") or "") for h in data.get("hadiths", [])]
        if book["id"] == "malik":
            raw = [r for r in raw if str(r[0]) != "1856"]
    else:
        buf = b""
        for part in book["src"]:
            with open(part, "rb") as f:
                buf += f.read()
        data = json.loads(gzip.decompress(buf).decode("utf-8"))
        if book["kind"] == "embed-ahmad":
            raw = [(row[0], row[2] or "") for row in data["h"]]
        else:
            raw = [(row[0], row[1] or "") for row in data]
    return [(n, t) for (n, t) in raw if str(t).strip()]


SPLIT = None


def split_map():
    """خريطة بداية المتن داخل نص كل حديث (نفس خريطة الموقع)."""
    global SPLIT
    if SPLIT is None:
        try:
            with open("d-splitmap.gz", "rb") as f:
                SPLIT = json.loads(gzip.decompress(f.read()).decode("utf-8"))
        except Exception as e:
            print("split map unavailable:", e, file=sys.stderr)
            SPLIT = {}
    return SPLIT


MATN_MARKERS = ("قال رسول الله", "أن رسول الله", "عن النبي", "قال النبي",
                "يبلغ به النبي", "رفعه إلى النبي", "رفعه النبي", "يحدث عن النبي")


def clean_cut(text, pos):
    """يبدأ المتن من أول كلمة كاملة بعد موضع القطع، ويتحقق إن القطع عند نهاية سند."""
    window = text[max(0, pos - 90):pos]
    if not any(m in window for m in ("رسول الله", "النبي", "قال", "عن", "سمعت")):
        return None
    if pos > 0 and not text[pos - 1].isspace():
        sp = text.find(" ", pos)
        if sp == -1:
            return None
        pos = sp + 1
    cut = text[pos:].strip()
    return cut or None


def _deharakat(text):
    """يشيل التشكيل والتطويل مع خريطة ترجع كل حرف مفكوك لموضعه في النص الأصلي."""
    out = []
    idxmap = []
    for i, ch in enumerate(text):
        if '\u064b' <= ch <= '\u0652' or ch == '\u0670' or ch == '\u0640' or '\u06d6' <= ch <= '\u06ed':
            continue
        out.append(ch)
        idxmap.append(i)
    return "".join(out), idxmap


def _deharakat(text):
    """يشيل التشكيل والتطويل مع خريطة ترجع كل حرف مفكوك لموضعه في النص الأصلي."""
    out = []
    idxmap = []
    for i, ch in enumerate(text):
        if '\u064b' <= ch <= '\u0652' or ch == '\u0670' or ch == '\u0640' or '\u06d6' <= ch <= '\u06ed':
            continue
        out.append(ch)
        idxmap.append(i)
    return "".join(out), idxmap


TRIM_CHARS = ' \t\n\r"\u00ab\u00bb\u201c\u201d:،؛.,ـ\u061b'
_RAW_CONNECTORS = ("صلى الله عليه وسلم", "عليه السلام", "يقول", "قالت", "قال", "أنه", "أن")


def _snap_back(text, pos):
    """يرجّع بداية الكلمة لو القطع وقع جوه كلمة (زي «فقال» بدل «قال»)."""
    if pos <= 0 or text[pos - 1].isspace():
        return pos
    ws = pos
    while ws > 0 and not text[ws - 1].isspace():
        ws -= 1
    return ws if pos - ws <= 3 else pos


def _clean_start(cut):
    """يشيل من أول المتن الصلاة والعلامات وأفعال القول الزيادة (مقارنة بدون تشكيل)."""
    for _ in range(8):
        if not cut:
            return ""
        bare, idxmap = _deharakat(cut)
        k = 0
        while k < len(bare) and bare[k] in TRIM_CHARS:
            k += 1
        if k:
            cut = cut[idxmap[k]:] if k < len(idxmap) else ""
            continue
        bare, idxmap = _deharakat(cut)
        hit = None
        for pref in _RAW_CONNECTORS:
            bp = _deharakat(pref)[0]
            if bare.startswith(bp):
                hit = bp
                break
        if not hit:
            break
        n = len(hit)
        cut = cut[idxmap[n]:] if n < len(idxmap) else ""
    return cut.strip()


def _fallback_matn(text):
    """متن احتياطي لما مفيش علامة متن: بعد آخر «رسول الله»/«النبي»، وإلا آخر «قال»."""
    bare, idxmap = _deharakat(text)
    best = -1
    for m in ("رسول الله", "النبي"):
        i = bare.rfind(m)
        if i >= 0:
            j = idxmap[i]
            if j > best:
                best = j
                best_end = idxmap[i + len(m) - 1] + 1
    if best >= 0:
        cut = _clean_start(text[best_end:])
        if len(cut.split()) >= 4:
            return cut, True
    i = bare.rfind("قال")
    if i >= 0:
        cut = _clean_start(text[_snap_back(text, idxmap[i]):])
        if len(cut) > 300:
            cut = cut[-300:]
            sp = cut.find(" ")
            if sp != -1:
                cut = cut[sp + 1:]
        if len(cut.split()) >= 4:
            return cut.strip(), True
    return text, False


def matn_of(book_id, num, text):
    """يرجّع (المتن, هل هو متن مفصول) — بدون السند قدر الإمكان."""
    try:
        pos = split_map().get(book_id, {}).get(str(num))
    except Exception:
        pos = None
    if isinstance(pos, int) and 0 < pos < len(text):
        cut = clean_cut(text, _snap_back(text, pos))
        if cut and len(cut) > 20:
            return cut, True
    best = -1
    bare, idxmap = _deharakat(text)
    for m in MATN_MARKERS:
        i = bare.rfind(m)
        if i >= 0:
            j = idxmap[i]
            if j > best:
                best = j
    if best > 0:
        cut = text[_snap_back(text, best):].strip()
        if len(cut.split()) >= 4:
            return cut, True
    return _fallback_matn(text)


def read_state():
    try:
        with open(STATE_PATH, encoding="utf-8") as f:
            st = json.load(f)
    except (FileNotFoundError, ValueError):
        st = {}
    st.setdefault("book", None)      # آخر كتاب أُرسل منه
    st.setdefault("idx", -1)         # موقعه في قائمة الكتاب بعد الفلتر
    st.setdefault("num", None)       # رقم الحديث في المصدر
    st.setdefault("last_sent", None)  # تاريخ آخر إرسال (القاهرة) yyyy-mm-dd
    return st


def write_state(st):
    st["updated_at"] = datetime.datetime.now(TZ).isoformat(timespec="seconds")
    with open(STATE_PATH, "w", encoding="utf-8") as f:
        json.dump(st, f, ensure_ascii=False, indent=2)
        f.write("\n")


def advance(st):
    """يرجّع (book_dict, idx, num, text) للحديث اللي بعد آخر واحد أُرسل."""
    ids = [b["id"] for b in BOOKS]
    if st["book"] in ids:
        start = ids.index(st["book"])
        idx = st["idx"] + 1
    else:
        start, idx = 0, 0
    for bi in range(start, len(BOOKS)):
        book = BOOKS[bi]
        entries = load_book(book)
        if not entries:
            print("empty book, skipping:", book["id"], file=sys.stderr)
            idx = 0
            continue
        pos = idx if bi == start else 0
        if pos < len(entries):
            num, text = entries[pos]
            dup_i = 0
            for j in range(pos):
                if str(entries[j][0]) == str(num):
                    dup_i += 1
            return book, pos, num, text, dup_i
        print("finished book", book["id"], "(%d hadiths)" % len(entries))
        idx = 0
    return None, None, None, None, None


def shorten(text, limit=MAX_TEXT):
    text = " ".join(text.split())
    if len(text) <= limit:
        return text
    cut = text[:limit]
    sp = cut.rfind(" ")
    if sp > limit * 0.6:
        cut = cut[:sp]
    return cut.rstrip("،؛,. ") + "…"


def build_message(book, num, text, dup_i=0):
    """جسم الإشعار = سطر المصدر بس؛ نص الحديث في الصورة."""
    ar_num = str(num).translate(AR_DIGITS)
    body = book["name"] + " · حديث رقم " + ar_num
    link = SITE + "?h=" + book["id"] + ":" + str(num)
    if dup_i:
        link += "&i=" + str(dup_i)
    return body, link


def send(body, link, test_id):
    api_key = os.environ.get("ONESIGNAL_API_KEY", "").strip()
    if not api_key:
        print("ONESIGNAL_API_KEY is missing", file=sys.stderr)
        raise SystemExit(1)
    payload = {
        "app_id": APP_ID,
        "target_channel": "push",
        "headings": {"en": "رَوضة الحديث", "ar": "رَوضة الحديث"},
        "contents": {"en": body, "ar": body},
        "url": link,
        "chrome_web_icon": SITE + "favicon-192.png",
        "chrome_web_badge": SITE + "favicon-96.png",
        "large_icon": SITE + "favicon-192.png",
        "ttl": 43200,
    }
    if IMAGE_URL:
        payload["chrome_web_image"] = IMAGE_URL
    if test_id:
        payload["include_subscription_ids"] = [test_id]
    else:
        payload["included_segments"] = ["Total Subscriptions"]
    send_after = os.environ.get("SEND_AFTER", "").strip()
    if send_after:
        payload["send_after"] = send_after
    req = urllib.request.Request(
        "https://api.onesignal.com/notifications?c=push",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "Authorization": "Key " + api_key,
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.status, r.read().decode()


def prepare_image(today):
    """يولّد صورة الإشعار (الورقي) للحديث الجاي ويكتب مسارها ورابطها."""
    import make_push_image as mpi

    st = read_state()
    book, idx, num, text, dup_i = advance(st)
    if book is None:
        print("sequence finished: no more hadiths.", file=sys.stderr)
        raise SystemExit(1)
    matn, split = matn_of(book["id"], num, text)
    matn = shorten(matn, MAX_TEXT if split else FULL_TEXT)
    os.makedirs("push", exist_ok=True)
    name = "push/%s-%s-%s.png" % (today, book["id"], num)
    img = mpi.variant_paper(" ".join(matn.split()), book["name"], num)
    img.save(name, "PNG", optimize=True)
    url = RAW + name
    print("image:", name)
    print("image_url:", url)
    gh_out = os.environ.get("GITHUB_OUTPUT", "").strip()
    if gh_out:
        with open(gh_out, "a", encoding="utf-8") as f:
            f.write("image_path=%s\nimage_url=%s\n" % (name, url))
    return url


def main():
    if "--prepare-image" in sys.argv:
        prepare_image(datetime.datetime.now(TZ).date().isoformat())
        return
    now = datetime.datetime.now(TZ)
    today = now.date().isoformat()
    test_id = os.environ.get("TEST_ID", "").strip()
    event = os.environ.get("EVENT", "").strip()
    dry = os.environ.get("DRY_RUN", "").strip() == "1"
    if not test_id and not dry and event != "schedule":
        print("رفض: تشغيل يدوي بدون test_subscription_id — الإرسال لكل المشتركين ممنوع من هنا.", file=sys.stderr)
        raise SystemExit(2)
    st = read_state()

    if not test_id and st.get("last_sent") == today:
        print("already sent today (%s) — skipping, no duplicate." % today)
        return

    book, idx, num, text, dup_i = advance(st)
    if book is None:
        print("sequence finished: no more hadiths.", file=sys.stderr)
        raise SystemExit(1)

    body, link = build_message(book, num, text, dup_i)
    print("image_url:", IMAGE_URL or "(none)")
    print("---- message ----")
    print(body)
    print("-----------------")

    if os.environ.get("DRY_RUN", "").strip() == "1":
        print("DRY_RUN: not sending. position:", book["id"], idx, num)
        return

    if not IMAGE_URL:
        print("رفض: مفيش رابط صورة للإشعار (PUSH_IMAGE_URL فاضي) — الإرسال من غير صورة ممنوع.", file=sys.stderr)
        raise SystemExit(3)

    status, resp = send(body, link, test_id)
    print("onesignal status", status, resp[:400])
    try:
        parsed = json.loads(resp)
    except ValueError:
        parsed = {}
    if parsed.get("errors"):
        print("OneSignal errors:", parsed["errors"], file=sys.stderr)
        raise SystemExit(1)

    if test_id:
        print("TEST send to subscription only:", test_id, "— state NOT advanced.")
        return

    st["book"] = book["id"]
    st["idx"] = idx
    st["num"] = num
    st["last_sent"] = today
    write_state(st)
    print("state advanced to", book["id"], idx, num, "for", today)


if __name__ == "__main__":
    main()
