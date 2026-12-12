# Spike for docs/spikes/pocket-tts.md: runs Pocket TTS (English, int8 ONNX) on one CPU thread and
# writes /tmp/pk/out.wav. Needs onnxruntime, sentencepiece, numpy and the files under
# .models/pocket-tts/ (see the spike doc). emb_mean/emb_std come from
# kyutai/pocket-tts languages/english_2026-04/model.safetensors (two 32-value tensors).
import json, time, struct, numpy as np, onnxruntime as ort, sentencepiece as spm, wave, sys
D=".models/pocket-tts/en/"
so=ort.SessionOptions(); so.intra_op_num_threads=1; so.inter_op_num_threads=1  # single thread, like the browser
mk=lambda f: ort.InferenceSession(D+f, so, providers=["CPUExecutionProvider"])
tc,lm,fl,dec=mk("text_conditioner.onnx"),mk("flow_lm_main_int8.onnx"),mk("flow_lm_flow_int8.onnx"),mk("mimi_decoder_int8.onnx")
b=json.load(open(D+"bundle.json")); sp=spm.SentencePieceProcessor(model_file=D+"tokenizer.model")
def st(manifest):
    out={}
    for m in manifest:
        dt={"float32":np.float32,"int64":np.int64,"bool":np.bool_}[m["dtype"]]; sh=m["shape"]
        out[m["input_name"]]={"nan":np.full(sh,np.nan,dt),"empty":np.zeros(sh,dt),"zeros":np.zeros(sh,dt),"ones":np.ones(sh,dt)}[m["fill"]]
    return out
def load_voice(path):
    f=open(path,"rb"); n=struct.unpack("<Q",f.read(8))[0]; h=json.loads(f.read(n)); raw=f.read()
    r={}
    for k,v in h.items():
        if k=="__metadata__": continue
        a,e=v["data_offsets"]; dt={"F32":np.float32,"I64":np.int64}[v["dtype"]]
        r[k]=np.frombuffer(raw[a:e],dt).reshape(v["shape"])
    return r
fs=st(b["flow_lm_state_manifest"])
f=open(D+"../alba_embeddings.safetensors","rb"); n=struct.unpack("<Q",f.read(8))[0]; h=json.loads(f.read(n)); raw=f.read()
k=[x for x in h if x!="__metadata__"][0]; print(k,h[k]["shape"],h[k]["dtype"]); a_,e_=h[k]["data_offsets"]
vemb=np.frombuffer(raw[a_:e_],np.float32).reshape(1,-1,1024)
bos=np.load(D+"bos_before_voice.npy").reshape(1,1,1024).astype(np.float32)
text=sys.argv[1] if len(sys.argv)>1 else "Hello, this is a short test of the browser speech model."
text=text.strip(); text=text[0].upper()+text[1:]
if text[-1] not in ".!?": text+="."
ids=np.array([sp.encode(text)],dtype=np.int64); print(ids.shape)
te=tc.run(None,{"token_ids":ids})[0]
def run_lm(seq,txt,fs):
    feed={"sequence":seq,"text_embeddings":txt}; feed.update(fs)
    o=lm.run(None,feed); names=[x.name for x in lm.get_outputs()]
    cond,eos=o[0],o[1]
    new={m["input_name"]:o[2+i] for i,m in enumerate(b["flow_lm_state_manifest"])}
    return cond,eos,new
empty_seq=np.zeros((1,0,32),np.float32)
_,_,fs=run_lm(empty_seq,np.concatenate([bos,vemb],1),fs)
_,_,fs=run_lm(empty_seq,te,fs)
mean=np.load("/tmp/pk/flow_lm_emb_mean.npy"); std=np.load("/tmp/pk/flow_lm_emb_std.npy")
import os
if os.path.exists(D+"stats.npy"): pass
temp=0.7; rng=np.random.default_rng(0)
seq=np.full((1,1,32),np.nan,np.float32); lat=[]; eos_at=None; t0=time.time()
for i in range(300):
    cond,eos,fs=run_lm(seq,np.zeros((1,0,1024),np.float32),fs)
    if i<6 or i%20==0: print(i,float(eos[0,0]))
    if eos[0,0]>-4 and eos_at is None and i>=3: eos_at=i
    if eos_at is not None and i>=eos_at+3: break
    x=np.clip(rng.normal(0,temp**0.5,(1,32)),-3,3).astype(np.float32)
    fd=fl.run(None,{"c":cond,"s":np.zeros((1,1),np.float32),"t":np.ones((1,1),np.float32),"x":x})[0]
    nxt=x+fd; lat.append(nxt); seq=nxt[:,None,:].astype(np.float32)
gen=time.time()-t0; print("frames",len(lat),"gen s",round(gen,2))
np.save("/tmp/pk/lat.npy",np.concatenate(lat,0))
ds=st(b["mimi_state_manifest"]); aud=[]; t1=time.time()
for l in lat:
    feed={"latent":l[None]*std+mean}; feed.update(ds)
    o=dec.run(None,feed); aud.append(o[0].reshape(-1))
    ds={m["input_name"]:o[1+i] for i,m in enumerate(b["mimi_state_manifest"])}
audio=np.concatenate(aud); print("decode s",round(time.time()-t1,2),"audio s",len(audio)/24000,"peak",np.abs(audio).max())
pcm=(np.clip(audio,-1,1)*32767).astype(np.int16)
w=wave.open("/tmp/pk/out.wav","wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm.tobytes()); w.close()
