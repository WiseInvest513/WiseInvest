"""Render the teaching figures for articles 9–18 from their reviewed data."""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib import font_manager
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets/source-images/earnings-reading"
PUBLIC = ROOT / "public/images/articles/earnings-reading"
DATA = ASSETS / "data/followup-figures.json"
FONT = Path("/System/Library/Fonts/PingFang.ttc")
if not FONT.exists():
    FONT = Path("/System/Library/Fonts/STHeiti Medium.ttc")
font_manager.fontManager.addfont(str(FONT))
plt.rcParams.update({"font.family": font_manager.FontProperties(fname=str(FONT)).get_name(),
                     "axes.unicode_minus": False, "font.size": 13})
BG, INK, TEAL, GOLD = "#fcfaf5", "#162e45", "#277a79", "#af813e"


def render(item, signature):
    fig = plt.figure(figsize=(12, 6.35), dpi=120, facecolor=BG)
    fig.text(.065, .87, item["title"], fontsize=23, weight="bold", color=INK)
    fig.text(.065, .79, item["unit"], fontsize=13, color="#586773")
    ax = fig.add_axes([.085, .225, .85, .46], facecolor=BG)
    ax.set_axisbelow(True)
    ax.grid(axis="y", color="#e1ddd2", lw=.8)
    ax.axhline(0, color="#a6a298", lw=.9)
    for edge in ax.spines.values():
        edge.set_visible(False)
    series = item["series"]
    x = np.arange(len(item["groups"]))
    width = min(.53, .71 / len(series))
    values = [v for _, group in series for v in group]
    bottom, top = min(0, *values), max(0, *values)
    span = top - bottom
    ax.set_ylim(bottom - (.25 * span if bottom < 0 else 0), top + .22 * span)
    for i, (name, group) in enumerate(series):
        centers = x + (i - (len(series) - 1) / 2) * width
        bars = ax.bar(centers, group, width * .90, label=name, color=[TEAL, GOLD][i], zorder=2)
        ax.bar_label(bars, labels=[f"{v:,.3f}".rstrip("0").rstrip(".") for v in group],
                     padding=4, fontsize=12, color=INK)
    ax.set_xticks(x, item["groups"])
    ax.tick_params(length=0, pad=7, colors=INK)
    if len(series) > 1:
        ax.legend(loc="lower left", bbox_to_anchor=(0, 1.005), frameon=False, ncol=2, fontsize=11)
    fig.text(.065, .062, item["note"], fontsize=11, color="#53616c")
    out = ASSETS / (item["id"] + ".png")
    fig.savefig(out, facecolor=BG)
    plt.close(fig)
    with Image.open(out) as image:
        image.paste(signature, (image.width - signature.width - 32, 22), signature)
        image.save(out)
        image.convert("RGB").save(PUBLIC / (item["id"] + ".webp"), quality=83, method=6)


if __name__ == "__main__":
    with Image.open(ROOT / "public/images/brand/wise-invest-signature.png") as original:
        width = 230
        logo = original.convert("RGBA").resize((width, round(original.height * width / original.width)), Image.Resampling.LANCZOS)
    mask = Image.new("L", logo.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, logo.width-1, logo.height-1), radius=round(.2*logo.height), fill=255)
    from PIL import ImageChops
    logo.putalpha(ImageChops.multiply(logo.getchannel("A"), mask))
    for row in json.loads(DATA.read_text()):
        render(row, logo)
