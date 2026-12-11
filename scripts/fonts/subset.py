"""Builds the page's self-hosted fonts (assets/fonts/*.woff2) from the
upstream variable TTFs of Google Fonts (github.com/google/fonts, ofl/):

    BigShoulders[opsz,wght].ttf      -> big-shoulders-latin.woff2
    InstrumentSans[wdth,wght].ttf    -> instrument-sans-latin.woff2
    MartianMono[wdth,wght].ttf       -> martian-mono-latin.woff2

Each one is pinned to the axes the page uses (fewer bytes) and cut down to the
latin subset, the same unicode-range the @font-face rules declare.

    python scripts/fonts/subset.py <folder with the TTFs>

Needs fonttools and brotli (pip install fonttools brotli).
"""
import io
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets' / 'fonts'

# Keep in step with the unicode-range in the .dc.html's @font-face rules.
UNICODES = (
    '0000-00FF 0131 0152-0153 02BB-02BC 02C6 02DA 02DC 0304 0308 0329 '
    '2000-206F 20AC 2122 2190-2199 2212 2215 FEFF FFFD'
)

FONTS = [
    # Titles: the display optical size, bold to black.
    ('BigShoulders[opsz,wght].ttf', 'big-shoulders-latin.woff2', {'opsz': 72, 'wght': (600, 900)}),
    # Text: normal width, regular to bold.
    ('InstrumentSans[wdth,wght].ttf', 'instrument-sans-latin.woff2', {'wdth': 100, 'wght': (400, 700)}),
    # Terminal and labels: the narrowest width, whose 0.6 em advance matches
    # the monospace the layout was drawn for.
    ('MartianMono[wdth,wght].ttf', 'martian-mono-latin.woff2', {'wdth': 75, 'wght': (400, 700)}),
]


def unicodes() -> list[int]:
    out: list[int] = []
    for part in UNICODES.split():
        a, _, b = part.partition('-')
        out.extend(range(int(a, 16), int(b or a, 16) + 1))
    return out


def main(src: Path) -> None:
    for name, target, axes in FONTS:
        pinned = instancer.instantiateVariableFont(TTFont(src / name), axes)
        # Round-trip through bytes: the subsetter trips over the instancer's
        # lazily loaded variation tables.
        buf = io.BytesIO()
        pinned.save(buf)
        buf.seek(0)
        font = TTFont(buf)
        opts = subset.Options()
        opts.flavor = 'woff2'
        opts.layout_features = ['*']
        opts.name_IDs = ['*']
        opts.notdef_outline = True
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=unicodes())
        sub.subset(font)
        font.flavor = 'woff2'
        font.save(OUT / target)
        print(f'{target}: {(OUT / target).stat().st_size // 1024} KB')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(Path(sys.argv[1]))
