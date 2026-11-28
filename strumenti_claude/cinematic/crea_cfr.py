import sys; from PIL import Image
b=sys.argv[1]; d='/Volumes/Caloggero/strumenti_claude/cinematic/schermate/'
im=[Image.open(f'{d}{b}_{r}.png').convert('RGB') for r in ('standard','morbido','intenso')]
bb=None
for x in im:
    g=x.convert('L').point(lambda v:255 if v>30 else 0).getbbox(); bb=g if bb is None else (min(bb[0],g[0]),min(bb[1],g[1]),max(bb[2],g[2]),max(bb[3],g[3]))
im=[x.crop(bb) for x in im]; w,h=im[0].size; o=Image.new('RGB',(w*3+20,h),(16,17,20)); [o.paste(x,(i*(w+10),0)) for i,x in enumerate(im)]; o.thumbnail((1800,900)); o.save(f'{d}cfr_{b}.png'); print(o.size)
