"""Phối thoại Eleven v4 và các bản thu nền từ Sound. Đường dẫn tính từ ep9."""
import json,hashlib,subprocess,os,sys,argparse,wave,io
from pathlib import Path
from dotenv import dotenv_values
import numpy as np
import requests
from scipy.ndimage import maximum_filter1d,uniform_filter1d

D=Path(__file__).resolve().parent
os.chdir(D)
os.environ['TEMP']=os.environ['TMP']=str(D/'work')
cache=D/'work/tts_cache'
cache.mkdir(exist_ok=True,parents=True)
R=48000
script=json.loads(Path('script.json').read_text('utf-8-sig'))
library=json.loads(Path('../../shared/vietnamese_voices.json').read_text('utf-8-sig'))['voices']
cast={s:next(v for v in library if v['name'].split(' - ')[0]==n and v['accent']=='southern') for s,n in script['cast'].items()}
def dump(path,obj):
    Path(path).write_text(json.dumps(obj,ensure_ascii=False,indent=2),'utf-8')
def decode(path,tempo=1,mono=False):
    args=['ffmpeg','-v','error','-i',str(path)]
    if tempo!=1: args+=['-af',f'atempo={tempo:.6f}']
    raw=subprocess.check_output(args+['-ar',str(R),'-ac','1' if mono else '2','-f','f32le','pipe:1'])
    a=np.frombuffer(raw,'<f4').copy()
    return a if mono else a.reshape(-1,2)
def tts(line,offline):
    voice=cast[line['speaker']]
    body=dict(text=line.get('spoken',line['text']),model_id='eleven_v4',language_code='vi',
              voice_settings=dict(stability=0.5,similarity_boost=0.79,use_speaker_boost=True))
    data=dict(voice_id=voice['voice_id'],format='mp3_44100_128',**body)
    h=hashlib.sha256(json.dumps(data,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
    path=cache/(h+'.mp3')
    if not path.exists():
        if offline: raise FileNotFoundError(path)
        key=dotenv_values(D.parent.parent/'.env')['ELEVENLABS_API_KEY']
        response=requests.post('https://api.elevenlabs.io/v1/text-to-speech/'+voice['voice_id'],
            headers={'xi-api-key':key,'Accept':'audio/mpeg'},params={'output_format':data['format']},json=body,timeout=90)
        if not response.ok:
            raise RuntimeError((response.status_code,response.json().get('detail',{}).get('status','API error')))
        tmp=path.with_suffix('.part.mp3')
        tmp.write_bytes(response.content)
        assert len(decode(tmp))>0
        tmp.replace(path)
    return path,data
def trim(a):
    env=np.max(np.abs(a[:len(a)//480*480].reshape(-1,480)),1)
    ids=np.where(env>max(.001,env.max()*.008))[0]
    return a[max(0,ids[0]-3)*480:(ids[-1]+7)*480]
def rms(a):return float(np.sqrt(np.mean(a*a)+1e-12))
def db(x):return 10**(x/20)
def stamp(t):
    m,ms=divmod(round(t*1000),1000); m,s=divmod(m,60); return f'00:{m:02}:{s:02},{ms:03}'
def fade(a,l,r):
    n=min(len(a),int(l*R));m=min(len(a),int(r*R))
    if n:a[:n]*=np.linspace(0,1,n).reshape((-1,)+(1,)*(a.ndim-1))
    if m:a[-m:]*=np.linspace(1,0,m).reshape((-1,)+(1,)*(a.ndim-1))
def main():
    global cast
    cli=argparse.ArgumentParser()
    cli.add_argument('--preview-voices',action='store_true',help='Use stock Eleven v4 voices for accounts without library access')
    cli.add_argument('--offline',action='store_true')
    cli.add_argument('--voices-only',action='store_true')
    args=cli.parse_args()
    if args.preview_voices:
        cast=json.loads(Path('preview_cast.json').read_text('utf-8-sig'))
    mix=np.zeros((script['duration']*R,2),np.float32)
    vox=np.zeros(len(mix),np.float32)
    cues=[];meta=[]
    for s in script['shots']:
        for l in s['dialogue']:
            p,data=tts(l,args.offline)
            a=trim(decode(p,mono=True))
            room=l['until']-l['at']
            tempo=max(1,len(a)/R/(room-.05))
            if s['id']==13 and tempo==1:tempo=max(.83,len(a)/R/(room-.04))
            if tempo!=1:a=trim(decode(p,tempo,True))
            a=a[:round(room*R)]
            a*=min(db(-18.3)/rms(a),.91/max(abs(a)))
            fade(a,.008,.035)
            start=s['start']+l['at']
            if s['id']==13:start=s['start']+l['until']-len(a)/R
            pos=round(start*R)
            vox[pos:pos+len(a)]+=a
            end=start+len(a)/R
            print(s['id'],l['speaker'],round(start,2),round(end,2),'x',round(tempo,2),l['text'],flush=True)
            meta.append(dict(shot=s['id'],start=start,end=end,voice=cast[l['speaker']]['name'],cache=p.name,tempo=tempo,**data))
            parts=[l['text']]
            if s['id']==3:parts=['Alô, mẹ ơi... mẹ có ở nhà không?','Con chạy về liền nha.']
            if s['id']==12 and l['speaker']=='Con':parts=['Dạ không mẹ.','Hôm nay con xin nghỉ rồi.']
            split=.61 if s['id']==3 else .38
            if len(parts)>1:
                mid=start+(end-start)*split
                cues.append([start,mid,parts[0]])
                start=mid
            cues.append([start,min(s['start']+l['until'],end+.14),parts[-1]])
    dump('voices_used.json',meta)
    Path('subtitles_synced.srt').write_text('\n\n'.join(f'{i+1}\n{stamp(b)} --> {stamp(e)}\n{txt}' for i,(b,e,txt) in enumerate(cues))+'\n','utf-8')
    if args.voices_only:return
    def layer(name,start,length,level,fi=.18,fo=.4,offset=0,curve=None):
        a=decode('sound/'+name+'.wav')[int(offset*R):int((offset+length)*R)]
        ix=round(R*start); a=a[:len(mix)-ix]
        a*=db(level)/rms(a)
        fade(a,fi,fo)
        if curve:
            a*=np.interp(np.arange(len(a))/R+start,*zip(*curve))[:,None]
        mix[ix:ix+len(a)]+=a
    layer('street',0,26,-25,.15,3,curve=[(3.6,1),(4,.24),(6,.35),(6.5,1),(11,.7),(12,.26),(17,.26),(18,1.25),(23,1),(26,.1)])
    layer('siren',7.2,7.9,-32,1.3,2)
    layer('heart',3.8,15,-24,.15,1.2,curve=[(4,.6),(10,.68),(13,1.2),(18,1.3)])
    layer('heart',18.75,9.3,-27,.3,.32,5)
    layer('fan',28,10,-40)
    layer('score',34,56,-24,2.6,1.7,curve=[(34,.3),(41,.75),(54,.77),(65,.89),(76,1.1),(80.6,1.45),(81.85,.04),(82.38,.03),(83.6,1.04),(90,.63)])
    layer('birds',42,7,-37,.7,1)
    layer('birds',50.7,3.1,-29,.23,.6,3.1)
    layer('fan',54.95,7,-39)
    layer('fair',62,6.98,-29,.25,.5,curve=[(62,1),(64,1),(65,.22),(67,.49)])
    layer('heart',63,5,-28,.45,.59,8)
    layer('fan',68.75,14.7,-33,.8,1)
    layer('birds',82.35,7.65,-23,.18,1.1)
    # Local project foley, with a left-to-right approach through the alley.
    def cue(name,at,level,pan=0,rate=1,cut=None):
        a=decode(next((D.parent.parent/'assets_library/sfx').rglob(name+'.mp3')),rate,True)
        if cut:a=a[:round(cut*R)]
        fade(a,.006,.045)
        a*=db(level)/(np.max(abs(a))+1e-6)
        i=round(R*at)
        mix[i:i+len(a)]+=a[:,None]*np.array([1-max(0,pan),1+min(0,pan)])
    cue('paper_rustle_1',4.23,-17,.22,1.14,1)
    cue('running_light_1',23.15,-22,-.48,1.09)
    cue('running_light_1',24.67,-19,.02,1.13)
    cue('running_light_1',26.15,-17,.36,1.21,.81)
    cue('door_knock_1',26.94,-18,.24,1.22)
    cue('paper_rustle_1',32.07,-30,.12,.86,1)
    cue('leaves_rustle_1',42.07,-31,-.35,.82)
    cue('wings_flutter_1',51.00,-22,.41)
    cue('wings_flutter_1',86.22,-24,-.46,.92)
    duck=uniform_filter1d((maximum_filter1d(np.abs(vox),int(.38*R))>.023).astype('f'),int(.28*R))
    mix*=1-.46*duck[:,None]
    mix+=vox[:,None]
    mix*=1.27
    peak=maximum_filter1d(abs(mix).max(axis=1),int(.11*R))
    mix*=uniform_filter1d(np.minimum(1,.88/(peak+1e-6)),int(.07*R))[:,None]
    print('peak',abs(mix).max(),'RMS',rms(mix))
    with wave.open('audio_full.wav','wb') as w:
        w.setparams((2,2,R,0,'NONE',''));w.writeframes((np.clip(mix,-1,1)*32767).astype('<i2').tobytes())
if __name__=='__main__':main()
