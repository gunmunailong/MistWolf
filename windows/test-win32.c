#include <stdio.h>
#include <stdlib.h>
#include <assert.h>
#include <string.h>
#include <setjmp.h>
typedef unsigned short W;
typedef unsigned int U;
typedef void *P;
typedef const W *S;
#define F __attribute__((ms_abi))
extern F void entry(void);
static int installed,update,links,opened,writes,removed;
static jmp_buf done;
static int has(S p,char *s){
 char a[1600];unsigned i=0;
 for(;p[i]&&i<1599;i++)a[i]=p[i];a[i]=0;
 return strstr(a,s)!=NULL;
}
F void ExitProcess(U i){assert(!i);longjmp(done,1);}
F int MessageBoxW(P p,S text,S title,U flag){assert(title&&text);assert(flag!=16&&flag!=48);if(flag==35&&update==2)return 7;return 6;}
F int lstrlenW(S a){int n=0;while(a[n])n++;return n;}
F W* lstrcpyW(W *a,S b){int i=0;do{a[i]=b[i];}while(b[i++]);return a;}
F W* lstrcatW(W*a,S b){lstrcpyW(a+lstrlenW(a),b);return a;}
F int SHGetFolderPathW(P a,int id,P b,U c,W*d){lstrcpyW(d,L"C:\\User");return 0;}
F U GetFileAttributesW(S name){
 if(has(name,".exe"))return 0x20;
 if(has(name,".html")||has(name,".ico")||has(name,".lnk"))return installed?0x20:-1;
 return 16;
}
F int CreateDirectoryW(S p,P sec){assert(has(p,"MistWolfGame"));return 1;}
F U GetLastError(void){return 183;}
F P CreateFileW(S p,U a,U b,P c,U d,U e,P f){assert(has(p,".new")&&d==1);return (P)42;}
extern const unsigned char html[],htmlEnd[],ico[],icoEnd[];
F int WriteFile(P p,const void*b,U n,U*w,P a){
 assert(n>30000&&n==(U)(writes%2?icoEnd-ico:htmlEnd-html));assert(p==(P)42);assert(!memcmp(b,writes%2?"\0\0\1\0":"<!do",4));*w=n;writes++;return 1;
}
F int MoveFileExW(S p,S d,U flags){assert(flags==9&&has(p,".new"));return 1;}
F int DeleteFileW(S name){assert(has(name,".lnk")||has(name,".ico")||has(name,"index.html"));removed++;return 1;}
F int RemoveDirectoryW(S x){return 1;}
F int CloseHandle(P h){return 1;}
F int CoInitializeEx(P x,U y){return 0;}
F void CoUninitialize(void){}
F int UrlCreateFromPathW(S a,W*b,U*c,U d){assert(has(a,"index.html"));lstrcpyW(b,L"file:///C:/User/MistWolfGame/index.html");return 0;}
F long long ShellExecuteW(P z,S a,S b,S c,S d,int e){assert(has(b,"msedge.exe")&&has(c,"--app=\"file:///")&&has(c,"index.html\""));opened++;return 42;}
F int ok(P o,...){return 0;}
F int linkSave(P a,S p,int x){assert(has(p,".lnk"));links++;return 0;}
static P v[21]={[2]=ok,[6]=linkSave,[9]=ok,[11]=ok,[17]=ok,[20]=ok};
static P obj=v;
F int get(P x,P iid,P *p){*p=&obj;return 0;}
F int CoCreateInstance(P a,P b,U c,P d,P *e){v[0]=get;*e=&obj;return 0;}
int main(void){
 for(update=0;update<=2;update++){installed=!!update;if(!setjmp(done))entry();}
 assert(writes==4&&links==4&&removed==4&&opened==2);
 puts("Passed setup, update, shortcuts, launch and uninstall with simulated Win32 calls");
}
