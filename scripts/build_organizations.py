"""data/raw/organizations.csv -> data/organizations.json

Mechanical cleanup (links / contacts / themes) is parsed from the CSV.
Names and representatives need human judgment, so they live in NAMES / REPS below.
English values come from the optional "…(EN)" columns; an empty cell stays empty (null / []) and the English page shows "—".
Anything translated or guessed (not in the CSV) is listed in each org's `review` field.

Run: python3 scripts/build_organizations.py
"""
import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data/raw/organizations.csv"
OUT = ROOT / "data/organizations.json"

COUNTRIES = {
    "한국": ("KR", "South Korea"), "일본": ("JP", "Japan"), "대만": ("TW", "Taiwan"),
    "몽골": ("MN", "Mongolia"), "태국": ("TH", "Thailand"), "필리핀": ("PH", "Philippines"),
    "인도네시아": ("ID", "Indonesia"), "말레이시아": ("MY", "Malaysia"), "싱가포르": ("SG", "Singapore"),
    "미얀마": ("MM", "Myanmar"), "인도": ("IN", "India"), "방글라데시": ("BD", "Bangladesh"),
    "파키스탄": ("PK", "Pakistan"), "네팔": ("NP", "Nepal"), "스리랑카": ("LK", "Sri Lanka"),
    "부탄": ("BT", "Bhutan"), "키르기스스탄": ("KG", "Kyrgyzstan"), "홍콩": ("HK", "Hong Kong"),
    "티베트": (None, "Tibet"), "미국": ("US", "United States"), "영국": ("GB", "United Kingdom"),
    "동남아": (None, "Southeast Asia"),
}

T = "번역명 — 공식 영문명 확인 필요"
S = "현지어명 추가 — 표기 확인 필요"

# no: (primary, secondary, secondaryLang, aliases, review)
NAMES = {
    1: ("YOUNAN Movement", "유난무브먼트", "ko", [], []),
    2: ("Japan Youth Council", "日本若者協議会", "ja", [], []),
    3: ("NO YOUTH NO JAPAN", None, None, [], []),
    4: ("FIFTYS PROJECT", None, None, [], []),
    5: ("PoliPoli", None, None, [], []),
    6: ("Taiwan Alliance for Advancement of Youth Rights and Welfare", "台灣少年權益與福利促進聯盟", "zh-Hant", ["台少盟"], [T]),
    7: ("Taiwan Youth Democracy Association", "台灣青年民主協會", "zh-Hant", ["青民協"], [T]),
    8: ("Taiwan Youth Thought Association", "台灣青年思潮協會", "zh-Hant", ["青年思潮"], [T]),
    9: ("Taiwan Student Union", "台灣學生聯合會", "zh-Hant", ["台學聯"], [T]),
    10: ("EdYouth", "台灣一滴優教育協會", "zh-Hant", [], []),
    11: ("Taiwan Youth Generations Common Good Association", "台灣青年世代共好協會", "zh-Hant", ["世代共好"], [T]),
    12: ("g0v", "零時政府", "zh-Hant", [], []),
    13: ("Youth Policy Watch NGO", None, None, [], []),
    14: ("WeVis", None, None, [], []),
    15: ("Bad Student", "นักเรียนเลว", "th", [], []),
    16: ("GoodGovPH", None, None, [], []),
    17: ("DAKILA", None, None, [], []),
    18: ("Think Policy", None, None, [], []),
    19: ("Kawula17", "Yayasan Pelopor Pilihan Tujuhbelas", "id", ["PP17"], []),
    20: ("Feminist Study Circle", "Lingkar Studi Feminis", "id", [], [T]),
    21: ("Architects of Diversity", None, None, ["AOD"], []),
    22: ("UNDI18", None, None, [], []),
    23: ("Community for Advocacy & Political Education", None, None, ["CAPE"], []),
    24: ("Athan", "အသံ", "my", [], [S]),
    25: ("Young Leaders for Active Citizenship", None, None, ["YLAC"], []),
    26: ("NETRI Foundation", None, None, [], []),
    27: ("Youth Policy Forum", None, None, ["YPF"], []),
    28: ("Bargad", None, None, [], []),
    29: ("Youth Initiative", None, None, [], []),
    30: ("Women LEAD Nepal", None, None, [], []),
    31: ("YUWA", "युवा", "ne", [], [S]),
    32: ("Hami Nepal", "हामी नेपाल", "ne", [], [S]),
    33: ("Hashtag Generation", None, None, [], []),
    34: ("Bhutan Centre for Media and Democracy", None, None, ["BCMD"], []),
    35: ('Public Union "Novi Ritm"', "Новый ритм", "ru", [], [S]),
    36: ("ASEAN Youth Forum", None, None, ["AYF"], []),
    37: ("Hong Kong Democracy Council", "香港民主委員會", "zh-Hant", ["HKDC"], [S]),
    38: ("Hong Kong Watch", "香港監察", "zh-Hant", [], [S]),
    39: ("Students for a Free Tibet", None, None, ["SFT"], []),
}

# no: (status, [(primary, secondary, role, roleLocal)], note)
# status: confirmed | partial (일부만 확인) | unknown (미확인) | none (대표자 없음)
REPS = {
    1: ("confirmed", [("Sohee Yang", "양소희", "Founder", "설립자")], None),
    2: ("confirmed", [("Yuki Murohashi", "室橋祐貴", "Representative Director", "代表理事")], None),
    3: ("confirmed", [("Momoko Nojo", "能條桃子", "Representative Director", "代表理事")], None),
    4: ("confirmed", [("Momoko Nojo", "能條桃子", "Representative", "代表"),
                      ("Kazuko Fukuda", "福田和子", "Deputy Representative", "副代表")], None),
    5: ("confirmed", [("Kazuma Ito", "伊藤和真", "CEO", "代表取締役CEO")], None),
    6: ("confirmed", [("Chang Yu-chia", "張祐嘉", "Secretary-General", "秘書長")], None),
    7: ("confirmed", [("Yang Tzu-ying", "楊姿潁", "Chairperson", "理事長")], None),
    8: ("partial", [("Wang Chi-an", "王齊安", "Secretary-General", "秘書長")], "이사장(理事長) 미확인"),
    9: ("confirmed", [("Chen Yu-jen", "陳昱仁", "Chairperson", "理事長")], None),
    10: ("confirmed", [("Tsai Chi-yeh", "蔡其曄", "Chairperson", "理事長")], None),
    11: ("confirmed", [("Chang Yu-meng", "張育萌", "Chairperson", "理事長")], None),
    12: ("none", [], "탈중앙 커뮤니티, 揪松團이 행사 운영"),
    13: ("unknown", [], None),
    14: ("confirmed", [("Thanisara Ruangdej", None, "CEO & Co-founder", None)], None),
    15: ("unknown", [], None),
    16: ("confirmed", [("Dexter Arvin Yang", None, "Founder", None)], None),
    17: ("unknown", [], None),
    18: ("confirmed", [("Andhyta F. Utami", None, "Founder & CEO", None)], None),
    19: ("confirmed", [("Maria Angelica Christy Aka", None, "Co-founder", None),
                       ("Ervina Dian Irawati", None, "Co-founder", None)], None),
    20: ("unknown", [], None),
    21: ("confirmed", [("Jason Wee", None, "Co-founder & Executive Director", None)], None),
    22: ("confirmed", [("Qyira Yusri", None, "Co-founder", None),
                       ("Tharma Pillai", None, "Co-founder", None)], None),
    23: ("none", [], "자원봉사 청년 운영, 코디네이터 명단 비공개"),
    24: ("partial", [("Maung Saungkha", None, "Founder", None)], "현 대표 미확인"),
    25: ("confirmed", [("Rohit Kumar", None, "Co-founder", None),
                       ("Aparajita Bharti", None, "Co-founder", None)], None),
    26: ("confirmed", [("Kanksshi Agarwal", None, "Founder", None)], None),
    27: ("confirmed", [("Aamer Mostaque Ahmed", None, "Executive Director", None)], None),
    28: ("confirmed", [("Sabiha Shaheen", None, "Executive Director", None)], None),
    29: ("confirmed", [("Ganga Bahadur Gautam", None, "President", None)], "14대 회장, 재임 시점 미확인"),
    30: ("confirmed", [("Hima Bista", None, "Executive Director", None),
                       ("Anjali Sah", None, "President", None)], None),
    31: ("confirmed", [("Anita Rawat", None, "President", None)], None),
    32: ("confirmed", [("Sudan Gurung", None, "Founder & President", None)], None),
    33: ("confirmed", [("Senel Wanniarachchi", None, "Co-founder & Director", None)], None),
    34: ("confirmed", [("Tandin Wangmo", None, "Executive Director", None)], None),
    35: ("unknown", [], None),
    36: ("unknown", [], "Regional Coordinator 체제"),
    37: ("partial", [("Anna Kwok", None, "Board Chair", None)], "현 사무총장 미확인"),
    38: ("confirmed", [("Benedict Rogers", None, "Co-founder, Chair & Chief Executive", None)], None),
    39: ("confirmed", [("Tenzin Myinlek", None, "Executive Director", None)], "2026 기준"),
}

EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
PHONE = re.compile(r"^\+?\d[\d\s-]{5,}\d$")
DOMAIN = re.compile(r"^(?:https?://)?(?:[\w-]+\.)+[a-z]{2,}(?:/\S*)?$", re.I)
SOCIAL = re.compile(r"^(Instagram|Facebook|X)( DM)?\s+@?(\S+)$")
PAREN = re.compile(r"^(.*?)\s*\(([^()]*)\)$")
SOCIAL_URL = {
    "instagram": "https://www.instagram.com/{}/",
    "facebook": "https://www.facebook.com/{}",
    "x": "https://x.com/{}",
}


def url(s):
    return s if s.startswith("http") else "https://" + s


def parse_cell(cell):
    """Split a mixed cell into (links, contacts, notes)."""
    links = {"website": None, "instagram": None, "facebook": None, "x": None, "others": []}
    contacts, notes = [], []
    segs = [s.strip() for s in re.split(r"\s+/\s+|\n", cell) if s.strip()]
    while segs:
        seg = segs.pop(0)
        if seg == "미확인":
            continue
        seg_note = None
        m = PAREN.match(seg)
        if m:
            seg, inner = m.group(1).strip(), m.group(2).strip()
            if EMAIL.search(inner) or re.search(r"\w\.[a-z]{2,}", inner):
                segs.insert(0, inner)  # e.g. "(ED: x@y.com)", "(instagram.com/foo)"
            elif "미공개" in inner or "미확인" in inner:
                notes.append(inner)
            else:
                seg_note = inner

        if (e := EMAIL.search(seg)):
            label = seg[:e.start()].strip().rstrip(":").strip() or None
            contacts.append({"type": "email", "value": e.group(), "label": label, "note": seg_note})
        elif (s := SOCIAL.match(seg)):
            platform, handle = s.group(1).lower(), s.group(3)
            links[platform] = links[platform] or SOCIAL_URL[platform].format(handle)
            if s.group(2):
                contacts.append({"type": "dm", "value": links[platform], "label": f"{s.group(1)} DM", "note": seg_note})
        elif PHONE.match(seg):
            contacts.append({"type": "phone", "value": seg, "label": None, "note": seg_note})
        else:
            label, _, rest = seg.rpartition(" ")
            label = label.rstrip(":").strip() or None
            if not DOMAIN.match(rest):
                notes.append(f"{seg} ({seg_note})" if seg_note else seg)
                continue
            u = url(rest)
            if "docs.google.com/forms" in u or "contact" in u:
                contacts.append({"type": "form", "value": u, "label": label, "note": seg_note})
            elif "instagram.com/" in u:
                links["instagram"] = links["instagram"] or u
            elif "facebook.com/" in u:
                links["facebook"] = links["facebook"] or u
            elif links["website"] is None and label is None:
                links["website"] = u
            else:
                links["others"].append({"url": u, "label": label})
    return links, contacts, notes


def parse_country(raw):
    # "홍콩 (미국 거점)" -> country 홍콩, base 미국 / "지역 (동남아)" -> regional
    m = PAREN.match(raw.strip())
    name, inner = (m.group(1), m.group(2)) if m else (raw.strip(), None)
    if name == "지역":
        code, en = COUNTRIES[inner]
        return {"code": code, "ko": inner, "en": en}, None, "regional"
    code, en = COUNTRIES[name]
    country = {"code": code, "ko": name, "en": en}
    if inner and inner.endswith("거점"):
        b = inner.removesuffix("거점").strip()
        return country, {"code": COUNTRIES[b][0], "ko": b, "en": COUNTRIES[b][1]}, "diaspora"
    return country, None, "national"


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def bilingual(row, column):
    """A Korean column with its optional English twin, e.g. 유형 and 유형(EN)."""
    return {"ko": (row[column] or "").strip() or None, "en": (row.get(f"{column}(EN)") or "").strip() or None}


def split_list(cell):
    return [t.strip() for t in (cell or "").split(",") if t.strip()]


def build(row):
    no = int(row["No"])
    primary, secondary, lang, aliases, review = NAMES[no]
    status, people, rep_note = REPS[no]
    country, base, scope = parse_country(row["국가"])
    links, _, link_notes = parse_cell(row["공식 홈페이지"])
    c_links, contacts, contact_notes = parse_cell(row["컨택포인트"])
    for k in ("instagram", "facebook", "x"):  # social handles from the contact column belong in links
        links[k] = links[k] or c_links[k]
    return {
        "id": no,
        "slug": slugify(primary),
        "scope": scope,
        "country": country,
        "base": base,
        "name": {"primary": primary, "secondary": secondary, "secondaryLang": lang},
        "aliases": aliases,
        "representatives": {
            "status": status,
            "people": [{"name": {"primary": p, "secondary": s}, "role": r, "roleLocal": rl}
                       for p, s, r, rl in people],
            "note": rep_note,
        },
        "links": links,
        "linkNote": "; ".join(link_notes) or None,
        "contacts": contacts,
        "contactNote": "; ".join(contact_notes) or None,
        "type": bilingual(row, "유형"),
        "themes": {lang: split_list(cell) for lang, cell in bilingual(row, "핵심 테마").items()},
        "activities": bilingual(row, "주요 활동·성과"),
        "review": review,
    }


def main():
    with SRC.open(encoding="utf-8-sig") as f:
        orgs = [build(r) for r in csv.DictReader(f)]

    # self-check: nothing mechanical slipped through
    assert len(orgs) == len(NAMES) == len(REPS)
    assert len({o["slug"] for o in orgs}) == len(orgs), "duplicate slug"
    for o in orgs:
        for note in (o["linkNote"], o["contactNote"]):
            assert not (note and EMAIL.search(note)), (o["id"], note)
        for c in o["contacts"]:
            if c["type"] == "email":
                assert EMAIL.fullmatch(c["value"]), (o["id"], c)

        for field in ("type", "themes", "activities"):
            assert not re.search("[가-힣]", str(o[field]["en"])), f"Korean text in the English {field} of No {o['id']}"

    OUT.write_text(json.dumps(orgs, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {len(orgs)} orgs -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
