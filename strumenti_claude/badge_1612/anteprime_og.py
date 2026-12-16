import cairocffi as cairo, math
from PIL import Image
W,H=1200,630
FAM={
 'traguardi':('Traguardi','Casi letti, risposte esatte di fila,\ngiorni di allenamento','star'),
 'distretti':('Distretti e metodiche','Dieci casi di un distretto o di una\nmetodica, con media dell\'80%','target'),
 'percorsi':('Percorsi, ESR e screening','Percorsi completati, curriculum\neuropeo e screening mammografico','cap'),
 'community':('Sfide e community','Sfide vinte, università sul podio,\nautori e revisori dei casi','trophy'),
}
def hexc(h,a=1): h=h.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))+(a,)
def testo(c,x,y,s,size,col,peso=cairo.FONT_WEIGHT_BOLD,fam='Inter'):
    c.select_font_face(fam,cairo.FONT_SLANT_NORMAL,peso); c.set_font_size(size); c.set_source_rgba(*col)
    for i,r in enumerate(s.split('\n')): c.move_to(x,y+i*size*1.25); c.show_text(r)
def stella(c,cx,cy,R,r,n=5):
    for i in range(2*n):
        a=-math.pi/2+i*math.pi/n; rr=R if i%2==0 else r
        (c.move_to if i==0 else c.line_to)(cx+rr*math.cos(a),cy+rr*math.sin(a))
    c.close_path()
def simbolo(c,tipo,cx,cy):
    col=hexc('#0f172a')
    c.set_source_rgba(*col)
    if tipo=='star': stella(c,cx,cy,70,30); c.fill()
    elif tipo=='target':
        c.set_line_width(13)
        for r in (62,36): c.arc(cx,cy,r,0,2*math.pi); c.stroke()
        c.arc(cx,cy,12,0,2*math.pi); c.fill()
        c.set_line_width(9)
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): c.move_to(cx+dx*70,cy+dy*70); c.line_to(cx+dx*86,cy+dy*86); c.stroke()
    elif tipo=='cap':
        c.move_to(cx-80,cy-12); c.line_to(cx,cy-50); c.line_to(cx+80,cy-12); c.line_to(cx,cy+26); c.close_path(); c.fill()
        c.move_to(cx-48,cy+6); c.line_to(cx-48,cy+40); c.curve_to(cx-20,cy+66,cx+20,cy+66,cx+48,cy+40); c.line_to(cx+48,cy+6); c.line_to(cx,cy+30); c.close_path(); c.fill()
        c.set_line_width(7); c.move_to(cx+70,cy-8); c.line_to(cx+70,cy+44); c.stroke(); c.arc(cx+70,cy+50,9,0,2*math.pi); c.fill()
    elif tipo=='trophy':
        c.move_to(cx-50,cy-62); c.line_to(cx+50,cy-62); c.curve_to(cx+50,cy+10,cx+20,cy+26,cx,cy+26); c.curve_to(cx-20,cy+26,cx-50,cy+10,cx-50,cy-62); c.close_path(); c.fill()
        c.set_line_width(11)
        c.arc(cx-50,cy-30,24,math.pi/2,3*math.pi/2); c.stroke(); c.arc(cx+50,cy-30,24,-math.pi/2,math.pi/2); c.stroke()
        c.rectangle(cx-9,cy+24,18,24); c.fill(); c.rectangle(cx-40,cy+46,80,16); c.fill()
def medaglia(c,cx,cy,tipo):
    # nastri
    for s in (-1,1):
        c.move_to(cx+s*30,cy+60); c.line_to(cx+s*95,cy+235); c.line_to(cx+s*62,cy+215); c.line_to(cx+s*45,cy+255); c.line_to(cx+s*-15,cy+85); c.close_path()
        c.set_source_rgba(*hexc('#2563eb' if s<0 else '#1d4ed8')); c.fill()
    # alone
    g=cairo.RadialGradient(cx,cy,100,cx,cy,230); g.add_color_stop_rgba(0,*hexc('#f5c542',.35)); g.add_color_stop_rgba(1,*hexc('#f5c542',0))
    c.set_source(g); c.arc(cx,cy,230,0,2*math.pi); c.fill()
    # bordo dentellato
    stella(c,cx,cy,158,146,n=32); c.set_source_rgba(*hexc('#c8901a')); c.fill()
    g=cairo.RadialGradient(cx-45,cy-50,10,cx,cy,140); g.add_color_stop_rgba(0,*hexc('#fff6d5')); g.add_color_stop_rgba(.55,*hexc('#f5c542')); g.add_color_stop_rgba(1,*hexc('#c8901a'))
    c.set_source(g); c.arc(cx,cy,138,0,2*math.pi); c.fill()
    c.set_line_width(5); c.set_source_rgba(*hexc('#fde68a')); c.arc(cx,cy,118,0,2*math.pi); c.stroke()
    simbolo(c,tipo,cx,cy)
for k,(nome,sotto,tipo) in FAM.items():
    s=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H); c=cairo.Context(s)
    c.set_source_rgba(*hexc('#0f172a')); c.paint()
    c.set_line_width(2)
    for r in range(120,700,70): c.set_source_rgba(*hexc('#38bdf8',.06)); c.arc(930,300,r,0,2*math.pi); c.stroke()
    testo(c,60,100,'BADGE · QUIZ RADIOLOGIA',24,hexc('#38bdf8'))
    testo(c,60,200,'Badge\nverificato',72,hexc('#ffffff'),fam='Inter Display')
    testo(c,60,355,nome,32,hexc('#fbbf24'))
    testo(c,60,410,sotto,26,hexc('#cbd5e1'),peso=cairo.FONT_WEIGHT_NORMAL)
    testo(c,60,560,'radio-quiz.it',40,hexc('#38bdf8'))
    medaglia(c,930,270,tipo)
    s.write_to_png(f'badge-{k}.png')
    Image.open(f'badge-{k}.png').convert('RGB').save(f'badge-{k}.jpg',quality=86)
print('ok')
