/* Freestanding x86-64 Windows installer. No admin rights, shell scripts or network. */
typedef unsigned short W;
typedef unsigned int U;
typedef void *P;
typedef const W *S;
typedef int (*Fn)(P,...);
typedef struct { Fn *v; } Obj;
extern void ExitProcess(U) __attribute__((noreturn));
extern int MessageBoxW(P,S,S,U),SHGetFolderPathW(P,int,P,U,W*);
extern int CreateDirectoryW(S,P),RemoveDirectoryW(S),DeleteFileW(S),CloseHandle(P);
extern U GetFileAttributesW(S),GetLastError(void);
extern P CreateFileW(S,U,U,P,U,U,P);
extern int WriteFile(P,const void*,U,U*,P),MoveFileExW(S,S,U);
extern W *lstrcpyW(W*,S),*lstrcatW(W*,S);
extern int lstrlenW(S);
extern int CoInitializeEx(P,U),CoCreateInstance(const void*,P,U,const void*,P*);
extern void CoUninitialize(void);
extern long long ShellExecuteW(P,S,S,S,S,int);
extern int UrlCreateFromPathW(S,W*,U*,U);
extern const unsigned char html[],htmlEnd[],ico[],icoEnd[];
static W dir[600],desk[600],menu[600],game[600],icon[600],target[600],args[2048],url[1900],tmp[700];
static const W title[]=L"雾夜狼踪  2.5.0";
static const U cls[]={0x21401,0,0xc0,0x46000000};
static const U iid[]={0x214f9,0,0xc0,0x46000000};
static const U persist[]={0x10b,0,0xc0,0x46000000};
static int box(S msg,U flags){return MessageBoxW(0,msg,title,flags);}
static void fail(S msg){box(msg,16);ExitProcess(1);}
static int exist(S f){return GetFileAttributesW(f)!=0xffffffffu;}
static int removeFile(S f){return !exist(f)||DeleteFileW(f);}
static void folder(W *p,int id,S suffix){
 if(SHGetFolderPathW(0,id,0,0,p)!=0||lstrlenW(p)>210)fail(L"无法定位当前用户文件夹或路径过长。");
 lstrcatW(p,suffix);
}
static int writeData(S path,const unsigned char *bytes,U n){
 lstrcatW(lstrcpyW(tmp,path),L".new");
 P h=CreateFileW(tmp,0x40000000,0,0,1,0x80,0);
 if(h==(P)-1)return 0;
 U written=0;
 int ok=WriteFile(h,bytes,n,&written,0)&&written==n;
 CloseHandle(h);
 if(ok&&MoveFileExW(tmp,path,9))return 1;
 DeleteFileW(tmp);return 0;
}
static int shortcut(W *path){
 Obj *l=0,*p=0;int ok=0;
 if(CoCreateInstance(cls,0,1,iid,(P*)&l)<0)return 0;
 if(l->v[20](l,target)>=0&&l->v[11](l,args)>=0&&l->v[9](l,dir)>=0&&l->v[17](l,icon,0)>=0&&l->v[0](l,persist,&p)>=0){
  ok=p->v[6](p,path,1)>=0;p->v[2](p);
 }
 l->v[2](l);return ok;
}
static void openTarget(void){
 if(ShellExecuteW(0,L"open",target,args,dir,1)<=32&&ShellExecuteW(0,L"open",game,0,dir,1)<=32)
  box(L"请在安装目录中用浏览器打开 index.html。",48);
}
void entry(void){
 folder(dir,28,L"\\MistWolfGame");
 folder(desk,16,L"\\雾夜狼踪.lnk");
 folder(menu,2,L"\\雾夜狼踪.lnk");
 lstrcatW(lstrcpyW(game,dir),L"\\index.html");
 lstrcatW(lstrcpyW(icon,dir),L"\\MistWolf.ico");
 int installed=exist(game)&&exist(icon);
 if(installed){
  int choice=box(L"检测到已安装的雾夜狼踪。\n\n是　更新游戏\n否　卸载游戏\n取消　退出",35);
  if(choice==7){
   if(box(L"确认卸载游戏及两个快捷方式？浏览器内的存档不会被清除。",0x124)!=6)ExitProcess(0);
   int ok=removeFile(menu)&removeFile(desk)&removeFile(game)&removeFile(icon);
   RemoveDirectoryW(dir);
   if(!ok)fail(L"部分文件无法删除，请关闭游戏后重试。");
   box(L"卸载完成。",64);ExitProcess(0);
  }
  if(choice!=6)ExitProcess(0);
 }else{
  if(exist(game)||exist(icon)||exist(desk)||exist(menu))fail(L"同名文件或快捷方式已存在，安装已取消。");
  if(box(L"为当前用户安装雾夜狼踪？\n\n目录　%LOCALAPPDATA%\\MistWolfGame\n将在桌面和开始菜单添加快捷方式。\n游戏离线运行，重新打开此安装包可卸载。",36)!=6)ExitProcess(0);
 }
 if(!CreateDirectoryW(dir,0)&&GetLastError()!=183)fail(L"无法创建安装目录。");
 if((GetFileAttributesW(dir)&0x410)!=0x10)fail(L"安装目录无效。");
 if(!writeData(game,html,(U)(htmlEnd-html))||!writeData(icon,ico,(U)(icoEnd-ico))){
  if(!installed){removeFile(game);removeFile(icon);RemoveDirectoryW(dir);}
  fail(L"写入失败，请检查文件夹权限和可用空间。");
 }
 folder(target,42,L"\\Microsoft\\Edge\\Application\\msedge.exe");
 if(!exist(target))folder(target,38,L"\\Microsoft\\Edge\\Application\\msedge.exe");
 U size=1900;
 if(exist(target)&&UrlCreateFromPathW(game,url,&size,0)==0){
  lstrcatW(lstrcatW(lstrcpyW(args,L"--app=\""),url),L"\" --window-size=500,900");
 }else lstrcpyW(target,game);
 int com=CoInitializeEx(0,2);
 int done=com>=0&&shortcut(menu)&&shortcut(desk);
 if(!done){box(L"游戏已安装，但未能创建全部快捷方式。可在以下目录打开 index.html。",48);box(dir,64);}
 if(box(L"安装完成。现在开始游戏？\n\n如需更新或卸载，请再次运行本安装包。",0x44)==6)openTarget();
 if(com>=0)CoUninitialize();
 ExitProcess(0);
}
