"""Rasterize the profile phone illustration with the actual embedded launcher artwork."""
import base64
import io
import re
import xml.etree.ElementTree as ET
from pathlib import Path

import cairosvg
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SVG = ROOT / "assets/webos-iphone.svg"
PNG = ROOT / "assets/webos-iphone.png"
NS = "{http://www.w3.org/2000/svg}"
SCALE = 2
SIZE = 52 * SCALE
ET.register_namespace("", NS[1:-1])
tree = ET.fromstring(SVG.read_bytes())
tiles = []
for group in tree.iter(NS + "g"):
    for node in list(group):
        if node.tag != NS + "image":
            continue
        match = re.fullmatch(r"translate\((\d+) (\d+)\)", group.attrib.get("transform", ""))
        if not match:
            raise ValueError("Unexpected icon position")
        uri = node.attrib["href"]
        mime, encoded = uri.split(";base64,", 1)
        data = base64.b64decode(encoded, validate=True)
        if mime == "data:image/svg+xml":
            data = cairosvg.svg2png(bytestring=data, output_width=SIZE, output_height=SIZE)
        elif mime != "data:image/png":
            raise ValueError("Unsupported icon format")
        with Image.open(io.BytesIO(data)) as source:
            icon = source.convert("RGBA")
        icon.thumbnail((SIZE, SIZE), Image.Resampling.LANCZOS)
        tile = Image.new("RGBA", (SIZE, SIZE), "#20242b")
        tile.alpha_composite(icon, ((SIZE-icon.width)//2, (SIZE-icon.height)//2))
        mask = Image.new("L", (SIZE*2, SIZE*2))
        ImageDraw.Draw(mask).rounded_rectangle((0,0,SIZE*2-1,SIZE*2-1), radius=12*SCALE*2, fill=255)
        tile.putalpha(mask.resize((SIZE,SIZE), Image.Resampling.LANCZOS))
        tiles.append((int(match[1])*SCALE,int(match[2])*SCALE,tile))
        group.remove(node)
if len(tiles) != 20:
    raise ValueError(f"Expected 20 icon tiles, got {len(tiles)}")
base = cairosvg.svg2png(bytestring=ET.tostring(tree, encoding="utf-8"), output_width=350*SCALE, output_height=718*SCALE)
with Image.open(io.BytesIO(base)) as source:
    frame = source.convert("RGBA")
for x,y,tile in tiles:
    frame.alpha_composite(tile, (x,y))
frame.save(PNG, optimize=True)
with Image.open(PNG) as check:
    assert check.size == (700,1436)
    check.verify()
readme = ROOT / "README.md"
old = readme.read_text(encoding="utf-8")
new = old.replace('src="./assets/webos-iphone.svg"', 'src="./assets/webos-iphone.png"')
if 'src="./assets/webos-iphone.png"' not in new:
    raise ValueError("Phone preview not found in README")
readme.write_text(new,encoding="utf-8")
print(f"Rendered {len(tiles)} existing icon tiles: {PNG.stat().st_size} bytes")
