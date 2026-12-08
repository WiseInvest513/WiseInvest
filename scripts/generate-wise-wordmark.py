"""Outline the Wise Invest lettering with the same font/weight/shear as WiseTicks.

Offline authoring dependency: fontTools + Brotli. The website only serves SVG.
Font license and source are retained in assets/brand/.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

root = Path(__file__).resolve().parent.parent
font = instantiateVariableFont(TTFont(root / "assets/brand/SpaceGrotesk-VF.woff2"), {"wght": 650})
glyphs = font.getGlyphSet()
cmap = font.getBestCmap()
cursor = 55
paths = []
for index, char in enumerate("WiseInvest"):
    name = cmap[ord(char)]
    pen = SVGPathPen(glyphs)
    transform = TransformPen(pen, (1, 0, .13, -1, cursor, 770))
    if char == "i":
        # Match the outlined WiseTicks stem and its custom diamond-shaped dot.
        transform.moveTo((74, 0))
        transform.lineTo((74, 495))
        transform.lineTo((194, 495))
        transform.lineTo((194, 0))
        transform.closePath()
    elif char == "I":
        # A legible capital I with a rising top terminal, echoing WiseTicks' T.
        # The bottom bar distinguishes it from a T or a lowercase l at nav size.
        for i, p in enumerate([
            (20, 0), (20, 110), (125, 110), (125, 585),
            (20, 585), (20, 700), (283, 700), (343, 760),
            (438, 760), (278, 585), (251, 585), (251, 110),
            (356, 110), (356, 0),
        ]):
            (transform.moveTo if i == 0 else transform.lineTo)(p)
        transform.closePath()
    else:
        glyphs[name].draw(transform)
    paths.append(("ink" if index < 4 else "accent", pen.getCommands()))
    if char == "i":
        dot = SVGPathPen(glyphs)
        dp = TransformPen(dot, (1, 0, .13, -1, cursor, 770))
        for i, p in enumerate([(134, 708), (209, 633), (134, 558), (59, 633)]):
            (dp.moveTo if i == 0 else dp.lineTo)(p)
        dp.closePath()
        paths.append(("accent", dot.getCommands()))
    cursor += (410 if char == "I" else font['hmtx'].metrics[name][0]) - 14
width = round(cursor + 75)
out = root / "public/images/brand"
out.mkdir(parents=True, exist_ok=True)
for suffix, ink, accent in [("", "#17243E", "#4164ED"), ("-dark", "#F1F5FF", "#91A7FF")]:
    body = "\n".join(f'<path fill="{ink if role == "ink" else accent}" d="{d}"/>' for role, d in paths)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 810" role="img"><title>Wise Invest</title>\n{body}\n</svg>\n'
    (out / f"wise-invest-wordmark{suffix}.svg").write_text(svg)
print(f"Wise Invest wordmark: outlined {width} × 810, light and dark exports.")
