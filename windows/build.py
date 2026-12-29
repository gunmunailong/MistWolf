"""Run with Python 3 on x86_64 Linux, using GCC and GNU binutils with PE support."""
from pathlib import Path
from struct import pack,unpack_from
import subprocess as sp,os
root=Path(__file__).resolve().parents[1]
d=root/'build'/'win';d.mkdir(parents=True,exist_ok=True);os.chdir(d)
def run(*args):sp.run(args,check=True)
apis={'KERNEL32':'ExitProcess GetFileAttributesW CreateDirectoryW RemoveDirectoryW DeleteFileW GetLastError CreateFileW WriteFile MoveFileExW CloseHandle lstrcpyW lstrcatW lstrlenW','SHELL32':'ShellExecuteW SHGetFolderPathW','USER32':'MessageBoxW','ole32':'CoInitializeEx CoUninitialize CoCreateInstance','SHLWAPI':'UrlCreateFromPathW'}
# Generate the import libraries from names only. No temporary DLL is distributed.
libs=[]
for dll,n in apis.items():
 Path('names.s').write_text(''.join('.global '+f+'\n'+f+':\n' for f in n.split())+'ret\n')
 Path('exports.def').write_text('EXPORTS\n'+'\n'.join(n.split())+'\n')
 run('gcc','-c','names.s')
 run('objcopy','-O','pe-x86-64','names.o','names.obj')
 run('ld','-mi386pep','--dll','-o',dll+'.dll','names.obj','exports.def','--out-implib',dll+'.lib')
 Path(dll+'.dll').unlink()
 libs.append(dll+'.lib')
png=(root/'icon.png').read_bytes()
head=pack('<HHHBBBBHHI',0,1,1,0,0,0,0,1,32,len(png))
Path('icon.ico').write_bytes(head+pack('<I',22)+png)
Path('index.html').write_bytes((root/'index.html').read_bytes())
Path('data.s').write_text('.section .rdata,"a"\n.global html,htmlEnd,ico,icoEnd\nhtml:\n.incbin "index.html"\nhtmlEnd:\nico:\n.incbin "icon.ico"\nicoEnd:\n')
run('gcc','-c','data.s')
run('gcc','-c',root/'windows/setup.c','-mabi=ms','-ffreestanding','-fshort-wchar','-mno-red-zone','-fpie','-Os','-fno-ident','-fno-asynchronous-unwind-tables','-fno-stack-protector','-fno-merge-constants','-Wall','-Wextra','-Werror')
manifest=b'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?><assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0"><assemblyIdentity version="1.0.1.0" processorArchitecture="amd64" name="MistWolf.Setup" type="win32"/><trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo></assembly>'''
def resources(rva):
 data=bytearray(16+3*8+3*64)
 def directory(start,entries):
  data[start:start+16]=pack('<IIHHHH',0,0,0,0,0,len(entries))
  for j,pair in enumerate(entries):data[start+16+j*8:start+24+j*8]=pack('<II',*pair)
 high=1<<31
 directory(0,[(k,high+40+64*i) for i,k in enumerate([3,14,24])])
 for i,b in enumerate([png,head+pack('<H',1),manifest]):
  p=40+i*64;directory(p,[(1,high+p+24)]);directory(p+24,[(1033,p+48)])
  data[p+48:p+64]=pack('<IIII',rva+len(data),len(b),0,0)
  data.extend(b);data.extend(bytes(-len(data)%4))
 return data
out='MistWolf-1.0.1-Setup-x64.exe'
rva=0
for _ in range(2):
 Path('rc').write_bytes(resources(rva))
 run('objcopy','-I','binary','-O','pe-x86-64','-B','i386:x86-64','--rename-section','.data=.rsrc,alloc,load,readonly,data,contents','rc','rc.obj')
 run('ld','-mi386pep','--subsystem','windows','--no-insert-timestamp','--nxcompat','--dynamicbase','--entry','entry','-s','-o',out,'setup.o','data.o','rc.obj',*libs)
 raw=Path(out).read_bytes()
 pe=unpack_from('<I',raw,60)[0]
 actual=unpack_from('<I',raw,pe+24+112+16)[0]
 assert actual and (not rva or actual==rva)
 rva=actual
assert raw.count(Path('index.html').read_bytes())==1 and raw.count(png)==2
print(Path(out).resolve())
