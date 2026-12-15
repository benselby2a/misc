"""Slot-car track artwork from a centre-line path: plain borders on the straights, red/white kerbs only on the
outside of bends, and a square crossover tile wherever two strips of track cross."""
import math,re
def _pts(d):return [(float(a),float(b)) for a,b in re.findall(r'(-?[\d.]+),(-?[\d.]+)',d)]
def _hd(a,b):return math.atan2(b[1]-a[1],b[0]-a[0])
def _wrap(x):return (x+math.pi)%(2*math.pi)-math.pi
def _seg_int(p,q,r,s):
    d1=(q[0]-p[0],q[1]-p[1]);d2=(s[0]-r[0],s[1]-r[1]);den=d1[0]*d2[1]-d1[1]*d2[0]
    if abs(den)<1e-9:return None
    t=((r[0]-p[0])*d2[1]-(r[1]-p[1])*d2[0])/den;u=((r[0]-p[0])*d1[1]-(r[1]-p[1])*d1[0])/den
    if 0<=t<=1 and 0<=u<=1:return (p[0]+t*d1[0],p[1]+t*d1[1],t)
def track_svg(track,k=1.0,turn_deg=28):
    P=_pts(track);n=len(P)
    half=14.5*k
    # --- bends: turning angle across a +-3 sample window
    turn=[0]*n
    for i in range(3,n-3):turn[i]=math.degrees(_wrap(_hd(P[i],P[i+3])-_hd(P[i-3],P[i])))
    runs=[];cur=None
    for i in range(n):
        if abs(turn[i])>turn_deg:
            if cur and cur[1]>=i-2:cur[1]=i
            else:
                cur=[i,i];runs.append(cur)
    kerbs=[]
    for a,b in runs:
        a=max(1,a-3);b=min(n-2,b+3)
        if b-a<3:continue
        sgn=1 if sum(turn[a:b+1])>0 else -1   # +: turning clockwise on screen (y down) -> outside is the left
        pts=[]
        for i in range(a,b+1):
            h=_hd(P[i-1],P[i+1]);nx,ny=math.sin(h)*sgn,-math.cos(h)*sgn   # outward normal
            r=half+3.2*k
            pts.append((P[i][0]+nx*r,P[i][1]+ny*r))
        kerbs.append(pts)
    # --- crossings
    X=[]
    for i in range(n-1):
        for j in range(i+12,n-1):
            hit=_seg_int(P[i],P[i+1],P[j],P[j+1])
            if hit and not (i<16 and j>n-18):   # the start/finish point is where the loop closes, not a crossing
                ang=abs(math.degrees(_wrap(_hd(P[i],P[i+1])-_hd(P[j],P[j+1]))))
                ang=min(ang,180-ang)
                if ang>45 and not any(math.hypot(hit[0]-x[0],hit[1]-x[1])<60*k for x in X):
                    X.append((hit[0],hit[1],_hd(P[i],P[i+1])))
    f=lambda pts:"M"+" L".join(f"{x:.1f},{y:.1f}" for x,y in pts)
    o=['<g fill="none" stroke-linecap="round" stroke-linejoin="round">']
    o.append(f'<path d="{track}" stroke="#000" stroke-width="{54*k:.1f}" opacity=".3" transform="translate({4*k:.1f},{6*k:.1f})"/>')
    o.append(f'<path d="{track}" stroke="#aab2ba" stroke-width="{50*k:.1f}"/><path d="{track}" stroke="#5d656d" stroke-width="{50*k:.1f}" stroke-dasharray="2 16" stroke-linecap="butt"/>')
    o.append(f'<path d="{track}" stroke="#f2f2f2" stroke-width="{37*k:.1f}"/>')      # plain white border on straights
    o.append(f'<path d="{track}" stroke="#26262b" stroke-width="{29*k:.1f}"/>')
    for kp in kerbs:
        o.append(f'<path d="{f(kp)}" stroke="#fff" stroke-width="{6.5*k:.1f}" stroke-linecap="butt"/><path d="{f(kp)}" stroke="#d3171b" stroke-width="{6.5*k:.1f}" stroke-dasharray="{9*k:.1f} {9*k:.1f}" stroke-linecap="butt"/>')
    o.append(f'<path d="{track}" stroke="#e9e9e9" stroke-width="{1.8*k:.1f}" stroke-dasharray="9 8" stroke-linecap="butt" opacity=".85"/>')
    o.append('</g>')
    # direction arrows: white chevrons on the tarmac every ~170 px (scaled), each lane pointing its own way
    gap=170*k;acc=0;nxt=gap*0.6
    for i in range(1,n-1):
        acc+=math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])
        if acc>=nxt and min(i,n-1-i)>8:
            nxt+=gap
            h=math.degrees(_hd(P[i-1],P[i+1]));c=11*k
            o.append(f'<g transform="translate({P[i][0]:.1f},{P[i][1]:.1f}) rotate({h:.1f})"><path d="M{-c*.7:.1f},{-c*.85:.1f} L{c*.7:.1f},0 L{-c*.7:.1f},{c*.85:.1f} L{-c*.25:.1f},0Z" fill="#fff" stroke="#111" stroke-width="{1.2*k:.1f}" stroke-linejoin="round" opacity=".95"/></g>')
    # crossover tiles: square of tarmac over both strips, slot lines both ways, corner kerbs
    s=(half+4*k)
    for x,y,h in X:
        deg=math.degrees(h)
        o.append(f'<g transform="translate({x:.1f},{y:.1f}) rotate({deg:.1f})">'
                 f'<rect x="{-s*1.55:.1f}" y="{-s*1.55:.1f}" width="{s*3.1:.1f}" height="{s*3.1:.1f}" fill="#26262b" stroke="#aab2ba" stroke-width="{2*k:.1f}"/>'
                 f'<rect x="{-s*1.55:.1f}" y="{-s*1.55:.1f}" width="{s*3.1:.1f}" height="{s*3.1:.1f}" fill="none" stroke="#f2f2f2" stroke-width="{1.4*k:.1f}" transform="scale(.9)"/>'
                 f'<line x1="{-s*1.5:.1f}" y1="0" x2="{s*1.5:.1f}" y2="0" stroke="#e9e9e9" stroke-width="{1.8*k:.1f}" stroke-dasharray="9 8"/>'
                 f'<line x1="0" y1="{-s*1.5:.1f}" x2="0" y2="{s*1.5:.1f}" stroke="#e9e9e9" stroke-width="{1.8*k:.1f}" stroke-dasharray="9 8"/>'
                 +"".join(f'<rect x="{cx*s*1.55-4*k:.1f}" y="{cy*s*1.55-4*k:.1f}" width="{8*k:.1f}" height="{8*k:.1f}" fill="#d3171b" stroke="#fff" stroke-width="{1.4*k:.1f}"/>' for cx in(-1,1) for cy in(-1,1))
                 +'</g>')
    return "".join(o),len(kerbs),len(X)
