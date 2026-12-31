"""Offline build of a single Android WebView Activity, using DEX 035, Android resources and APK Signature Scheme v2.
Run with Python 3 and cryptography. Keep the signing key directory outside the repository."""
import sys,io,datetime,hashlib,zlib,zipfile,os
from struct import pack,unpack_from
from pathlib import Path
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization as serial
from cryptography.hazmat.primitives.asymmetric import rsa,padding
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'build'
PKG='io.github.gunmunailong.mistwolf'
NAME='雾夜狼踪'
URL='file:///android_asset/index.html'
N=0xffffffff
def u(*x):return pack('<'+'I'*len(x),*x)
def h(*x):return pack('<'+'H'*len(x),*x)
def q(i):return pack('<Q',i)
def pad(b):return b+bytes(-len(b)%4)
def leb(x):return bytes([x]) if x<128 else bytes([128|(x&127)])+leb(x>>7)
def dex():
 A='Landroid/app/Activity;';C='L'+PKG.replace('.','/')+'/MainActivity;'
 W='Landroid/webkit/WebView;';S='Landroid/webkit/WebSettings;';B='Landroid/os/Bundle;'
 methods=[(A,'<init>','V'),(A,'onCreate','V',B),(C,'<init>','V'),(C,'onCreate','V',B),
  (W,'<init>','V','Landroid/content/Context;'),(W,'getSettings',S),(S,'setJavaScriptEnabled','V','Z'),
  (S,'setDomStorageEnabled','V','Z'),(S,'setAllowFileAccess','V','Z'),(S,'setAllowContentAccess','V','Z'),
  (A,'setContentView','V','Landroid/view/View;'),(W,'loadUrl','V','Ljava/lang/String;')]
 types=sorted(set(t for m in methods for t in (m[0],*m[2:])))
 ti=types.index
 protos=sorted({m[2:] for m in methods},key=lambda p:tuple(map(ti,p)))
 pi=protos.index
 short=lambda p:''.join(t[0] for t in p)
 strings=sorted(set(types+[URL]+[short(p) for p in protos]+[m[1] for m in methods]))
 si=strings.index
 table=sorted(methods,key=lambda m:(ti(m[0]),si(m[1]),pi(m[2:])))
 mi=lambda i:table.index(methods[i])
 # Header, identifiers and one class definition.
 fs=112;ft=fs+4*len(strings);fp=ft+4*len(types);fm=fp+12*len(protos);fc=fm+8*len(methods);fd=fc+32
 data=bytearray()
 def pos():return fd+len(data)
 def emit(b,align=False):
  if align:data.extend(bytes(-len(data)%4))
  off=pos();data.extend(b);return off
 sid=b''.join(u(emit(leb(len(t))+t.encode('ascii')+b'\0')) for t in strings)
 tid=b''.join(u(si(t)) for t in types)
 params={}
 for p in protos:
  if p[1:] and p[1:] not in params:params[p[1:]]=emit(u(len(p)-1)+h(*map(ti,p[1:])),True)
 pid=b''.join(u(si(short(p)),ti(p[0]),params.get(p[1:],0)) for p in protos)
 mid=b''.join(h(ti(m[0]),pi(m[2:]))+u(si(m[1])) for m in table)
 def call(op,i,*regs):
  return [op+(len(regs)<<12),mi(i),sum(r<<(j*4) for j,r in enumerate(regs))]
 def code(regs,args,outs,words):return emit(h(regs,args,outs,0)+u(0,len(words))+h(*words),True)
 init=code(1,1,1,call(0x70,0,0)+[0x0e])
 # v0 WebView, v1 settings, v2 temp, v3 this, v4 savedInstanceState.
 body=call(0x6f,1,3,4)+[0x22,ti(W)]+call(0x70,4,0,3)
 body+=call(0x6e,5,0)+[0x010c,0x1212]
 body+=call(0x6e,6,1,2)+call(0x6e,7,1,2)+[0x0212]
 body+=call(0x6e,8,1,2)+call(0x6e,9,1,2)
 body+=call(0x6e,10,3,0)+[0x021a,si(URL)]+call(0x6e,11,0,2)+[0xe]
 create=code(5,2,2,body)
 cf=emit(b'\0\0\1\1'+leb(mi(2))+leb(0x10001)+leb(init)+leb(mi(3))+leb(4)+leb(create))
 cls=u(ti(C),1,ti(A),0,N,0,cf,0)
 mp=emit(b'',True)
 sections=[(0,1,0),(1,len(strings),fs),(2,len(types),ft),(3,len(protos),fp),(5,len(table),fm),(6,1,fc),
 (0x2002,len(strings),fd),(0x1001,len(params),min(params.values())),(0x2001,2,init),(0x2000,1,cf),(0x1000,1,mp)]
 emit(u(len(sections))+b''.join(h(t,0)+u(c,o) for t,c,o in sections))
 rest=u(pos(),112,0x12345678,0,0,mp,len(strings),fs,len(types),ft,len(protos),fp,0,0,len(table),fm,1,fc,len(data),fd)+sid+tid+pid+mid+cls+data
 assert len(rest)+32==pos()
 rest=hashlib.sha1(rest).digest()+rest
 return b'dex\n035\0'+u(zlib.adler32(rest))+rest
def chunk(kind,header,payload=b''):
 return h(kind,8+len(header))+u(8+len(header)+len(payload))+header+payload
def pool(names):
 offsets=[];data=b''
 for t in names:
  offsets.append(len(data));data+=h(len(t))+t.encode('utf-16le')+h(0)
 return chunk(1,u(len(names),0,0,28+4*len(names),0),u(*offsets)+pad(data))
def manifest():
 attrs={'theme':0x01010000,'label':0x01010001,'icon':0x01010002,'name':0x01010003,'exported':0x01010010,
 'minSdkVersion':0x0101020c,'versionCode':0x0101021b,'versionName':0x0101021c,'targetSdkVersion':0x01010270,'allowBackup':0x01010280}
 names=list(attrs)
 def ix(t):
  if t not in names:names.append(t)
  return names.index(t)
 ns=ix('http://schemas.android.com/apk/res/android');pre=ix('android')
 def node(t,b):return chunk(t,u(1,N),b)
 def elem(tag,kw,children=b''):
  name=ix(tag);a=b''
  for key,val in sorted(kw.items(),key=lambda i:attrs.get(i[0],0)):
   if type(val)==str:raw=ix(val);typ=3;value=raw
   else:raw=N;typ,value=val
   a+=u(ns if key in attrs else N,ix(key),raw)+pack('<HBBI',8,0,typ,value)
  return node(0x102,u(N,name)+h(20,20,len(kw),0,0,0)+a)+children+node(0x103,u(N,name))
 filters=elem('intent-filter',{},elem('action',{'name':'android.intent.action.MAIN'})+elem('category',{'name':'android.intent.category.LAUNCHER'}))
 act=elem('activity',{'name':PKG+'.MainActivity','exported':(18,N)},filters)
 app=elem('application',{'theme':(1,0x0103022e),'icon':(1,0x7f010000),'label':NAME,'allowBackup':(18,0)},act)
 sdk=elem('uses-sdk',{'minSdkVersion':(16,26),'targetSdkVersion':(16,34)})
 tree=elem('manifest',{'package':PKG,'versionCode':(16,11),'versionName':'2.5.0'},sdk+app)
 return chunk(3,b'',pool(names)+chunk(0x180,b'',u(*attrs.values()))+node(0x100,u(pre,ns))+tree+node(0x101,u(pre,ns)))
def arsc():
 types=pool(['drawable']);keys=pool(['wolf'])
 spec=chunk(0x202,u(1,1),u(0))
 config=u(64)+bytes(60)
 ty=chunk(0x201,u(1,1,20+len(config)+4)+config,u(0)+h(8,0)+u(0)+pack('<HBBI',8,0,3,0))
 pkg=chunk(0x200,u(127)+PKG.encode('utf-16le').ljust(256,b'\0')+u(288,1,288+len(types),1,0),types+keys+spec+ty)
 return chunk(2,u(1),pool(['res/drawable/wolf.png'])+pkg)
def keypair(folder):
 folder=Path(folder).resolve()
 if ROOT in (folder,*folder.parents):raise ValueError('Use an external key directory')
 folder.mkdir(mode=0o700,parents=True,exist_ok=True)
 k=folder/'sign.pem';c=folder/'sign.der'
 if not k.exists() and not c.exists():
  key=rsa.generate_private_key(public_exponent=65537,key_size=2048)
  owner=x509.Name([x509.NameAttribute(x509.NameOID.COMMON_NAME,'MistWolf Local Release')])
  cert=x509.CertificateBuilder().subject_name(owner).issuer_name(owner).public_key(key.public_key()).serial_number(x509.random_serial_number()).not_valid_before(datetime.datetime(2025,1,1)).not_valid_after(datetime.datetime(2060,1,1)).sign(key,hashes.SHA256())
  with os.fdopen(os.open(k,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600),'wb') as f:f.write(key.private_bytes(serial.Encoding.PEM,serial.PrivateFormat.PKCS8,serial.NoEncryption()))
  c.write_bytes(cert.public_bytes(serial.Encoding.DER))
 key=serial.load_pem_private_key(k.read_bytes(),None)
 assert x509.load_der_x509_certificate(c.read_bytes()).public_key()==key.public_key()
 return key,c.read_bytes()
def lp(s):return u(len(s))+s
def signed(raw,key,cert):
 e=len(raw)-22;cd=unpack_from('<I',raw,e+16)[0]
 H=lambda x:hashlib.sha256(x).digest()
 chunks=[s[i:i+1048576] for s in [raw[:cd],raw[cd:e],raw[e:]] for i in range(0,len(s),1048576)]
 digest=H(b'\x5a'+u(len(chunks))+b''.join(H(b'\xa5'+lp(s)) for s in chunks))
 alg=u(0x103)
 data=lp(lp(alg+lp(digest)))+lp(lp(cert))+lp(b'')
 sig=key.sign(data,padding.PKCS1v15(),hashes.SHA256())
 pub=key.public_key().public_bytes(serial.Encoding.DER,serial.PublicFormat.SubjectPublicKeyInfo)
 signer=lp(data)+lp(lp(alg+lp(sig)))+lp(pub)
 pair=u(0x7109871a)+lp(lp(signer))
 size=q(len(pair)+32)
 block=size+q(len(pair))+pair+size+b'APK Sig Block 42'
 return raw[:cd]+block+raw[cd:e+16]+u(cd+len(block))+raw[e+20:]
def build(folder):
 key,cert=keypair(folder)
 b=io.BytesIO()
 with zipfile.ZipFile(b,'w') as z:
  for name,payload in [('AndroidManifest.xml',manifest()),('classes.dex',dex()),('resources.arsc',arsc()),('res/drawable/wolf.png',(ROOT/'icon.png').read_bytes()),('assets/index.html',(ROOT/'index.html').read_bytes())]:
   info=zipfile.ZipInfo(name,(2026,1,1,0,0,0));info.create_system=0
   n=-(b.tell()+30+len(name))%4
   if n:info.extra=h(0xcafe,n)+bytes(n)
   z.writestr(info,payload)
 OUT.mkdir(exist_ok=True)
 dest=OUT/'MistWolf-2.5.0.apk';dest.write_bytes(signed(b.getvalue(),key,cert));print(dest)
if __name__=='__main__':build(sys.argv[1])
