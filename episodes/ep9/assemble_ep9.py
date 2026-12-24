"""Bảy Ngày Của Mẹ • dựng hình 30/60 fps, đường dẫn tương đối với tập."""
import argparse, json, subprocess as sp, os, math, re, functools, shutil
from pathlib import Path
import cv2 as cv
import numpy as np
from PIL import Image,ImageDraw,ImageFont

D=Path(__file__).resolve().parent
os.chdir(D)
os.environ['TEMP']=os.environ['TMP']=str(D/'work')
cv.setNumThreads(4)
def read(p):return json.loads(Path(p).read_text('utf-8-sig'))
S=read('script.json')
T=read('clock_tracks.json')
C=read('camera_depth.json')
W,H=1920,1080
def smooth(x):
    x=max(0,min(1,x))
    return x*x*(3-2*x)
def sec(code):
    y,d,h,m,s=map(int,code.split(':'))
    return (((y*365+d)*24+h)*60+m)*60+s
def fmt(value):
    m,s=divmod(max(0,int(value)),60);h,m=divmod(m,60);d,h=divmod(h,24);y,d=divmod(d,365)
    return f'{y:02}:{d:03}:{h:02}:{m:02}:{s:02}'
def xy(track,t,clips):
    knots=track.get('clip_xy') if clips else None
    if not knots:knots=track.get('xy')
    if knots:
        time,x,y=zip(*knots)
        return np.interp(t,time,x),np.interp(t,time,y)
    return track['x'],track['y']
def sample(track,t):
    if t<track.get('in',0) or t>=track.get('out',999):return
    dt=t-track.get('zero_at',track.get('in',0))
    v=max(0,sec(track['value'])-math.floor(dt+1e-7))
    mode='gold' if v>=7*86400 else 'orange' if v>12 else 'red'
    alpha=1.
    if mode=='red' and v:alpha=.58+.42*(.5+.5*math.cos(math.tau*dt*(2 if v<=3 else 1)))
    return fmt(v),mode,alpha

# Masks are normalized to 1000 x 1000. Inverse depth 1/z is largest near the lens.
# Projection maps each output ray to a fronto-parallel depth sample, then into the source.
class Camera:
    def __init__(self,img,config):
        self.cfg=config
        self.src=cv.resize(img,(W,H),interpolation=cv.INTER_CUBIC)
        a,b=480,270
        yy,xx=np.mgrid[0:b,0:a].astype('f')
        self.x=(xx+.5)/a-.5; self.y=((yy+.5)/b-.5)*H/W
        z=.115+.15*(yy/b)
        for inv,polys in config['layers']:
            mask=np.zeros((b,a),np.uint8)
            for points in polys:
                cv.fillPoly(mask,[np.rint(np.array(points)*[a/1000,b/1000]).astype('i')],255)
            z=z+(inv-z)*(cv.GaussianBlur(mask.astype('f')/255,(0,0),3.7))
        self.z=z.astype('f')
        blur=np.clip((np.abs(z-.53)-.07)*1.8,0,.84)
        weight=cv.resize(blur,(W,H))[:,:,None]
        self.src=np.uint8(self.src*(1-weight)+cv.GaussianBlur(self.src,(0,0),2.1)*weight)
    def frame(self,u):
        dx,dy,dz,arc,tilt=self.cfg['move']
        k=smooth(u)
        a=math.sin(k*math.pi)
        tx=dx*(k-.5)+arc*a
        ty=dy*(k-.5)
        tz=dz*(k if dz>=0 else k-1)
        # Roll, yaw and pitch in camera coordinates. Hold the plane at z=1/0.53.
        theta=math.radians(tilt)*(k-.5)
        c,s=math.cos(theta),math.sin(theta)
        x=(c*self.x-s*self.y)/1.055; y=(s*self.x+c*self.y)/1.055
        f=.89
        yaw=-math.atan(tx*.53); pitch=-math.atan(ty*.53)
        rx=x*math.cos(yaw)+f*math.sin(yaw)
        rz=f*math.cos(yaw)-x*math.sin(yaw)
        ry=y*math.cos(pitch)+rz*math.sin(pitch)
        rz=rz*math.cos(pitch)-y*math.sin(pitch)
        mx=f*(rx/rz*(1-tz*self.z)+tx*self.z)
        my=f*(ry/rz*(1-tz*self.z)+ty*self.z)
        self.mx=mx+.5; self.my=my*W/H+.5-self.cfg.get('headroom',0)
        return cv.remap(self.src,cv.resize(self.mx,(W,H))*W-.5,cv.resize(self.my,(W,H))*H-.5,
                        cv.INTER_CUBIC,borderMode=cv.BORDER_REFLECT_101)
    def anchor(self,x,y):
        # Invert the local UV displacement for an LED anchored in the painting.
        a,b=x,y
        for _ in range(4):
            i,j=np.clip(round(b*270-.5),0,269),np.clip(round(a*480-.5),0,479)
            a=x-(self.mx[i,j]-(j+.5)/480);b=y-(self.my[i,j]-(i+.5)/270)
        return a,b

@functools.lru_cache(160)
def segments(code,mode,w):
    # Seven genuine polygon segments per numeral; spacing is independent of the glyph.
    mask=np.zeros((126,710),np.uint8)
    bits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
    x=29
    for char in code:
        if char==':':
            for y in (46,80):cv.circle(mask,(x+10,y),4,255,-1,cv.LINE_AA)
            x+=21;continue
        for key,loc in zip('abcdefg',[(0,0),(34,0),(34,35),(0,70),(0,35),(0,0),(0,35)]):
            if key not in bits[int(char)]:continue
            p=np.array([[1,0],[6,-4],[28,-4],[33,0],[28,4],[6,4]],'i')
            if key in 'bcef':p=p[:,::-1]
            cv.fillConvexPoly(mask,p+np.array([x+loc[0],28+loc[1]],'i'),255,cv.LINE_AA)
        x+=51
    mask=mask[:,:x+13]
    m=mask.astype('f')/255
    core,halo={'red':((63,62,255),(5,5,255)),'gold':((128,235,255),(4,161,255)),'orange':((48,114,255),(0,42,255))}[mode]
    glow=cv.GaussianBlur(m,(0,0),5)*.82+cv.GaussianBlur(m,(0,0),14)*.86
    shadow=cv.GaussianBlur(cv.dilate(m,np.ones((13,13),'f')),(0,0),5)*.96
    rgba=np.dstack((np.minimum(255,np.array(core)*m[:,:,None]+np.array(halo)*(glow*(1-m))[:,:,None]),np.maximum(shadow,m))).astype('f')
    return cv.resize(rgba,(w,round(w*mask.shape[0]/mask.shape[1])),interpolation=cv.INTER_AREA)
def led(img,state,x,y,w):
    txt,color,intensity=state
    patch=segments(txt,color,round(w*W))
    h,b=patch.shape[:2]
    l=max(0,min(W-b,round(x*W-b/2)));top=max(0,min(H-h,round(y*H-h/2)))
    roi=img[top:top+h,l:l+b]
    roi[:]=np.clip(roi*(1-intensity*patch[:,:,3:])+patch[:,:,:3]*intensity,0,255).astype('uint8')
def burst(frame,t,x,y):
    if not .22<t<2.6:return
    light=math.exp(-((t-.54)/.21)**2)
    if light>.002:cv.addWeighted(frame,1-light*.68,np.full_like(frame,(210,247,255)),light*.82,0,frame)
    glitter=np.zeros_like(frame);r=np.random.default_rng(909)
    p=t-.22
    for j in range(168):
        a=r.uniform(0,math.tau);v=r.uniform(60,510);sx=x*W+r.uniform(-240,240)
        X=sx+math.cos(a)*v*p;Y=y*H+math.sin(a)*v*p+90*p*p
        cv.line(glitter,(int(X),int(Y)),(int(X+11*math.cos(a)),int(Y+10*math.sin(a))),(100,219,255),int(r.integers(1,5)),cv.LINE_AA)
    cv.addWeighted(frame,1,glitter,max(0,1-p/2.38),0,frame)
def timecode(stamp):
    h,m,s,ms=map(int,re.split('[:,]',stamp));return h*3600+m*60+s+ms/1000
def subs():
    for block in Path('subtitles_synced.srt').read_text('utf-8-sig').strip().split('\n\n'):
        _,span,*line=block.splitlines()
        yield (*map(timecode,span.split(' --> ')),' '.join(line))
@functools.lru_cache(64)
def subtitle(text,width,vertical):
    fontpath=next(p for p in [Path('C:/Windows/Fonts/seguisb.ttf'),Path('../../shared/fonts/Baloo2-Bold.ttf'),Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')] if p.exists())
    size=48 if vertical else 50
    font=ImageFont.truetype(str(fontpath),size)
    lines=['']
    for w in text.split():
        st=(lines[-1]+' '+w).strip()
        if font.getlength(st)>width*.84:lines.append(w)
        else:lines[-1]=st
    txt='\n'.join(lines)
    im=Image.new('RGBA',(width,74*len(lines)+16))
    d=ImageDraw.Draw(im);d.multiline_text((width//2,im.height//2),txt,font=font,fill=(255,252,242,255),stroke_width=3,stroke_fill=(14,20,28,240),anchor='mm',align='center',spacing=9)
    return cv.cvtColor(np.asarray(im),cv.COLOR_RGBA2BGRA)
def caption(frame,text,vertical=False):
    if not text:return
    p=subtitle(text,frame.shape[1],vertical)
    y=round(frame.shape[0]*(.803 if vertical else .922))-p.shape[0]//2
    a=p[:,:,3:]/255.; roi=frame[y:y+len(p)]
    roi[:]=(p[:,:,:3]*a+roi*(1-a)).astype('uint8')
def portrait(frame):
    # Keep the entire acting area in a 9:16 master. A tight center cut would lose the OTS partner.
    bg=cv.resize(frame[:,656:1264],(68,120),interpolation=cv.INTER_AREA)
    bg=cv.resize(cv.GaussianBlur(bg,(0,0),5),(1080,1920))
    bg=cv.convertScaleAbs(bg,alpha=.46)
    bg[656:1264]=cv.resize(frame,(1080,608),interpolation=cv.INTER_AREA)
    return bg

def clip_frames(path,n):
    # Normalized frame index is stable for VFR inputs after CFR conform.
    q=sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=duration:format=duration','-of','json',str(path)])
    m=json.loads(q);d=float(m['streams'][0].get('duration') or m['format']['duration'])
    if d<=0:raise ValueError(path)
    vf=f"setpts=PTS-STARTPTS,fps={n/d:.10f},scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,tpad=stop_mode=clone:stop=3"
    with sp.Popen(['ffmpeg','-v','error','-i',str(path),'-an','-vf',vf,'-frames:v',str(n),'-pix_fmt','bgr24','-f','rawvideo','-'],stdout=sp.PIPE) as dec:
        for _ in range(n):
            data=dec.stdout.read(W*H*3)
            if len(data)<W*H*3:raise ValueError(f'Clip ngắn hoặc lỗi giải mã: {path}')
            yield np.frombuffer(data,'u1').reshape(H,W,3).copy()
        if dec.wait():raise ValueError(path)
def encoder(dest,vertical,fps):
    return sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920' if vertical else '1920x1080',
        '-r',str(fps),'-i','pipe:0','-i','audio_full.wav','-map','0:v:0','-map','1:a:0','-c:v','libx264','-threads','5',
        '-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','224k','-ar','48000',
        '-metadata','title=Bảy Ngày Của Mẹ • Tập 9','-movflags','+faststart','-t',str(S['duration']),str(dest)],stdin=sp.PIPE)

# Cutaways for the animatic only. Coordinates are local to each insert, in thousandths.
CUTS={
 'crumb':(1,4.43,6,[.041,-.015,.09,.012,.2],[[152,1000],[300,548],[915,465],[1000,1000]]),
 'hug':(6,4.33,8,[-.029,.005,.062,.01,0],[[115,1000],[250,310],[446,102],[790,112],[926,1000]]),
 'lost':(11,2.23,4.58,[-.059,.005,.105,.018,-1.8],[[50,1000],[78,410],[221,114],[519,95],[771,1000]]),
 'hands':(12,0,1,[.025,-.004,.034,0,0],[[45,847],[409,176],[995,181],[1000,826]]),
 'seed':(14,4.34,8,[-.023,.008,-.042,.008,0],[[0,0],[395,0],[395,861],[1000,861],[1000,1000],[0,1000]])
}
def still_sequence(source,key,n,fps):
    insert=next((name for name,c in CUTS.items() if c[0]==int(key)),None)
    a=0;b=0
    if insert:
        _,begin,end,move,poly=CUTS[insert]
        a,b=round(begin*fps),round(end*fps)
        z=Camera(cv.imread('inserts/'+insert+'.png'),dict(move=move,layers=[[.53,[poly]]]))
    base=Camera(cv.imread(str(source)),dict(C[key],headroom={'01':.029,'12':.034,'13':.022,'11':.018,'08':.016,'06':.012}.get(key,0)))
    for i in range(n):
        if a<=i<b:
            yield z.frame((i-a)/max(1,b-a-1)),z,insert
        else:
            lo=b if b and i>=b else 0
            hi=a if a and i<a and b>=n else n
            yield base.frame((i-lo)/max(1,hi-lo-1)),base,None

@functools.lru_cache(1)
def titles():
    # The blue wall in the final insert is reserved for the title.
    img=Image.new('RGBA',(910,424))
    pen=ImageDraw.Draw(img)
    def line(y,tx,face,size,color):
        ft=ImageFont.truetype('C:/Windows/Fonts/'+face,size)
        pen.text((455,y+3),tx,anchor='mm',font=ft,fill=(14,28,39,95))
        pen.text((455,y),tx,anchor='mm',font=ft,fill=color)
    line(50,'T Ậ P     0 9','seguisb.ttf',25,'#ecd8ac')
    line(161,'Bảy Ngày','times.ttf',148,'#fff8e8')
    line(314,'Của Mẹ','timesi.ttf',154,'#f7dc9e')
    return cv.cvtColor(np.asarray(img),cv.COLOR_RGBA2BGRA)
def endcard(frame,t):
    k=smooth((t-4.54)/.84)
    title=titles()
    y,x=53+round(13*(1-k)),803
    roi=frame[y:y+title.shape[0],x:x+title.shape[1]]
    a=title[:,:,3:].astype('f')*(k/255)
    roi[:]=title[:,:,:3]*a+roi*(1-a)

def fruit(frame,t):
    # Two twisting blades on a nut, projected from a conical descent through the trees.
    for j,(start,u,v,s,omega) in enumerate([(-.68,.85,.28,37,11),(1.4,.13,.34,54,9),(2.2,.68,.23,26,13),(4.9,.94,.32,61,8),(-2.5,.65,.246,19,14)]):
        dt=t-start
        x=W*(u-.036*dt+.024*math.sin(dt*2+j))
        y=H*(-.075+v*dt+.013*math.cos(dt*2.7))
        if dt<0 or y>H+2*s or y<-s:continue
        angle=omega*dt+1.1*j
        for sign in [-1,1]:
            points=[]
            for q in np.linspace(0,math.tau,27):
                d=(1-math.cos(q))*.5
                r=sign*s*(.68*d+.14*math.sin(q))
                a=angle+.85*d
                px=r*math.cos(a);py=-s*d*.86+r*.42*math.sin(a)
                points.append((int(x+.27*py+px),int(y+py-.27*px)))
            col=(94,148,196) if math.sin(a)*sign>0 else (74,104,164)
            cv.fillPoly(frame,[np.array(points,np.int32)],col,cv.LINE_AA)
            cv.polylines(frame,[np.array(points,np.int32)],True,(67,81,110),1,cv.LINE_AA)
        cv.circle(frame,(round(x),round(y)),max(2,int(s*.085)),(46,72,104),-1,cv.LINE_AA)

def motes(frame,t):
    # Backlit dust in the window beam.
    for i in range(52):
        x=round(W*((i*.61803)%1)*.5+22*math.sin(i*3+t*.74))
        y=round((i*103+13*t+8*math.sin(t+i))%H)
        alpha=(.5+.5*math.sin(2.41*i+.96*t))*.52
        if 3<x<W-3 and 3<y<H-3:
            r=1+(i%4==0)
            color=(np.array([205,241,255])*alpha+frame[y,x]*(1-alpha)).tolist()
            cv.circle(frame,(x,y),r,color,-1,cv.LINE_AA)



def main():
    parser=argparse.ArgumentParser()
    g=parser.add_mutually_exclusive_group(required=True)
    g.add_argument('--preview-animatic',action='store_true')
    g.add_argument('--from-clips',action='store_true')
    parser.add_argument('--fps',type=int,choices=[30,60],default=30)
    args=parser.parse_args()
    clips=args.from_clips
    fps=args.fps
    assert len(S['shots'])==14 and sum(s['duration'] for s in S['shots'])==S['duration']
    sources=[Path('clips' if clips else 'keyframes')/('shot_%02d.'%i+('mp4' if clips else 'png')) for i in range(1,15)]
    missing=[str(p) for p in [*sources,Path('audio_full.wav'),Path('subtitles_synced.srt')] if not p.is_file()]
    if missing:parser.error('Thiếu '+', '.join(missing))
    captions=list(subs())
    files=[S['slug']+suffix+'.mp4' for suffix in (['_16x9','_9x16'] if clips else ['_preview_animatic'])]
    Path('output').mkdir(exist_ok=True)
    procs=[encoder(Path('work')/name,i==1,fps) for i,name in enumerate(files)]
    try:
        for s,source in zip(S['shots'],sources):
            shot=s['id'];key=f'{shot:02}';n=round(s['duration']*fps)
            print(key,source,flush=True)
            if clips:frames=clip_frames(source,n)
            else:frames=still_sequence(source,key,n,fps)
            for f in range(n):
                t=f/fps;now=s['start']+t
                part=None
                if clips:img=next(frames)
                else:
                    img,cam,part=next(frames)
                    if shot==8:fruit(img,t)
                    if shot==14:
                        if t<.6:
                            shadow=np.array([.68,.47,.35],'f')
                            img=cv.LUT(img,(np.arange(256)[:,None]*(shadow+(1-shadow)*smooth((t-.2)/.4))).astype('uint8').reshape(256,1,3))
                        motes(img,t)
                    if part=='seed':endcard(img,t)
                for track in T[key]:
                    state=sample(track,t)
                    if state and part not in ('crumb','lost','seed','hands'):
                        x,y=xy(track,t,clips)
                        if part=='hug':x,y=.777,.068
                        if not clips:
                            x,y=cam.anchor(x,y)
                            if shot in (1,12):y=.04
                            if part=='hug':y=.062
                        if shot==2:x=min(x,.899)
                        led(img,state,x,y,track['width'])
                if shot==14:burst(img,t,*xy(T[key][0],t,clips))
                if not clips:
                    blink=max([0]+[max(0,1-abs(now-mark)/.12) for mark in (4.44,11.94,17.95,27.93,65.1)])
                    if blink:img=cv.convertScaleAbs(img,alpha=1-.84*blink)
                if not clips:
                    opacity=min(smooth(now/.24),smooth((S['duration']-now)/.46))
                    if opacity<1:img=cv.convertScaleAbs(img,alpha=opacity)
                words=next((tx for start,end,tx in captions if start<=now<end),'')
                if clips:
                    v=portrait(img);caption(v,words,True)
                    procs[1].stdin.write(v.tobytes())
                caption(img,words)
                procs[0].stdin.write(img.tobytes())
            frames.close()
    finally:
        for p in procs:
            try:p.stdin.close()
            except BrokenPipeError:pass
        statuses=[p.wait() for p in procs]
    if any(statuses):raise RuntimeError(statuses)
    for name in files:
        dst=Path('output')/name
        (Path('work')/name).replace(dst)
        print(dst.resolve())
if __name__=='__main__':main()

