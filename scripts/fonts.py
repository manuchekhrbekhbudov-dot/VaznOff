"""
Шрифтҳои сайт: src/fonts/onest.woff2 (матн) ва src/fonts/geologica.woff2 (сарлавҳа ва рақам).

Google Fonts онҳоро дар 7 файл медиҳад (≈ 140 КБ), сайти мо танҳо тоҷикӣ, русӣ ва лотинии оддӣ мехоҳад.
Ин ҷо ҳамон шрифтҳо, вале танҳо бо аломатҳои даркорӣ ва ғафсии 400–800: ду файл, ≈ 53 КБ.
Сохтан ҳам акнун интернет намехоҳад. Иҷозатномаи ҳарду: SIL OFL 1.1 (src/fonts/OFL.txt).

    pip install fonttools brotli
    python3 scripts/fonts.py

Агар дар матнҳо аломати нав пайдо шавад, src/fonts/fonts.test.ts мегӯяд: онро ба рӯйхати поён илова кунед.
"""
import io
import pathlib
import re
import urllib.parse
import urllib.request

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASCII = "".join(map(chr, range(0x20, 0x7F)))
LATIN1 = "".join(map(chr, range(0xC0, 0x100)))  # номҳои хориҷӣ: é, ö, ü
CYRILLIC = "".join(map(chr, range(0x410, 0x450))) + "ЁёҒғҚқҲҳҶҷӢӣӮӯ" + "ЄєІіЇїЎўҐґ"
SIGNS = "\u00a0«»°±·×÷¼½¾©®§–—‘’“”„•…‹›№€−≈≠≤≥←↑→↓⅛✓"
FONTS = {"Onest": ASCII + LATIN1 + CYRILLIC + SIGNS, "Geologica": ASCII + CYRILLIC + SIGNS}
CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"


def get(url: str) -> bytes:
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": CHROME}), timeout=60).read()


for family, chars in FONTS.items():
    css = get(f"https://fonts.googleapis.com/css2?family={family}:wght@100..900&text={urllib.parse.quote(chars)}").decode()
    font = TTFont(io.BytesIO(get(re.search(r"url\(([^)]+)\)", css)[1])))
    font = instancer.instantiateVariableFont(font, {"wght": (400, 800)})
    o = subset.Options()
    o.flavor, o.hinting, o.name_IDs = "woff2", False, [0, 1, 2, 3, 4, 5, 6, 13, 14]
    o.layout_features = ["kern", "calt", "ccmp", "locl", "tnum", "pnum", "liga"]
    s = subset.Subsetter(o)
    s.populate(text=chars)
    s.subset(font)
    out = ROOT / "src/fonts" / f"{family.lower()}.woff2"
    subset.save_font(font, str(out), o)
    missing = "".join(c for c in chars if ord(c) not in font.getBestCmap())
    print(f"{out.name}: {out.stat().st_size / 1024:.1f} КБ" + (f", дар шрифт нест: {missing}" if missing else ""))
