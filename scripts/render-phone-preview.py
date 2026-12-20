"""Rebuild a linked phone-style README grid from the public-facing launcher artwork."""
import html, io, json, math, re
from pathlib import Path
import cairosvg
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/"assets/launcher-source"
OUT=ROOT/"assets/launcher-tiles"
OUT.mkdir(parents=True,exist_ok=True)
DATA=json.loads((ROOT/"data/launcher-preview.json").read_text())
W,H=720,1312
DISPLAY_WIDTH=320
X=[0,193,355,517,720]
Y=[130,306,482,658,834,1010]
CX=[117,274,436,602]
FONT="/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
def font(size, serif=False):
    return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf" if serif else FONT,size)
def mask(size,r):
    m=Image.new("L",size)
    ImageDraw.Draw(m).rounded_rectangle((0,0,size[0]-1,size[1]-1),radius=r,fill=255)
    return m
def paste_rounded(target, im, box, radius):
    x,y,w,h=box
    target.paste(im,(x,y),mask((w,h),radius))
def text(draw, xy, value, size=19, color="white", shadow=True, serif=False):
    f=font(size,serif)
    if shadow:
        draw.text((xy[0]+1,xy[1]+2),value,font=f,fill="#333333",anchor="mm",stroke_width=1,stroke_fill="#555555")
    draw.text(xy,value,font=f,fill=color,anchor="mm")
def fit_label(label,limit=150):
    f=font(18)
    if f.getlength(label)<=limit:return label
    while label and f.getlength(label+"…")>limit:label=label[:-1]
    return label+"…"
with Image.open(SRC/"wallpaper.jpg") as src:
    wallpaper=ImageOps.fit(src.convert("RGB"),(696,1230),method=Image.Resampling.LANCZOS)
screen=Image.new("RGB",(W,H),"#fafafa")
screen.paste(wallpaper,(12,70))
d=ImageDraw.Draw(screen)
d.rectangle((12,12,708,69),fill="#fafafa")
text(d,(75,41),"9:58",25,"#17191d",False)
d.rounded_rectangle((273,24,447,57),radius=18,fill="#090b0f")
for i in range(4):d.rounded_rectangle((566+9*i,47-4*i,571+9*i,49),radius=2,fill="#191b20")
d.rounded_rectangle((616,31,656,50),radius=5,outline="#191b20",width=2)
d.rounded_rectangle((620,35,652,46),radius=2,fill="#191b20")
d.rectangle((657,37,660,44),fill="#191b20")
# The 2x2 clock occupies the same four cells as the reference.
clock_box=(55,140,290,286)
x,y,w,h=clock_box
clock=Image.blend(screen.crop((x,y,x+w,y+h)),Image.new("RGB",(w,h),"#14171b"),0.78)
cd=ImageDraw.Draw(clock)
center=(w//2,h//2)
cd.ellipse((20,20,w-20,h-20),outline="#9c9c9c",width=2)
for i in range(60):
    angle=i*math.pi/30
    outer=120; inner=108 if i%5==0 else 116
    cd.line((center[0]+math.sin(angle)*inner,center[1]-math.cos(angle)*inner,center[0]+math.sin(angle)*outer,center[1]-math.cos(angle)*outer),fill="#969696",width=2 if i%5==0 else 1)
cd.line((center[0],center[1],center[0]-44,center[1]-85),fill="#aaaaaa",width=3)
cd.line((center[0],center[1],center[0]-95,center[1]+5),fill="#aaaaaa",width=3)
text(cd,(w//2,130),"09:58",54,serif=True)
text(cd,(w//2,177),"SUN, DEC 20, 2026",17)
paste_rounded(screen,clock,clock_box,36)
d=ImageDraw.Draw(screen)
text(d,(200,451),"Window Brain 時計",18)
# Dock uses the same wallpaper under its frosted plate.
dock=(36,1098,648,177)
dx,dy,dw,dh=dock
blur=screen.crop((dx,dy,dx+dw,dy+dh)).filter(ImageFilter.GaussianBlur(13))
blur=Image.blend(blur,Image.new("RGB",(dw,dh),"#eeeeee"),.44)
paste_rounded(screen,blur,dock,48)
def icon_asset(item,size):
    path=SRC/item["icon"]
    if path.suffix==".svg":
        raw=cairosvg.svg2png(url=str(path),output_width=size,output_height=size)
        with Image.open(io.BytesIO(raw)) as im: asset=im.convert("RGBA")
    else:
        with Image.open(path) as im:asset=im.convert("RGBA")
        asset=ImageOps.contain(asset,(size,size),method=Image.Resampling.LANCZOS)
    tile=Image.new("RGBA",(size,size),item["bg"])
    tile.alpha_composite(asset,((size-asset.width)//2,(size-asset.height)//2))
    return tile.convert("RGB")
for a in DATA["apps"]:
    row,col=a["row"],a["col"]
    cy=1180 if row==5 else 196+row*176
    cx=CX[col]
    size=112
    paste_rounded(screen,icon_asset(a,size),(cx-size//2,cy-size//2,size,size),25)
    if row!=5:text(ImageDraw.Draw(screen),(cx,cy+78),fit_label(a["label"]),18)
d=ImageDraw.Draw(screen)
d.rounded_rectangle((301,1024,419,1080),radius=26,fill="#54545a")
d.ellipse((320,1041,334,1055),outline="white",width=2)
d.line((332,1053,338,1059),fill="white",width=2)
text(d,(374,1051),"検索",19)
d.rounded_rectangle((264,1282,456,1289),radius=4,fill="#222222")
frame=Image.new("RGBA",(W,H),"#17191e")
frame.paste(screen.convert("RGBA"),(0,0),mask((W,H),50))
frame.save(OUT/"complete.png",optimize=True)
def crop(name,box):
    frame.crop(box).save(OUT/(name+".png"),optimize=True)
def img(name,width,alt,url=None):
    image=f'<img src="./assets/launcher-tiles/{name}.png" width="{width}" alt="{html.escape(alt,quote=True)}" />'
    return f'<a href="{html.escape(url,quote=True)}">{image}</a>' if url else image
def strip(name,start,end):
    crop(name,(0,start,W,end))
    return img(name,DISPLAY_WIDTH,"")
rows=[strip("top",0,Y[0])]
items={(a["row"],a["col"]):a for a in DATA["apps"]}
for row in range(5):
    parts=[]
    for col in range(4):
        name=f"r{row}c{col}"
        crop(name,(X[col],Y[row],X[col+1],Y[row+1]))
        a=items.get((row,col))
        url=a["url"] if a else DATA["clockUrl"]
        alt=a["label"] if a else "Window Brain clock"
        width=(X[col+1]*DISPLAY_WIDTH//W)-(X[col]*DISPLAY_WIDTH//W)
        parts.append(img(name,width,alt,url))
    rows.append("".join(parts))
rows.append(strip("search",Y[-1],1098))
parts=[]
for col in range(4):
    a=items[(5,col)]
    name=f"dock{col}"
    crop(name,(X[col],1098,X[col+1],1275))
    parts.append(img(name,(X[col+1]*DISPLAY_WIDTH//W)-(X[col]*DISPLAY_WIDTH//W),a["label"],a["url"]))
rows.append("".join(parts))
rows.append(strip("bottom",1275,H))
section='<!-- launcher:start -->\n<p align="center">'+ "<br />".join(rows)+'</p>\n<p align="center"><sub>Tap an app icon to open the project directly. Static preview.</sub></p>\n<!-- launcher:end -->'
readme=ROOT/"README.md"
old=readme.read_text(encoding="utf-8")
if "<!-- launcher:start -->" in old:
    new=re.sub(r"<!-- launcher:start -->[\s\S]*?<!-- launcher:end -->",lambda _:section,old,count=1)
else:
    start=old.index("## Projects\n")+len("## Projects\n")
    end=old.index("## Tech Stack",start)
    new=old[:start]+"\n"+section+"\n\n"+old[end:]
readme.write_text(new,encoding="utf-8")
assert len(DATA["apps"])==20 and len(list(OUT.glob("*.png")))==28
print("Rendered 24 clickable tile regions and 3 frame strips.")
