"""Muhasebe Paketi telefon görselleri: Blender (bpy) ile çizilir, saydam zeminli.
Kullanım: python uret.py <ad> <çıktı.png> [boyut] [örnek]"""
import bpy, math, os, sys
from mathutils import Vector
ad, out = sys.argv[1], sys.argv[2]
ad, _, KAT = ad.partition('-')  # hero-arka / hero-on / hero-buyutec: aynı kameradan ayrı katman
FONT = os.environ.get('CG_TTF', 'cg%d.ttf')  # ClashGrotesk woff2 dosyalarının ttf hâli
PX = int(sys.argv[3]) if len(sys.argv) > 3 else 400
SM = int(sys.argv[4]) if len(sys.argv) > 4 else 32
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
F6 = bpy.data.fonts.load(FONT % 600); F5 = bpy.data.fonts.load(FONT % 500)

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c] + [1]
def mat(n, col, rough=.35, metal=0, coat=0, trans=0, emit=0, ior=1.45):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; i = b.inputs
    i['Base Color'].default_value = srgb(col); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal
    i['Coat Weight'].default_value = coat; i['Transmission Weight'].default_value = trans; i['IOR'].default_value = ior
    if emit: i['Emission Color'].default_value = srgb(col); i['Emission Strength'].default_value = emit
    return m
KAGIT = mat('kagit', '#f7f8fb', .55); MAVI = mat('mavi', '#1f5bff', .28, coat=.6); LACI = mat('laci', '#0b1c56', .3, coat=.5)
PIRINC = mat('pirinc', '#e9b04a', .22, 1); YESIL = mat('yesil', '#12b981', .3, coat=.5); AMBER = mat('amber', '#ffb020', .4, coat=.3)
MUREK = mat('murek', '#14213d', .6); GRI = mat('gri', '#b9c4d8', .6); CELIK = mat('celik', '#c9d4e8', .24, 1); BEYAZ = mat('beyaz', '#ffffff', .3, coat=.5)
CAM = mat('cam', '#eaf2ff', .02, trans=1, ior=1.03); ACIK = mat('acik', '#8fb4ff', .35, coat=.4); BUGDAY = mat('bugday', '#f0b63c', .45)
ISIK = mat('isik', '#4f8bff', .4, emit=2.5)

def ekle(o, m, par=None, smooth=True):
    if m: o.data.materials.append(m)
    if par: o.parent = par
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
        k = o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o
def bos(loc=(0,0,0), rot=(0,0,0), par=None, s=1):
    o = bpy.data.objects.new('e', None); S.collection.objects.link(o)
    o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; o.scale = (s,)*3; o.parent = par; return o
def kutu(d, loc, m, r=.04, par=None, rot=(0,0,0), seg=5):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = d
    bpy.ops.object.transform_apply(scale=True); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]
    if r: b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = seg
    return ekle(o, m, par)
def silindir(r, h, loc, m, par=None, rot=(0,0,0), bev=.02, v=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=v); o = bpy.context.object
    o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 4; b.limit_method = 'ANGLE'
    return ekle(o, m, par)
def kure(r, loc, m, par=None, s=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=64, ring_count=32); o = bpy.context.object
    o.location = loc; o.scale = s; return ekle(o, m, par)
def halka(R, r, loc, m, par=None, rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=128, minor_segments=24); o = bpy.context.object
    o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; return ekle(o, m, par)
def torna(prof, loc, m, par=None, seg=96, rot=(0,0,0)):
    vs, fs = [], []; n = len(prof)
    for k in range(seg):
        a = 2*math.pi*k/seg
        for r, z in prof: vs.append((r*math.cos(a), r*math.sin(a), z))
    for k in range(seg):
        for j in range(n-1):
            a, b = k*n+j, ((k+1) % seg)*n+j; fs.append((a, b, b+1, a+1))
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new('t', me); S.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]
    ekle(o, m, par); o.modifiers.clear(); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; return o
def yazi(t, loc, b, m, par=None, rot=(0,0,0), hiza='LEFT', der=.004, f=F6):
    c = bpy.data.curves.new('y', 'FONT'); c.body = t; c.size = b; c.font = f; c.extrude = der; c.align_x = hiza; c.align_y = 'CENTER'
    o = bpy.data.objects.new('y', c); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = [math.radians(a) for a in rot]; return ekle(o, m, par)
def cizgi(pts, r, m, par=None, loc=(0,0,0), rot=(0,0,0), duz=True):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 8; c.use_fill_caps = True
    if duz:
        s = c.splines.new('POLY'); s.points.add(len(pts)-1)
        for p, q in zip(s.points, pts): p.co = (*q, 1)
    else:
        s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
        for p, q in zip(s.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = 'AUTO'
        s.resolution_u = 24
    o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; ekle(o, m, par)
    if duz:
        for q in (pts[0], pts[-1], *pts[1:-1]):
            k = kure(r, q, m, o)
    return o
def tik(loc, b, m, par=None, r=.05, rot=(0,0,0)):
    return cizgi([(-.45*b, 0, 0), (-.12*b, -.32*b, 0), (.5*b, .38*b, 0)], r, m, par, loc, rot)
def lira(loc, b, m, par=None, r=.05, rot=(0,0,0)):
    e = bos(loc, rot, par)
    cizgi([(-.12*b, .5*b, 0), (-.12*b, -.45*b, 0)], r, m, e)
    cizgi([(-.12*b, -.45*b, 0), (.16*b, -.38*b, 0), (.36*b, -.16*b, 0), (.4*b, .04*b, 0)], r, m, e, duz=False)
    for d in (0, -.19*b): cizgi([(-.36*b, .02*b+d, 0), (.22*b, .26*b+d, 0)], r*.85, m, e)
    return e
def sayfa(par, w=1.5, h=2.1, egri=.10, m=KAGIT):
    """Hafif kıvrık kâğıt; yüzü +Z."""
    n = 40; vs, fs = [], []
    for j in range(n+1):
        for i in range(n+1):
            u, v = i/n-.5, j/n-.5
            vs.append((u*w, v*h, egri*(math.sin((v+.5)*math.pi*1.1)*.6 + (u*u)*1.2)))
    for j in range(n):
        for i in range(n): a = j*(n+1)+i; fs.append((a, a+1, a+n+2, a+n+1))
    me = bpy.data.meshes.new('s'); me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new('s', me); S.collection.objects.link(o); ekle(o, m, par); o.modifiers.clear()
    k = o.modifiers.new('k', 'SOLIDIFY'); k.thickness = .018; k.offset = -1
    return lambda x, y: egri*(math.sin((y/h+.5)*math.pi*1.1)*.6 + ((x/w)**2)*1.2) + .012
def fatura(par, no, tutar, vurgu=None, w=1.5, h=2.1, egri=.10):
    z = sayfa(par, w, h, egri)
    kutu((w*.86, .30, .012), (0, h*.39, z(0, h*.39)+.02), vurgu or MAVI, .03, par, seg=3)
    yazi('e-Fatura', (-w*.37, h*.39, z(0, h*.39)+.032), .17, BEYAZ if vurgu is not AMBER else MUREK, par)
    yazi(no, (-w*.42, h*.255, z(0, h*.255)+.013), .125, MUREK, par, f=F5, der=.001)
    for k in range(5):
        y = h*(.15-.095*k)
        kutu((w*(.46-.06*(k % 3)), .05, .01), (-w*.42+w*(.46-.06*(k % 3))/2, y, z(-w*.2, y)+.008), GRI, .004, par, seg=2)
        kutu((w*.17, .05, .01), (w*.335, y, z(w*.33, y)+.008), GRI, .004, par, seg=2)
    y = -h*.36
    kutu((w*.86, .014, .01), (0, y+.15, z(0, y+.15)+.01), MUREK, 0, par)
    yazi('KDV', (-w*.42, y, z(-w*.3, y)+.013), .17, MUREK, par, f=F5, der=.001)
    yazi(tutar, (w*.42, y, z(w*.3, y)+.013), .21, MUREK, par, hiza='RIGHT', der=.001)
    return z
def buyutec(par, loc, rot, R=.62):
    e = bos(loc, rot, par)
    halka(R, .075, (0,0,0), PIRINC, e); halka(R*.93, .03, (0,0,.03), LACI, e)
    c = kure(R*.93, (0,0,0), CAM, e, (1,1,.10))
    silindir(.075, .3, (0, -R-.17, 0), PIRINC, e, (90,0,0)); silindir(.115, .95, (0, -R-.75, 0), LACI, e, (90,0,0), .05)
    silindir(.12, .06, (0, -R-.33, 0), PIRINC, e, (90,0,0), .015)
    return e
def muhur(par, loc, rot, m, b=.42, isaret='tik'):
    e = bos(loc, rot, par); vs = 20
    silindir(b, .13, (0,0,0), m, e, bev=.04); halka(b*.82, .018, (0,0,.07), BEYAZ, e)
    if isaret == 'tik': tik((0,-.01,.09), b*1.0, BEYAZ, e, .05)
    else:
        cizgi([(0, b*.45, .09), (0, -b*.08, .09)], .055, BEYAZ, e); kure(.065, (0, -b*.42, .09), BEYAZ, e)
    return e
def sikke(par, loc, rot=(0,0,0), r=.3, isaret=True):
    e = bos(loc, rot, par); silindir(r, .09, (0,0,0), PIRINC, e, bev=.025); halka(r*.84, .016, (0,0,.045), PIRINC, e)
    if isaret: lira((0,0,.05), r*.95, PIRINC, e, .028)
    return e

kok = bos()
KAM = dict(loc=(0, -9, 3.2), hedef=(0, 0, 0), mm=70)
if ad == 'hero':
    # Fatura yelpazesi: arkada eşleşenler, önde eksik olan; büyüteç üstünde
    dizi = [(-1.15, .9, .75, -20, 'GFE20260141', '400,00', None), (1.15, .95, .7, 18, 'GFE20260142', '96,00', None),
            (-.62, .45, .42, -9, 'GFE20260143', '250,00', None), (.72, .5, .38, 10, 'GFE20260144', '72,00', None)]
    for x, y, z, r, no, t, v in dizi if KAT in ('', 'arka') else []:
        fatura(bos((x, y, z-.2), (72, r*.35, r*.8), kok), no, t, v)
    on = bos((0, -.35, -.35), (74, -3, -4), kok, 1.18)
    if KAT in ('', 'on'): fatura(on, 'GFE20260145', '850,00', AMBER, egri=.12)
    if KAT in ('', 'buyutec'): buyutec(kok, (.385, -1.05, -.99), (76, -46, 0), .52)
    for x, y, z, r in ((-1.45, -.9, -1.25, 20), (-1.2, -1.25, -1.33, 0)) if KAT in ('', 'on') else (): sikke(kok, (x, y, z), (12, r, 0), .26)
    KAM = dict(loc=(0, -11, 1.6), hedef=(.06, 0, -.17), mm=80)
elif ad == 'kdv':
    KAM['mm'] = 76; KAM['hedef'] = (.12, 0, -.22)
    fatura(bos((-.42, .45, .12), (70, -10, -14), kok), 'GFE20260141', '400,00')
    fatura(bos((.25, -.1, 0), (72, 6, 8), kok, 1.1), 'GFE20260145', '850,00', AMBER)
    buyutec(kok, (.50, -.95, -.64), (74, -52, 0), .47)
    muhur(kok, (-1.02, -.5, -.72), (70, 0, 10), YESIL, .42)
elif ad == 'mizan':
    torna([(0, -1.55), (.85, -1.55), (.88, -1.48), (.8, -1.4), (.35, -1.33), (.14, -1.2), (.1, -.9), (.09, .2), (.09, .75), (.15, .85), (.12, .95), (0, 1.0)], (0,0,0), PIRINC, kok)
    kure(.15, (0, 0, 1.1), MAVI, kok)
    kol = bos((0, 0, .85), (0, 5, 0), kok)
    cizgi([(-1.35, 0, 0), (-.7, 0, .12), (0, 0, .06), (.7, 0, .12), (1.35, 0, 0)], .055, PIRINC, kol, duz=False)
    for s in (-1, 1):
        kure(.09, (s*1.35, 0, 0), PIRINC, kol)
        z0 = .85 - s*1.35*math.sin(math.radians(5)); e = bos((s*1.345, 0, z0), (0,0,0), kok)
        for a in (30, 150, 270):
            cizgi([(0,0,0), (.55*math.cos(math.radians(a)), .55*math.sin(math.radians(a)), -1.15)], .012, CELIK, e)
        torna([(0, -1.42), (.3, -1.38), (.52, -1.25), (.6, -1.13), (.57, -1.13), (.49, -1.23), (.28, -1.34), (0, -1.37)], (0,0,0), MAVI, e)
        if s < 0:
            for k in range(4): sikke(e, (.03*(-1)**k, 0, -1.28+.095*k), (0, 0, 40*k), .3, k == 3)
        else:
            for k, (m, r) in enumerate(((LACI, 8), (KAGIT, -6), (ACIK, 14))): kutu((.72, .5, .12), (0, 0, -1.24+.125*k), m, .025, e, (0, 0, r))
    KAM['loc'] = (-1.6, -9, 2.6); KAM['hedef'] = (0, 0, -.25)
elif ad == 'sgk':
    p = bos((-.35, .35, .05), (72, -6, -10), kok, 1.05)
    kutu((1.75, 2.4, .1), (0, 0, -.08), LACI, .08, p); kutu((1.5, 2.05, .03), (0, -.08, 0), KAGIT, .01, p)
    kutu((.7, .22, .14), (0, 1.12, .05), PIRINC, .06, p)
    for k in range(4):
        y = .62-.46*k; kutu((.28, .28, .05), (-.5, y, .03), YESIL if k < 3 else AMBER, .05, p)
        if k < 3: tik((-.5, y, .07), .2, BEYAZ, p, .025)
        kutu((.72, .07, .02), (.2, y+.06, .025), GRI, .005, p); kutu((.45, .07, .02), (.065, y-.08, .025), GRI, .005, p)
    # süt güğümü
    g = bos((.98, -.55, -1.3), (0, 0, -20), kok, .92)
    torna([(0, 0), (.5, 0), (.56, .05), (.56, .12), (.54, .16), (.55, .95), (.5, 1.12), (.31, 1.33), (.3, 1.46), (.38, 1.52), (.38, 1.58), (.33, 1.6), (0, 1.6)], (0,0,0), CELIK, g)
    torna([(0, 1.56), (.35, 1.56), (.36, 1.66), (.2, 1.74), (.09, 1.76), (.09, 1.84), (0, 1.86)], (0,0,0), MAVI, g)
    halka(.555, .022, (0,0,.35), CELIK, g); halka(.555, .022, (0,0,.85), CELIK, g)
    for s in (-1, 1): cizgi([(s*.5, 0, 1.0), (s*.72, 0, 1.12), (s*.66, 0, 1.34), (s*.36, 0, 1.38)], .035, CELIK, g, duz=False)
    # başaklar
    for x, e, yk in ((-1.28, -10, 1.15), (-1.02, 4, 1.4), (-1.5, -22, .95)):
        b = bos((x*.35-.75, -.75, -1.32), (8, e, 0), kok); cizgi([(0,0,0), (0,0,yk)], .02, BUGDAY, b)
        for k in range(6):
            for s in (-1, 1): q = kure(.075, (s*.07, 0, yk-.1+.11*k), BUGDAY, b, (.62, .55, 1.25)); q.rotation_euler = (0, s*.45, 0)
        kure(.075, (0, 0, yk+.62), BUGDAY, b, (.6, .5, 1.4))
elif ad == 'kasa':
    k = bos((.25, .1, 0), (0, 0, 20), kok, .92)
    # gövde: içi boş
    W = 2.3; t = .2
    kutu((W, .16, W), (0, .85, 0), LACI, .05, k)
    for s in (-1, 1):
        kutu((t, 1.7, W), (s*(W/2-t/2), 0, 0), LACI, .06, k); kutu((W, 1.7, t), (0, 0, s*(W/2-t/2)), LACI, .06, k)
        for u in (-1, 1): silindir(.13, .16, (s*.85, u*.6, -W/2-.05), PIRINC, k)
    kutu((1.9, 1.4, .05), (0, .05, -.05), ACIK, .01, k)
    for i, (m, z) in enumerate(((MAVI, -.86), (BEYAZ, -.7), (ACIK, -.54), (BEYAZ, -.38))): kutu((1.2, .9, .13), (-.1+.05*(i % 2), 0, z), m, .03, k, (0, 0, (-1)**i*4))
    for i in range(3): sikke(k, (-.4, -.1, .05+.1*i), (0, 0, 30*i), .27, False)
    sikke(k, (.35, -.2, .3), (80, 0, 8), .3)
    # kapı açık, sola menteşeli
    d = bos((-W/2, -.88, 0), (0, 0, -72), k); x = W/2
    kutu((W, .2, W), (x, 0, 0), MAVI, .07, d); kutu((W*.8, .06, W*.8), (x, .12, 0), LACI, .03, d)
    kutu((W*.82, .05, W*.82), (x, -.11, 0), LACI, .03, d)
    KAM['loc'] = (.6, -9.4, 2.6)
    # kapının dış yüzü görünür: kadran
    for yy in (-1,):
        silindir(.42, .1, (x, yy*.18, .1), PIRINC, d, (90,0,0)); silindir(.3, .14, (x, yy*.22, .1), LACI, d, (90,0,0))
        for a in range(0, 180, 60): cizgi([(x-.55*math.cos(math.radians(a)), yy*.33, .1-.55*math.sin(math.radians(a))), (x+.55*math.cos(math.radians(a)), yy*.33, .1+.55*math.sin(math.radians(a)))], .035, PIRINC, d)
elif ad == 'radar':
    KAM['mm'] = 82; KAM['hedef'] = (0, 0, -.1)
    p = bos((0, 0, -.55), (22, 0, 0), kok)
    silindir(1.55, .22, (0,0,0), LACI, p, bev=.07); halka(1.5, .05, (0,0,.12), PIRINC, p)
    for r in (.5, .95, 1.33): halka(r, .013, (0,0,.125), ISIK, p)
    for a in (0, 90): cizgi([(-1.35*math.cos(math.radians(a)), -1.35*math.sin(math.radians(a)), .125), (1.35*math.cos(math.radians(a)), 1.35*math.sin(math.radians(a)), .125)], .008, ISIK, p)
    # tarama dilimi
    n = 24; vs = [(0,0,0)] + [(1.33*math.cos(math.radians(20+55*i/n)), 1.33*math.sin(math.radians(20+55*i/n)), 0) for i in range(n+1)]
    me = bpy.data.meshes.new('d'); me.from_pydata(vs, [], [(0, i+1, i+2) for i in range(n)]); o = bpy.data.objects.new('d', me); S.collection.objects.link(o)
    o.location = (0, 0, .13); ekle(o, AMBER, p); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .02
    yazi('§', (0, -.05, .72), 1.75, BEYAZ, bos((0, -.1, .05), (68, 0, 0), kok), hiza='CENTER', der=.13)
    for x, y in ((-.8, -.55), (.95, -.35), (-.55, .85)): kure(.075, (x, y, .17), AMBER, p)
    for x, y, z, r in ((-1.25, .35, .55, -12), (1.3, .3, .6, 12)):
        q = bos((x, y, z), (74, r*.4, r), kok, .5); zf = sayfa(q, 1.5, 1.9, .1)
        kutu((1.2, .22, .02), (0, .68, zf(0, .68)), MAVI, .02, q)
        for i in range(5): kutu((1.2-.25*(i % 2), .07, .02), (-.125*(i % 2), .33-.24*i, zf(0, .33-.24*i)), GRI, .005, q)
elif ad == 'fh':
    p = bos((-.2, .1, 0), (64, -8, -16), kok, 1.05)
    kutu((1.9, 2.7, .3), (0,0,0), LACI, .16, p, seg=8); kutu((1.56, .62, .06), (0, .88, .14), ACIK, .06, p)
    yazi('23.900,00', (.7, .87, .175), .3, MUREK, p, hiza='RIGHT')
    for r in range(4):
        for c in range(4):
            m = MAVI if c == 3 else BEYAZ
            if r == 3 and c == 3: m = AMBER
            kutu((.33, .33, .16), (-.6+.4*c, .3-.42*r, .18), m, .07, p, seg=6)
            t = ('789÷', '456×', '123-', '0,%=')[r][c]
            yazi(t, (-.6+.4*c, .3-.42*r, .263), .2, BEYAZ if c == 3 and r < 3 else MUREK, p, hiza='CENTER')
    sikke(kok, (1.15, -.75, -.72), (72, -14, 0), .48); 
    for i in range(4): sikke(kok, (-1.25, -.75, -1.28+.1*i), (0, 0, 25*i), .34, i == 3)
elif ad == 'paket':
    # tek anahtar, altı uygulama
    a = bos((0, -.55, .12), (76, 0, 0), kok, 1.12)
    halka(.52, .13, (0, .95, 0), PIRINC, a); halka(.3, .03, (0, .95, 0), PIRINC, a)
    silindir(.1, 1.75, (0, -.45, 0), PIRINC, a, (90,0,0), .03)
    for y in (.42, .3): silindir(.17, .07, (0, y, 0), PIRINC, a, (90,0,0), .02)
    for y, l in ((-1.2, .42), (-.95, .3), (-.72, .36)): kutu((l, .15, .12), (l/2, y, 0), PIRINC, .03, a)
    renk = [MAVI, ACIK, YESIL, LACI, AMBER, BEYAZ]
    for i in range(6):
        t = math.radians(90+60*i); sx = -1 if i < 3 else 1; q = bos((sx*(1.2+.18*(i % 3 == 1)), .1, .98-.98*(i % 3)), (80, sx*6, sx*-14), kok, .74)
        kutu((1, 1, .24), (0,0,0), renk[i], .2, q, seg=8)
        w = MUREK if i in (4, 5) else BEYAZ
        if i == 0: 
            for k in range(3): kutu((.5-.12*(k == 2), .07, .04), (-.06*(k == 2), .18-.17*k, .13), BEYAZ, .01, q)
        elif i == 1: cizgi([(-.28, .12, .13), (.28, .12, .13)], .035, w, q); cizgi([(0, .26, .13), (0, -.26, .13)], .035, w, q); [halka(.1, .03, (s*.26, -.04, .13), w, q) for s in (-1, 1)]
        elif i == 2: tik((0, 0, .14), .5, w, q, .05)
        elif i == 3: halka(.13, .04, (0, .1, .13), PIRINC, q); cizgi([(0, -.02, .13), (0, -.26, .13)], .045, PIRINC, q)
        elif i == 4: yazi('§', (0, -.01, .13), .62, w, q, hiza='CENTER', der=.02)
        else: lira((0, 0, .13), .55, MAVI, q, .04)
    KAM['loc'] = (0, -10, 1.2); KAM['hedef'] = (0, 0, -.02); KAM['mm'] = 82

# ışık + kamera
def isik(loc, g, b, col, hedef=(0,0,0)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = g; l.size = b; l.color = srgb(col)[:3]
    o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(hedef)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
isik((-3.5, -5, 6), 420, 3.5, '#ffffff'); isik((5, -3, 2), 160, 3, '#bcd2ff'); isik((3, 5, 4), 700, 2.5, '#5d8dff'); isik((-5, 3, 0), 260, 2, '#3b74ff')
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
nt = w.node_tree; bg = nt.nodes['Background']; bg.inputs[1].default_value = .55
gr = nt.nodes.new('ShaderNodeTexGradient'); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); cr = nt.nodes.new('ShaderNodeValToRGB')
mp.inputs['Rotation'].default_value = (0, math.radians(90), 0); mp.inputs['Location'].default_value = (.5, 0, 0)
nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], gr.inputs[0]); nt.links.new(gr.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], bg.inputs[0])
cr.color_ramp.elements[0].color = srgb('#eef4ff'); cr.color_ramp.elements[1].color = srgb('#2a3f7a')
c = bpy.data.cameras.new('k'); c.lens = KAM['mm']; co = bpy.data.objects.new('k', c); S.collection.objects.link(co); co.location = KAM['loc']
co.rotation_euler = (Vector(KAM['hedef'])-Vector(KAM['loc'])).to_track_quat('-Z', 'Y').to_euler(); S.camera = co
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SM; S.cycles.use_denoising = True; S.cycles.use_adaptive_sampling = True
S.cycles.max_bounces = 8; S.cycles.film_transparent_glass = True
S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = PX; S.render.resolution_percentage = 100
S.view_settings.view_transform = 'Khronos PBR Neutral'
S.view_settings.exposure = .1
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = out
bpy.ops.render.render(write_still=True)
