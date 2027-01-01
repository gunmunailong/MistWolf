const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync(__dirname+'/index.html','utf8'),js=html.split('<script>')[1].split('</script>')[0]
let data=new Map()
function boot(){
 const dom=()=>({style:{},querySelectorAll(){return []},innerHTML:'',addEventListener(k,fn){this[k]=fn},showModal(){this.open=true},close(){this.open=false}})
 const views={'#app':dom(),'#modal':dom(),'#msg':dom()}
 const ctx=vm.createContext({assert,document:{...dom(),querySelector:k=>views[k]},window:{scrollTo(){}},localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},setTimeout(){},clearTimeout(){}})
 return code=>vm.runInContext(code,ctx)
}
function init(){const run=boot();run(js+'\nconst tap=k=>document.click({target:{closest:()=>({dataset:{do:k}})}});');return run}
// The selected tab can differ from the saved match. Track the visible screen.
const theme=init()
theme(`
const flags={},chromeTag={}
document.documentElement={classList:{toggle(k,b){flags[k]=b}}}
const originalFind=document.querySelector
document.querySelector=k=>k==='meta[name="theme-color"]'?chromeTag:originalFind(k)
for(const lang of ['en','zh']){
 setLanguage(lang)
 for(const id of Object.keys(modes)){
  chooseMode(id)
  assert.equal(flags.assembly,!!modes[id].council)
  assert.equal(app.innerHTML.includes('delegatePoster'),flags.assembly)
  assert.equal(chromeTag.content,flags.assembly?'#870f12':'#081321')
  assert.equal(app.innerHTML.includes('MistWolf'),english)
 }
}
chooseMode('cEasy');start();assert(flags.assembly&&!app.innerHTML.includes('id="moonclip"'))
tap('home');chooseMode('classic');assert(!flags.assembly)
tap('resume');assert(flags.assembly)
tap('home');start();assert(!flags.assembly)
tap('home');chooseMode('cKing');assert(flags.assembly)
tap('resume');assert(!flags.assembly&&app.innerHTML.includes('id="moonclip"'))
`)
data.clear()
console.log("OK: bilingual council artwork, theme changes and saved match appearance")
let run=init()
run(`assert.equal(mode,'classic');tap('mode:easy');start();tap('home');tap('nightopts');tap('friendly:0');assert(!friendly&&g.friendly);assert.equal(sample([]),null)`)
run=init()
run(`assert(!friendly&&g.friendly);assert(app.innerHTML.includes('该存档 · 每狼一刀 · 可误杀同伴'));tap('resume')
g.wolves=[1,2,3];Math.random=()=>0;tile(1);assert.deepEqual(g.night,[1,2]);next()
tile(3);paintColor(0);assert(cell(3).includes('已选'));tap('cancelink')
;[4,5,6].forEach(tile);scan();next();tile(3);paintColor(2);assert(cell(3).includes('待处决'));tap('cancelink');execute(false)
assert(g.outcome==='win'&&app.innerHTML.includes('夜亡 2 只狼')&&!modal.open)
modal.close();modal.close();assert(app.innerHTML.includes('data-do="ok"'));tap('ok');assert(!g)
start();assert(!g.friendly);assert(validSave(g))
for(const k of ['rows','log','marks','friendly','selected','dead','night','wolves','phase','round','verdicts'])assert(!validSave({...g,[k]:null}),k)
assert(!validSave({...g,log:[{round:1,p:1,text:'<img>'}]}))`)
for(const v of ['{','null','{}','{"version":1}']){data.set('mist12.offline.1',v);init()('assert(damaged&&!g);start();assert(validSave(g))')}
run=init()
// V1 used a numeric wolf count, four-person marks and no named mode.
for(const [k,expected] of [[3,'easy'],[4,'hard']]){
 data.clear()
 run=init()
 run(`mode='${expected}';start();tile(1);next();live().slice(0,4).reverse().forEach(tile);scan()
 g.version=1;delete g.mode;g.marks[0]={ids:[1,2,3,4],num:0};persist()`)
 run=init()
 run(`assert.equal(g.mode,'${expected}');assert.equal(g.k,${k});assert(!current().one);assert(validSave(g))
 tap('resume');assert.equal(g.marks[0].num,0);tap('end');assert.equal(g.phase,2)`)
}
data.clear()
run=init()
run(`
for(const [id,k,n] of [['classic',4,2],['classic',4,3],['classic',4,4],['starter',3,4],['expert',4,3],['easy',3,4],['hard',4,4]]){
 tap('mode:'+id);friendly=false;start();assert.equal(g.k,k)
 assert.equal(current().one,!['easy','hard'].includes(id))
 tap('color:0');assert(!paint);tap('close')
 tile(12);assert(!g.night.some(wolf));if(current().one)assert.equal(g.night.length,1)
 next();const targets=live().slice(0,n).reverse()
 targets.forEach((id,j)=>{tile(id);if(j+1<current().min){scan();assert(!g.done)}})
 if(n===current().max){tile(live()[n]);assert.deepEqual(g.selected,targets)}
 scan();assert(g.done);assert.equal(g.lastScan.num,targets.filter(wolf).length);assert(validSave(g))
 next();const victim=foes()[0];tile(victim);execute(false)
 if(current().one){
  assert(g.done);assert.equal(g.verdicts.length,1)
  if(hidden()){
   const before=app.innerHTML
   assert(!before.includes('已处决狼')&&!before.includes('号是狼')&&before.includes('身份保密'))
   assert(cell(victim).includes('已处决')&&!cell(victim).includes('wolf'))
   assert(g.log.at(-1).text.includes('身份保密'))
  }else assert(cell(victim).includes('wolf'))
 }else{
  assert(!g.done);tile(healthy()[0]);execute(false);assert(g.done)
 }
 next();assert.equal(g.round,2)
}
tap('mode:classic');tap('friendly:0');start();g.wolves=[1,2,3,4];Math.random=()=>0
tile(1);next();tile(1);tile(3)
tap('color:0');tap('saveink');assert(paint&&!g.marks[0])
tile(5);inkNumber(2);assert.equal(paint.num,null);savePaint()
assert.deepEqual(g.marks[0],{ids:[5],num:null,hi:null});assert.deepEqual(g.selected,[1,3])
tap('color:0');inkNumber(0);savePaint();assert.equal(inkText(g.marks[0]),'0')
tap('color:1');tile(5);tile(6);inkNumber(2);tile(6);assert.equal(paint.num,null)
tile(6);inkNumber(1);savePaint();assert(cell(5).includes('所属组AB'))
tap('row:1');tap('setrow1:2');assert.equal(g.rows[1],2)
tile(7);tile(8);scan();tap('copy');assert.equal(paint.j,2);assert.equal(paint.num,2)
tap('saveink');tap('color:2');tap('color:3');tile(1);tap('inkkind:range')
tap('inknum:2');assert(!canSaveInk());tap('saveink');assert(paint);tap('inknum:1');tap('saveink')
assert.equal(inkText(g.marks[3]),'1–2');assert.equal(g.marks[2].ids.length,4)
assert.deepEqual(g.marks[3].ids,[3,7,8]);assert(validSave(g))
tap('color:4');[1,2,3,4,5].forEach(tile);assert.equal(paint.ids.length,4);tap('color:1');assert(modal.open);tap('switchink:1')
tap('inknum:9');tap('saveink');assert.equal(g.marks[1].num,null)
tap('color:1');tap('delink');tap('drop');assert.equal(g.marks[1],null)
for(const m of [{ids:[],num:null},{ids:[2],num:2},{ids:[2],num:0,hi:2},{ids:[3,3],num:0},{ids:[2],num:1,hi:0}]){
 assert(!validSave({...g,marks:[m,...g.marks.slice(1)]}))
}
assert(!validSave({...g,mode:'__proto__'}));tap('home');tap('mode:expert')
`)
run=init()
run(`assert.equal(mode,'expert');assert.equal(g.mode,'classic');tap('resume')
assert.equal(inkText(g.marks[3]),'1–2');assert.deepEqual(g.marks[2].ids,[1,3,7,8]);next()
tile(1);tap('color:1');tile(6);tap('saveink');assert.deepEqual(g.selected,[1])
tap('kill');assert(g.done);tap('kill');assert.equal(g.verdicts.length,1)
for(const w of [2,3,4]){next();tile(w);next();live().slice(0,2).forEach(tile);scan();next();tile(w);tap('kill')}
assert.equal(g.outcome,'win');tap('ok')
start();g.wolves=[1,2,3,4];for(let i=2;i<=11;i++)g.dead[i]=wolf(i)?'狼':'夜'
g.dead[11]='';tile(1);next();assert(g.done&&g.phase===1&&validSave(g));next();tap('pass')
assert(!g.done&&!app.innerHTML.includes('data-do="pass"'));tile(healthy()[0]);tap('kill')
assert.equal(g.outcome,'lose');tap('ok')`)
// Preserve 2.0 rules for unfinished games, even if the new mode is compulsory.
data.clear()
run=init()
run(`mode='expert';start();g.version=2;g.friendly=true;g.wolves=[1,2,3,4];delete g.legacy;persist()`)
run=init()
run(`assert(g.legacy&&g.friendly&&!mandatory()&&!single()&&!hidden())
tap('resume');Math.random=()=>.99;tile(1);next();[1,2,3].forEach(tile);scan();next()
tile(1);execute(false);assert(!g.done);assert(cell(1).includes('wolf'));execute(true);assert(g.done)
tap('home');tap('mode:expert');tap('new');tap('replace')
assert(!g.legacy&&!g.friendly&&mandatory()&&single()&&hidden())
g.wolves=[1,2,3,4];tile(1);next();[1,2,3].forEach(tile);scan();next()
tap('pass');assert(!g.done);tile(5);execute(false);assert(g.done)
assert(!cell(5).includes('good')&&cell(5).includes('已处决'))
tap('log');assert(!modal.innerHTML.includes('号是好人'));tap('close')
tap('home');tap('family:1');assert.equal(mode,'normal');assert(app.innerHTML.includes('动态清零'))
tap('new');tap('replace');assert.equal(ids.length,16);assert.equal(g.marks.length,8)
tap('help');tap('close');tap('guide');tap('close')
`)
const helpers=`
Math.random=()=>0
const setup=id=>{mode=id;start();g.wolves=[1];tile(1);next()}
const toExec=()=>{if(!g.done){live().slice(0,current().min).forEach(tile);scan()}next()}
const skip=()=>{toExec();execute(true);next();tile(live()[0]);if(!g.outcome)next()}
const hit=i=>{tile(i);execute(false)}
`
run(helpers+`
setup('normal');assert.deepEqual(g.night,[2]);assert.equal(foes().length,1)
tap('col:3');tap('setcol3:4');tap('row:3');tap('setrow3:2')
assert.equal(g.cols[3],4);assert.equal(g.rows[3],2)
;[1,3,4].forEach(tile);scan();assert(!g.done);tile(5);scan()
tap('copy');tap('color:7');tap('saveink');assert.equal(g.marks[7].at,1);assert.equal(g.marks[7].num,1)
skip();assert.deepEqual(g.night,[3]);assert.deepEqual(foes(),[1,4])
assert(stale(g.marks[7])&&validSave(g));assert(app.innerHTML.includes('原数字仅供回顾'))
tap('color:7');tap('dateink');assert.equal(paint.at,2);tap('cancelink')
tap('home')`)
run=init()
run(helpers+`
assert(g&&g.round===2&&g.cols[3]===4&&g.marks[7].num===1);tap('resume')
skip();assert.equal(g.added,0);assert.equal(foes().length,2);assert.equal(healthy().length,11)
for(let i=0;i<7;i++)skip()
assert.equal(g.outcome,'lose');assert.equal(g.round,10)
setup('super');assert.deepEqual(g.cool,[1]);assert.equal(g.added,1)
for(const n of [3,5,8,13,16]){skip();assert.equal(foes().length,n);assert.equal(g.night.length,0)}
assert(g.outcome==='lose'&&g.round===6&&app.innerHTML.includes('感染时间线'))
setup('super');toExec();hit(2);assert(!g.done);execute(true);next();tile(1)
assert.equal(g.added,0);assert.deepEqual(g.cool,[]);next();skip();assert.equal(foes().length,2)
setup('super');toExec();hit(1);assert.deepEqual(g.cool,[]);execute(true);next();tile(2)
assert.equal(g.added,1);next();toExec();hit(2);hit(3);assert.equal(g.outcome,'win')
setup('purge');toExec();tap('purge');tap('close');assert(canPurge())
tap('purge');tap('confirmPurge');hit(3);hit(1);assert.equal(mistakes(),1);hit(4);assert(!g.done)
tap('home')`)
run=init()
run(helpers+`tap('resume');assert(purgeOn()&&mistakes()===2&&!canPurge())
hit(5);assert(g.done&&mistakes()===3);next();tile(2);next();toExec();assert(!canPurge());hit(healthy()[0]);assert(g.done)
setup('purge');toExec();activatePurge();execute(true);next();tile(1);next();toExec()
assert(!canPurge()&&!purgeOn());hit(healthy()[0]);assert(g.done)
setup('city');assert(!connected([3,4,5,6])&&!connected([1,6,11,16]))
assert(validZone([1,2,6,7,11,15])&&validZone([1,5,9,13,14]))
assert(!validZone([1,2,3])&&!validZone([1,2,3,4,5,6,7]))
tile(10);tap('zone');[3,4,5,6].forEach(tile);tap('savezone')
assert(zoneDraft&&!g.zone.length);tap('cancelzone');assert.deepEqual(g.selected,[10])
tap('zone');[1,2,3,4].forEach(tile);tap('savezone');assert.equal(g.lockDay,1)
assert(cell(2).includes('隔离区'));tap('zone');tile(5);tap('cancelzone');assert.equal(g.zone.length,4)
tap('zone');tap('clearzone');assert(!g.lockDay&&!g.zone.length&&canLock())
tap('zone');[1,2,3,4].forEach(tile);tap('savezone');tile(11);scan();next();tap('pass');assert(canLock());next();assert(!canLock()&&validSave(g))
tap('home')`)
run=init()
run(helpers+`tap('resume');assert.deepEqual(g.zone,[1,2,3,4]);tile(1)
assert.deepEqual(foes(),[1,2,3]);assert.deepEqual(g.cool,[2]);next()
assert(!canLock()&&!g.zone.length);skip();assert(canLock());assert.equal(g.round,3)
// Place a deterministic ready roster on each side to verify both directions.
function confined(infected,ready,expect){
 mode='city';start();g.round=2;g.zone=[1,2,3,4];g.lockDay=1
 g.wolves=infected.slice();g.cool=infected.filter(i=>!ready.includes(i))
 tile(1);assert.deepEqual(g.wolves.slice(infected.length),expect);assert.deepEqual(g.cool,ready)
}
confined([1,2,3,4],[1,2],[])
confined([5,6,7,8,9,10,11,12,13,14,15,16],[5,6],[])
confined([1,2,3,5,6],[1,2,3,5,6],[7,8,4])
confined([1,5],[1,5],[6,2])
setup('city');toExec();hit(1);tap('zone');[1,5,6,7].forEach(tile);tap('savezone');assert(validSave(g))
for(const invalid of [{zone:[1,4,8,12]},{cool:[15]},{cols:null},{conversions:[]},{lockDay:4}]){
 assert(!validSave({...g,...invalid}))
}
`)
// 2.1 migration and all four super-infection powers
data.clear()
run=init()
run(helpers+`
setup('super');skip();g.version=3;delete g.x;persist()
`)
run=init()
run(helpers+`
assert(g.version===4&&g.mode==='super'&&!g.legacy&&validSave(g))
tap('resume');skip();assert.equal(foes().length,5)
tap('home');tap('family:1');assert(app.innerHTML.includes('灭霸模式'))
tap('mode:snap');tap('new');tap('replace')
assert(canOpenSnap()&&app.innerHTML.includes('data-do="power"'))
tap('power');tap('close');assert(!lastUse());tap('power');tap('confirmPower')
assert.equal(g.outcome,'win');assert.equal(lastUse().dead.length,8)
assert(app.innerHTML.includes('感染者 · 1 号')&&app.innerHTML.includes('健康者 · 2、3、4、5、6、7、8 号'))
tap('ok');start();Math.random=()=>.999999;tap('power');tap('confirmPower')
assert.equal(nextSkill(),4);assert(validSave(g));assert.equal(live().length,8);tap('close');tap('home')
`)
run=init()
run(helpers+`
tap('resume');assert.equal(nextSkill(),4);tile(1);next()
assert(skillBlock());toExec();hit(2);assert(!g.done)
execute(true);next();tile(1);next();skip();assert.equal(g.round,3);assert(skillBlock());skip()
assert.equal(g.round,4);assert(!skillBlock());assert.equal(live().length,7)
Math.random=()=>.999;tap('power');tap('confirmPower');assert.equal(lastUse().ids.length,3)
assert.equal(live().length,4);tap('close');assert(validSave(g))
Math.random=()=>0
setup('pcr');tile(1);tap('power');tap('confirmPower')
assert.equal(lastUse().groups.length,4);assert.equal(lastUse().groups[0].num,2)
assert.deepEqual(g.selected,[1]);assert.equal(nextSkill(),4)
tap('copytests');assert.equal(g.marks.filter(Boolean).length,4);assert(validSave(g))
tap('log');tap('copytests');assert.equal(g.marks.filter(Boolean).length,4)
tile(2);scan();assert(g.done);next();hit(1);assert(!g.done)
tap('home');tap('testtype:single');start();tile(2);next()
tap('power');tile(2);tap('cancelpick');assert(!lastUse())
tap('power');tile(3);tap('confirmPower');assert(modal.innerHTML.includes('3 号，健康者'),JSON.stringify([g,modal.innerHTML]));tap('close')
assert.equal(nextSkill(),2);skip();assert(!skillBlock());tap('power');tile(3);tap('confirmPower')
assert(modal.innerHTML.includes('3 号，感染者'));tap('close');tap('home')
`)
run=init()
run(helpers+`
tap('resume');assert(singleTest()&&g.x.uses.length===2&&validSave(g))
setup('vaccine')
tile(11);tap('power');tile(2);tile(3);tile(4);assert.deepEqual(skillPick,[2,3]);tap('confirmPower')
assert(!modal.innerHTML.includes('感染者'));tap('close');assert(cell(2).includes('已接种')&&cell(3).includes('已接种'))
assert.deepEqual(g.selected,[11]);tile(11);assert(skillBlock())
assert(cell(3).includes('1 针 待结算'));toExec();execute(true);next()
assert(validSave(g)&&cell(3).includes('待结算'));tap('home')
`)
run=init()
run(helpers+`
tap('resume');tile(1);assert(cell(3).includes('1 针 已过期'));next()
assert(wolf(2)&&!wolf(3)&&wolf(4));assert.equal(g.added,1)
tap('power');assert(!cell(3).includes('disabled'));tile(3);tile(3);assert.deepEqual(skillPick,[])
skillPick=[3,3];usePower();assert.equal(dosesUsed(),2);skillPick=[]
tile(3);tile(5);tap('confirmPower');tap('close')
assert(cell(3).includes('2 针 待结算'));assert(validSave(g));tap('home')
`)
run=init()
run(helpers+`
tap('resume');assert.equal(doseCount(3),2);skip()
assert(!wolf(3)&&!wolf(5));assert(cell(3).includes('2 针 已过期'))
tap('power');assert(cell(3).includes('disabled'));tile(3);assert.deepEqual(skillPick,[])
skillPick=[3];usePower();assert.equal(dosesUsed(),4);skillPick=[]
tile(15);tile(16);tap('confirmPower');tap('close')
assert.equal(dosesUsed(),6);assert(validSave(g))
const badShots=JSON.parse(JSON.stringify(g));badShots.x.uses[2].ids=[3,15];assert(!validSave(badShots))
skip();assert(wolf(3)&&wolf(5)&&!wolf(15)&&!wolf(16));assert(skillBlock())
badShots.x.uses[2].ids=[15,16];badShots.round=4
badShots.x.uses.push({...badShots.x.uses[2],at:4,ids:[8]});assert(!validSave(badShots))
skip();skip();assert.equal(g.outcome,'lose');tap('ok')
// The old guaranteed strategy must no longer keep an immune survivor.
setup('vaccine');tile(1);tile(2);scan();tap('power');tile(3);tap('confirmPower');tap('close')
skip();assert(!wolf(3));skip();assert(wolf(3));skip();skip();skip()
assert.equal(g.outcome,'lose');tap('ok')
setup('remedy');assert(skillBlock());tile(3);tile(4);scan();next();assert(skillBlock());tap('power');assert(!modal.open)
setup('remedy');tile(1);tile(3);scan();next();assert(!skillBlock())
let rolls=[.8,.1,.1];Math.random=()=>rolls.shift()??0
tap('power');tap('confirmPower');tap('close')
assert.deepEqual(lastUse().cured,[1]);assert.deepEqual(lastUse().dead,[3]);assert(!wolf(1))
assert(!g.cool.includes(1)&&validSave(g));assert.equal(nextSkill(),3)
tap('home')
`)
run=init()
run(helpers+`
tap('resume');assert(!wolf(1));execute(true);next();tile(1)
assert(wolf(1)&&validSave(g));next();assert(skillBlock());skip();assert.equal(g.round,3)
setup('remedy');tile(1);tile(2);scan();next();tap('power');tap('confirmPower')
assert.equal(g.outcome,'win');assert(app.innerHTML.includes('死亡 · 1、2 号'))
tap('ok')
tap('family:2');assert(app.innerHTML.includes('狼王'));assert.equal(mode,'dumb')
const known=[{kind:'scan',ids:[1,2,3,4],num:4}]
for(let rank=1;rank<=4;rank++){
 const plan=wolfPlan(rank,[1,2,3,4],[5,6,7,8,9,10,11,12],[],known,2)
 assert(plan.victim>=5&&plan.victim<=12)
 assert(plan.from&&sameLine(plan.from,plan.to)&&plan.to!==plan.victim)
 const used=wolfPlan(rank,[1,2,3,4],[5,6,7,8,9,10,11,12],[1,2,3,4],known,2)
 assert(!used.from)
}
assert(!wolfPlan(2,[1,2,3,4],[5,6,7,8,9],[],[{kind:'scan',ids:[5,6],num:0}],2).from)
assert(!sameLine(4,5)&&sameLine(1,9)&&sameLine(7,8))
mode='cunning';start();tile(6);assert.deepEqual(g.night,[5]);next()
;[1,2,3,4].forEach(tile);scan();tap('copy');tap('saveink');next()
execute(true);next();tile(6)
assert(shifted()&&stale(g.marks[0])&&validSave(g))
assert.equal(g.x.swaps.length,1);assert(!g.wolves.includes(g.x.swaps[0].from))
assert(!g.log.some(e=>e.text.includes('换到')));tap('home')
`)
run=init()
run(helpers+`
tap('resume');assert(shifted()&&validSave(g))
assert(publicStates(g.x.events).includes(maskOf(foes())))
assert(!validSave({...g,x:{...g.x,swaps:g.x.swaps.concat(g.x.swaps)}}))
`)
console.log('OK: snapshots, powers, re-infection, vaccination, lab reports and four wolf AI levels')
// Layout edits never alter the IDs used for scans, skills, swaps or saved clues.
data.clear();run=init()
run(helpers+`
tap('lang:en');assert(app.innerHTML.includes('MistWolf'))
const checkEnglish=html=>assert(!/[一-龥]/.test(html.replace(/中文/g,'')),html.match(/.{0,12}[一-龥]+.{0,12}/g)?.join(','))
for(const m of Object.keys(modes)){
 tap('mode:'+m);checkEnglish(app.innerHTML);tap('help');checkEnglish(modal.innerHTML);tap('close')
}
tap('guide');checkEnglish(modal.innerHTML);tap('close')
setup('city');tile(1);tile(2)
assert(!allowDrag&&!app.innerHTML.includes('canDrag'))
const seatButton=id=>({closest(){return this},dataset:{do:'tile:'+id},classList:{add(){},remove(){}},style:{}})
const gesture=(a,b,type='pointerup',dx=90)=>{
 const ev={pointerId:3,button:0,clientX:10,clientY:10,target:seatButton(a)}
 document.elementFromPoint=()=>b?seatButton(b):null
 document.pointerdown(ev)
 document.pointermove({...ev,clientX:10+dx})
 document[type]({...ev,type,clientX:10+dx})
 assert(!drag)
}
gesture(1,16);assert.equal(seatOrder()[0],1)
g.rows[0]=0;g.cols[1]=2
g.marks[1]={ids:[1,2],num:1,hi:2,at:1}
g.marks[2]={ids:[1,3],num:0,hi:null,at:1}
tap('home');tap('settings');tap('pref:drag');tap('close');tap('resume');assert(allowDrag);assert(app.innerHTML.includes('canDrag'))
assert(app.innerHTML.includes('data-do="scan"')&&app.innerHTML.includes('data-do="color:1"'))
checkEnglish(app.innerHTML)
const unchanged=()=>JSON.stringify({...g,layout:null})
const beforeMove=unchanged()
gesture(1,16,'pointercancel');assert.equal(seatOrder()[0],1)
gesture(1,null);assert.equal(seatOrder()[0],1)
gesture(1,16)
assert.equal(unchanged(),beforeMove)
assert(validSave(g));assert.deepEqual(g.selected,[1,2]);assert.equal(seatOrder()[15],1)
assert(cell(1).includes('所属组BC')&&cell(1).includes('已选'))
assert(app.innerHTML.includes('<small>R1</small>0')&&app.innerHTML.includes('<small>C2</small>2'))
document.click({target:seatButton(1),detail:1});assert.deepEqual(g.selected,[1,2])
gesture(3,3,'pointerup',2);document.click({target:seatButton(3),detail:1})
assert.deepEqual(g.selected,[1,2,3]);tap('tile:3')
tap('pack');checkEnglish(app.innerHTML);assert.equal(layoutMode(),'compact')
assert(app.innerHTML.includes('<small>R1</small>0')&&app.innerHTML.includes('<small>C2</small>2'))
swapSeats(4,7);assert.equal(layoutMode(),'compact');assert.equal(seatOrder()[3],7)
tap('pack');assert.equal(seatOrder()[3],7)
tap('resetOrder');assert.deepEqual(seatOrder(),ids)
tap('color:0');tile(1);tile(4);inkNumber(1)
const draftInk=JSON.stringify(paint)
swapSeats(1,16);assert.equal(JSON.stringify(paint),draftInk);assert(cell(1).includes('正在涂色'))
tap('cancelink');assert.equal(unchanged(),beforeMove)
assert(!validSave({...g,layout:{mode:'custom',order:ids.map(()=>1)}}))
assert(!validSave({...g,layout:{mode:'custom'}}))
assert(!validSave({...g,log:[{...g.log[0],reveal:['<img>','invalid']}]}))
tap('zone');assert(app.innerHTML.includes('Using original grid'));assert(!movable());swapSeats(1,2);assert.equal(seatOrder()[15],1)
;[1,2,3,4].forEach(tile);tap('savezone');assert.deepEqual(g.zone,[1,2,3,4])
tap('scan');assert.equal(g.lastScan.num,2);tap('copy');tap('saveink')
assert.deepEqual(g.marks[0].ids,[1,2]);tap('home')
`)
run=init()
run(helpers+`
assert(english&&allowDrag);tap('resume');assert.equal(layoutMode(),'custom');assert.equal(seatOrder()[15],1)
assert(!replay());tap('log');assert(!modal.innerHTML.includes('Infected at scan'));tap('close')
next();tile(1);swapSeats(1,3);assert(cell(1).includes('待处决'));execute(false);hit(2);assert(g.outcome==='win')
assert(app.innerHTML.includes('Decision timeline')&&app.innerHTML.includes('Infected at scan · 1, 2'))
assert(!/[一-龥]/.test(app.innerHTML))
tap('ok');tap('lang:zh');assert(!english)
mode='alpha';start();tile(1);next();skip()
assert(g.log.some(e=>e.reveal?.[0].includes('狼王比较')))
tap('log');assert(!modal.innerHTML.includes('狼王比较'));tap('close')
while(!g.outcome){assert(g.round<14&&g.phase===1);skip()}
assert(app.innerHTML.includes('决策链复盘')&&app.innerHTML.includes('次选'))
tap('ok')
mode='classic';friendly=false;start();tile(1);next();toExec();hit(1)
assert(g.log.at(-1).reveal[0].includes('真实身份'));tap('log')
assert(!modal.innerHTML.includes('真实身份'));tap('close');tap('home');tap('lang:en');tap('resume')
next();tile(live()[0]);next()
while(!g.outcome){assert(g.round<14&&g.phase===1);skip()}
assert(app.innerHTML.includes('Actual role · Wolf'));tap('ok')
setup('vaccine');tap('power');tile(7);swapSeats(7,5);assert.deepEqual(skillPick,[7]);tap('confirmPower');tap('close')
swapSeats(7,4);assert(cell(7).includes('1 针 待结算'))
tap('home');tap('settings');tap('pref:drag');tap('close');tap('resume');assert(!allowDrag);swapSeats(7,1);assert.equal(seatOrder()[3],7)
setup('super');togglePack()
for(let n=16;n>=1;n--){
 for(let id=1;id<=16;id++)g.dead[id]=id>n?'夜':''
 const tiles=boardView().split('<details')[0].match(/data-do="tile:[0-9]+"/g)
 assert.equal(new Set(tiles).size,n)
}
`)
console.log('OK: bilingual rules, layouts, drag, saves, private decisions and postgame timeline')
data.clear()
// Settings, public counter updates and privacy
data.clear();run=init()
run(helpers+`
assert(!app.innerHTML.includes('data-do="lang:en"'))
tap('settings');assert(modal.innerHTML.includes('手动棋盘换位'));tap('lang:en')
assert(modal.innerHTML.includes('Settings'))
tap('pref:collect');tap('pref:motion');tap('pref:warnings');tap('close')
mode='starter';friendly=false;start()
assert.equal(layoutMode(),'compact');assert(!prefs.motion&&!prefs.warnings)
tap('home');tap('settings');tap('wipe');tap('close');assert(g)
tap('settings');tap('resetPrefs');tap('restorePrefs')
assert(g&&!english&&prefs.motion&&prefs.warnings&&!prefs.collect)
tap('wipe');tap('wipeConfirmed');assert(!g&&!localStorage.getItem(key));tap('close')
mode='easy';friendly=false;start();tile(1);next()
;[1,2,3,5].forEach(tile);scan();next()
g.marks[0]={ids:[1,2,3],num:2,hi:3}
g.marks[1]={ids:[1,3],num:0,hi:1}
g.marks[2]={ids:[1,2],num:null,hi:null}
g.marks[3]={ids:[1,2],num:0,hi:null}
g.rows[0]=3
hit(1)
assert.equal(inkText(g.marks[0]),'1–2');assert.equal(inkText(g.marks[1]),'0')
assert.equal(g.rows[0],2);assert.equal(g.marks[2].num,null)
assert.equal(g.marks[3].num,0);assert(document.querySelector('#msg').textContent.includes('矛盾'))
assert(app.innerHTML.includes('−1'));assert.equal(g.lastScan.num,3)
tap('copy');assert.equal(paint.num,2);tap('cancelink')
prefs.decrease=false;hit(2);assert.equal(g.rows[0],2);prefs.decrease=true
mode='classic';start();tile(1);next();toExec();g.rows[0]=4;hit(1);assert.equal(g.rows[0],4)
tap('copy');assert.equal(paint.num,g.lastScan.num);tap('cancelink')
setup('super')
tap('setrow0:2');tap('setcol0:1');toExec();hit(1)
assert.equal(g.cols[0],0);assert.equal(g.rows[0],1)
setup('super');tap('setrow0:2');g.marks[0]={ids:[1,2],num:2,at:1};skip()
prefs.warnings=false;toExec();hit(1);assert.equal(g.rows[0],2);assert.equal(g.marks[0].num,2)
prefs.warnings=true;setup('snap');tap('setrow0:2');tap('setcol0:1')
g.marks[0]={ids:[1,2],num:2,at:1};tap('power');tap('confirmPower')
assert.equal(g.rows[0],0);assert.equal(g.cols[0],0);assert.equal(g.marks[0].num,0);tap('ok')
setup('remedy');tile(1);tile(3);scan();next()
g.marks[0]={ids:[1,3],num:1,at:1};tap('power');tap('confirmPower')
assert.equal(g.marks[0].num,1);tap('close');tap('home');tap('settings');tap('wipe');tap('wipeConfirmed');tap('close')
tap('family:3');assert.equal(mode,'cHard')
tap('mode:cCustom');tap('custom');tap('less:0');tap('more:2');tap('brain:2');tap('setVote')
assert.deepEqual(customVote,[5,4,3,2])
tap('new');assert.deepEqual(g.council.config,customVote)
assert(validSave(g));assert.equal(live().length,16)
assert.equal(tally([1,0,0,1],2).out,0);assert(tally([1,0,0,1],2).tied)
assert.equal(tally([1,2,2,1],0).out,1)
assert.equal(tally([0,2,2,0],2).out,0)
assert.equal(tally([0,0,0]).tied,false);assert.equal(tally([0,0,0]).out,0)
mode='cKing';start();tile(1);next();toExec()
assert(!app.innerHTML.includes('data-do="kill"'));assert(!app.innerHTML.includes('data-do="pass"'))
const prior=JSON.stringify(g)
execute(false);execute(true);confirmVote();assert.equal(JSON.stringify(g),prior)
tile(2);tap('appoint');tile(1);assert.equal(g.council.delegate,1)
tap('revoke');assert(!g.council.delegate);tap('appoint');tile(3)
assert.deepEqual(g.selected,[2]);assert(validSave(g));tap('home')
`)
run=init()
run(helpers+`
tap('resume');assert.deepEqual(g.selected,[2]);assert.equal(g.council.delegate,3)
assert(!app.innerHTML.includes('狼王威胁排名'));tap('vote')
assert(g.done&&validSave(g));assert.equal(voteDay().ballots[0],2);assert.equal(voteDay().rep,3)
assert.equal(tally(voteDay().ballots,3).sums.reduce((a,b)=>a+b),34)
const voted=JSON.stringify(g);tap('vote');assert.equal(JSON.stringify(g),voted)
tap('roll');assert(modal.innerHTML.includes('×1.5'));assert(!modal.innerHTML.includes('贤者'));tap('close')
for(const change of [d=>d.ballots[1]=1,d=>d.ballots[2]=99,d=>d.rep=20,d=>d.scan.num=99,d=>d.kind=-1]){
 const clone=JSON.parse(voted);change(clone.council.days[0]);assert(!validSave(clone))
}
next();tile(live()[0]);next();toExec()
assert(!app.innerHTML.includes('data-do="appoint"'))
tap('appoint');assert(!assigning)
tap('abstain');tap('vote');assert.equal(voteDay().ballots[0],0)
next();tile(live()[0]);next();toExec()
assert(app.innerHTML.includes('data-do="appoint"'))
const c=g.council,seen=publicDays(c.days)
assert(seen.every(d=>!('ranks' in d)&&!('ratings' in d)))
const decide=()=>councilEngine.vote(live(),publicDays(c.days),g.wolves,c.config,c.roles,901)
const votes=decide()
tile(live()[0]);g.rows[0]=2;g.marks[0]={ids:[1],num:0}
assert.deepEqual(decide(),votes)
while(!g.outcome){
 assert(validSave(g));assert(g.round<=12)
 if(g.done)next()
 else if(!g.phase)tile(live()[0])
 else if(g.phase===1)toExec()
 else{tap('abstain');if(!c.abstain)tile(live()[0]);tap('vote')}
}
assert(app.innerHTML.includes('delegatePoster'))
assert(app.innerHTML.includes('角色揭晓')&&app.innerHTML.includes('狼王威胁排名'))
assert(app.innerHTML.includes('逐人投票与排行'));tap('ok')
`)
console.log('OK: settings, note privacy, changing roles, elections, delegation, ties and roll call')


data.clear();run=init()
run(`
const empty=()=>Array(17).fill(null)
const b1=empty(),b2=empty()
b1[1]=b1[2]=b1[5]=6;b1[3]=5;b2[1]=b2[2]=7;b2[3]=5
const revealed=[{victim:16,ballots:b1,expelled:6,side:'好人'},{victim:15,ballots:b2,expelled:5,side:'狼'}]
const signal=voteSignals(revealed,[1,2,3,4])
assert(signal.history[3]<0&&signal.history[1]>0&&signal.bloc[1]===signal.bloc[2]&&signal.bloc[1]>0)
assert(sageScore(4,1,.4,signal)>.4&&sageScore(4,3,.4,signal)<.4)
assert.equal(sageScore(4,1,0,signal),0);assert.equal(sageScore(4,3,1,signal),1)
const packs=possiblePacks(revealed,[1,2,3,4,7,8,9,10,11,12,13,14])
assert(packs.length&&packs.every(m=>(m&seat(5))&&!(m&maskOf([6,15,16]))))
mode='cCustom';customVote=[12,0,0,1];start();tile(1)
assert(publicCouncil()&&!hidden()&&app.innerHTML.includes('夜亡·好人'))
assert(rollTable().includes('好人')&&!rollTable().includes('贤者'))
next();g.wolves.forEach(tile);scan();next()
const w=Math.min(...g.wolves);g.rows.fill(2);g.cols.fill(2)
g.marks[0]={ids:g.wolves.slice(),num:4,at:1}
const random=Math.random;Math.random=()=>0
tile(w);confirmVote();Math.random=random
const d=voteDay()
assert.equal(d.side,'狼');assert.equal(d.expelled,w)
assert.equal(g.marks[0].num,3);assert.equal(g.rows[Math.floor((w-1)/4)],1)
assert.equal(g.cols[(w-1)%4],1);assert.equal(copyCount(g.lastScan),3)
assert(validSave(g));assert(rollTable().includes('sideTag bad')&&!rollTable().includes('贤者'))
for(const patch of [{side:'好人'},{expelled:0},{side:null}]){
 const s=JSON.parse(JSON.stringify(g));Object.assign(s.council.days[0],patch);assert(!validSave(s))
}
assert(!Object.keys(publicDays([d])[0]).some(k=>['roles','ratings','ranks','kind'].includes(k)))
next();tile(live()[0]);assert(validSave(g));tap('home')
mode='cHard';start()
const old=privateVotePresets.cHard
g.council=newCouncil(old,g.wolves);delete g.council.open;delete g.council.engine
assert(hidden());tile(1);next();live().slice(0,4).forEach(tile);scan();next()
tap('abstain');tap('vote')
assert(validSave(g)&&!voteDay().side&&!rollTable().includes('sideTag'))
`)
console.log('OK: public factions, constrained packs, independent sage analysis, note updates, private 2.4 saves')


data.clear();run=init()
run(`
const team26=[9,11,15,16],survivors=[2,4,6,7,8,9,10,11,13,14,15,16]
const roles26=[0,1,1,3,2,1,1,1,1,0,3,0,2,3,3,0,0],cfg26=[6,2,4,3]
const seats=roster(16),empty26=()=>Array(17).fill(null)
const before=empty26(),prev=empty26()
before[0]=11;before[9]=before[11]=12;before[3]=9;before[15]=4
prev[0]=9;prev[2]=11
const threeDays=[{victim:1,ballots:before,expelled:12,side:'好人',rep:0},
 {victim:3,ballots:prev,rep:0},{victim:5,scan:{ids:team26,num:4},ratings:['private'],rep:11}]
const evidence=councilFacts.view(survivors,threeDays)
assert.deepEqual(survivors.filter(i=>evidence.odds[i]===1),team26)
assert.equal(evidence.focus,9) // weighted totals tied, latest vote favors #9
assert.equal(councilFacts.focus(survivors,evidence.odds,threeDays.slice(0,1)),11)
assert.equal(councilFacts.focus(survivors.slice().reverse(),evidence.odds,[]),9)
assert(!('rep' in evidence.days[2])&&!('ratings' in evidence.days[2]))
assert(Object.isFrozen(evidence.days[0].ballots))
const partial=councilFacts.view(seats.slice(1),[{victim:1,scan:{ids:[2,3],num:1}}])
assert.equal(partial.focus,0);assert.equal(partial.own(2)[3],1)
assert.equal(councilPolicies.sage(partial,2,()=>.5).vote,3)
const tieSeats=new Set([0,.999].map(p=>councilPolicies.sage(partial,4,()=>p).vote))
assert.equal(tieSeats.size,2)
const two=councilFacts.view(seats.slice(1),[{victim:1,scan:{ids:[9,11],num:2}}])
const mixed=councilFacts.view(seats.slice(2),[{victim:1,scan:{ids:[9,11],num:2}},{victim:2,scan:{ids:[3,4],num:1}}])
assert.equal(mixed.own(3)[4],1);assert.equal(councilPolicies.sage(mixed,3,()=>.999).vote,9)
assert.equal(forecastModel.forecast(mixed,3)[0][9],1)
for(const f of [two,evidence])for(const i of f.alive.filter(j=>f.odds[j]!==1)){
 const predicted=forecastModel.forecast(f,i)
 for(let role=0;role<3;role++)assert(Math.abs(predicted[role].reduce((x,y)=>x+y)-1)<1e-10)
}
for(let seed=0;seed<1000;seed++){
 const vote=councilEngine.vote(survivors,threeDays,team26,cfg26,roles26,seed)
 for(const j of [2,6,7,8])assert.equal(vote.ballots[j],9)
 assert.equal(vote.focus,9)
 assert.equal(vote.ballots[0],null)
 assert.equal(new Set(team26.map(j=>vote.ballots[j])).size,1)
 for(const j of [2,4,6,7,8,10])assert.equal(councilPolicies.sage(two,j,()=>seed/1000).vote,9)
}
// A substitute policy with different randomness cannot alter another faction's draw.
const teamDays=[{victim:1,scan:{ids:[2,3,9,10],num:1}}]
const args26=[seats.slice(1),teamDays,team26,[6,2,4,4],roles26,987]
const original=councilEngine.vote(...args26)
const quiet=createCouncilEngine(councilFacts,{...councilPolicies,
 sage:(v,i,r)=>{r();r();return {vote:0,rating:[]}},villager:()=>0})
const swapped=quiet.vote(...args26)
for(const i of team26)assert.equal(original.ballots[i],swapped.ballots[i])
const noPack=createCouncilEngine(councilFacts,{...councilPolicies,
 wolves:{plan:(v,p,t,c,r)=>{r();r();return {targets:p.map(()=>0),kind:2,tried:0}}}})
const swappedPack=noPack.vote(...args26)
for(const i of seats.filter(j=>roles26[j]))assert.equal(swappedPack.ballots[i],original.ballots[i])
const rolesCopy=roles26.slice();[rolesCopy[2],rolesCopy[4]]=[rolesCopy[4],rolesCopy[2]]
const changed=councilEngine.vote(...args26.slice(0,4),rolesCopy,987)
for(const i of team26)assert.equal(changed.ballots[i],original.ballots[i])
const risk26=councilPolicies.wolves.exposure
const same=[2,2,2,2],split=[2,4,2,4]
const riskView={days:[{ballots:before}],odds:Array(17).fill(.25)}
assert(risk26(riskView,team26,same)>risk26(riskView,team26,split))
assert.equal(risk26(evidence,team26,same),0)
assert(risk26(riskView,team26,[2,2,4,4])>risk26(riskView,team26,split))
// Validate constrained Bayesian marginals against explicit enumeration on a toy roster.
const w=[[.2,.4,.3],[.9,.3,.1],[.1,.2,.8]]
const dist=forecastModel.posterior(w,[1,1,1])
let mass=0,firstSage=0
for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j){
 const product=w[0][i]*w[1][j]*w[2][3-i-j]
 mass+=product;if(!i)firstSage+=product
}
assert(Math.abs(firstSage/mass-dist.marginal[0][0])<1e-12)
for(const row of dist.marginal)assert.equal(forecastModel.percent(row).reduce((a,b)=>a+b),100)
for(const counts of [[6,4,2],[0,0,12],[0,12,0],[12,0,0],[1,1,10]]){
 const posterior=forecastModel.posterior(Array.from({length:12},()=>[.1,.3,.9]),counts)
 for(let i=0;i<3;i++)assert(Math.abs(posterior.marginal.reduce((a,r)=>a+r[i],0)-counts[i])<1e-8)
 const sample=posterior.sampleTypes(Math.random)
 assert.deepEqual([0,1,2].map(k=>sample.filter(x=>x===k).length),counts)
}
assert.notDeepEqual(forecastModel.player(partial,[]),forecastModel.player(partial,[{day:{ballots:[0]},odds:partial.odds}]))
for(const size of [2,3,4]){
 mode='cHard';start();tile(1);next()
 live().slice(0,size).forEach(tile);scan();assert(g.done&&validSave(g));assert.equal(voteDay().scan.ids.length,size)
 next();assert(validSave(g))
}
`)
console.log('OK: 2.6 consensus, private knowledge, replay estimates, independent policies, exact posterior and flexible scans')

// A secret election stores only totals, public eliminations and the player's own vote.
data.clear();run=init()
run(`
tap('family:3');tap('ballotMode:secret');tap('mode:cKing')
assert.deepEqual(councilConfig('cKing'),[2,3,7,4])
tap('mode:cCustom');customVote=[12,0,0,1];start()
assert(secretVote());tile(1);next()
const team=sorted(g.wolves),first=team[0]
team.forEach(tile)
tap('notes');tap('person:'+first);tap('sideTag:1');tap('roleTag:2');tap('saveTag')
assert.deepEqual(g.council.tags[first],[1,2]);assert.equal(seatTag(first).short,'狼·蠢');assert(cell(first).includes('已选'))
assert.deepEqual(sorted(g.selected),team)
tap('color:0');ids.forEach(tile);assert.equal(paint.ids.length,16)
tap('guess:1');tap('inknum:4');tap('saveink')
assert(validSave(g));assert.equal(inkText(g.marks[0]),'4?')
tap('color:1');live().slice(0,6).forEach(tile);tap('inkkind:range');tap('inknum:1');tap('inknum:2')
tap('invertInk');assert.equal(paint.ids.length,9);assert.equal(inkText(paint),'2–3');tap('cancelink')
scan();next();tap('appoint');tile(first);tile(first);tap('vote')
assert(!g.done&&g.phase===2&&g.round===1&&validSave(g))
assert.deepEqual(g.verdicts,[first]);assert.equal(inkText(g.marks[0]),'3?')
assert.equal(voteDay().polls[0].sums.reduce((a,b)=>a+b),34)
assert.equal(voteDay().rep,first);assert(!voteDay().ballots);assert(!voteDay().ratings)
assert(!JSON.stringify(publicDays(g.council.days)).match(/mine|ballots|ratings|tags|rep|roles/))
assert(!rollTable().includes('rollTable'));assert(!rollTable().includes('同票矩阵'))
tap('appoint');assert(!assigning)
const firstSave=JSON.stringify(g)
tap('end');tap('vote');assert.equal(JSON.stringify(g),firstSave)
for(const change of [
 s=>s.council.days[0].polls[0].sums[0]++,
 s=>s.council.days[0].polls[0].side='好人',
 s=>s.council.days[0].polls[0].ballots=[],
 s=>s.council.days[0].ballots=[],
 s=>s.done=true,s=>s.council.tags[first][1]=44,
 s=>s.verdicts=[],s=>s.marks[0].num=7,s=>s.marks[0].guess='bad'
]){
 const t=JSON.parse(firstSave);change(t);assert(!validSave(t))
}
tap('home');tap('ballotMode:open');assert.deepEqual(councilConfig('cKing'),[4,4,4,4])
`)
run=init()
run(`
tap('resume');assert(!secretPref&&secretVote()&&validSave(g));assert.equal(g.verdicts.length,1)
const day=voteDay(),scanBefore=day.scan
for(let i=1;i<4;i++){
 const pick=sorted(foes())[0]
 tile(pick);confirmVote()
 assert.equal(day.polls.length,i+1)
 assert.equal(day.polls[i].sums.reduce((a,b)=>a+b),2*(15-i)+3)
 assert.equal(g.round,1);assert.equal(day.scan,scanBefore)
 if(i<3)assert(validSave(g)&&!g.done)
}
assert(g.outcome==='win'&&app.innerHTML.includes('匿名投票与排行'))
assert(!app.innerHTML.includes('逐人投票')&&!app.innerHTML.includes('贤者选票'))
tap('ok')
const pairA=Array(17).fill(null),pairB=pairA.slice()
pairA[1]=pairB[1]=pairA[2]=pairB[2]=5
assert.deepEqual(agreements([{ballots:pairA},{ballots:pairB}],1,2),{count:2,both:2})
assert.deepEqual(agreements([{ballots:pairA},{ballots:pairB}],2,3),{count:0,both:0})
mode='cEasy';start();tile(1);next()
g.council.days=[{ballots:pairA},{ballots:pairB}]
tap('roll');assert(modal.innerHTML.includes('同票矩阵'));tap('person:1');tap('coalition:1')
assert(paint.guess);assert.deepEqual(paint.ids,[1,2]);tap('cancelink')
`)
data.clear();run=init()
run(`
secretPref=true;mode='cHard'
for(const cause of ['villager','abstain','tie']){
 start();tile(1);next();live().slice(0,2).forEach(tile);scan();next()
 const target=live().find(i=>!wolf(i))
 const force=(a,b=0)=>{councilEngine.vote=()=>{
  const ballots=Array(17).fill(null)
  for(const i of live())ballots[i]=i===a?0:a
  if(b){
   const rest=live().filter(i=>i!==a&&i!==b)
   ballots[a]=b;ballots[b]=a
   rest.forEach((i,k)=>ballots[i]=k<6?a:k<12?b:0)
  }
  return {ballots}
 }}
 const wolfSeat=foes()[0];force(wolfSeat);tile(wolfSeat);confirmVote()
 assert(!g.done&&validSave(g))
 const two=live().filter(i=>i!==target)
 if(cause==='tie'){
  tap('appoint');assert(!assigning)
  force(target,two[0])
  // Fourteen voters plus a single 1.5 vote allow an integer tie above the player's abstention.
  tap('abstain')
 }else if(cause==='abstain'){force(0);tap('abstain')}
 else{force(target);tile(target)}
 confirmVote()
 const result=rankTotals(voteDay().polls[1].sums)
 assert.equal(result.tied,cause==='tie')
 assert.equal(result.out,cause==='villager'?target:0)
 assert(g.done&&validSave(g));next();assert(g.round===2&&g.phase===0&&validSave(g))
}
`)
console.log('OK: anonymous totals, chained wins, stop conditions, resume, delegate expiry and private notes')

data.clear();run=init()
run(`let seed=823;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(mode of Object.keys(modes))for(friendly of [true,false])for(let t=0;t<250;t++){
 testPref=t%2?'single':'pool';start()
 for(let i=0;!g.outcome;i++){
  assert(i<140,JSON.stringify(g));assert(validSave(g),JSON.stringify(g))
  if(current().level&&g.phase===1&&i%4===0){
   assert(publicStates(g.x.events).includes(maskOf(foes())))
   assert(new Set(g.x.swaps.map(e=>e.slot)).size===g.x.swaps.length)
  }
  if(powers[mode]&&!skillBlock()&&t%4!==0){
   if(singleTest()||mode==='vaccine'){
    skillPick=live().filter(n=>doseCount(n)<2).slice(0,batchLimit())
   }
   usePower();if(modal.open)tap('close');if(g.outcome)break
   assert(validSave(g),JSON.stringify(g))
  }
  if(g.done)next()
  else if(!g.phase){
   tile(live()[0]);if(!g.friendly)assert(!g.night.some(wolf))
   if(current().one)assert.equal(g.night.length,1)
  }else if(g.phase===1){
   const size=Math.min(live().length,current().min+t%(current().max-current().min+1))
   live().slice(0,size).forEach(tile);scan();assert(g.done)
   if(canLock()&&t%3===1){zoneDraft=[1,2,3,4];setZone()}
   if(t%25===0){copyScan();if(paint)savePaint()}
  }else if(isCouncil()){
   if(t%2===0){tap('appoint');if(assigning)tile(sample(live()))}
   if(t%3)tile(sample(live()));else tap('abstain')
   tap('vote');assert(g.done)
  }else if(t%3===0&&!mandatory())execute(true)
  else{if(canPurge()&&t%2)activatePurge();tile(t%3===1?live().find(wolf):sample(live()));execute(false)}
 }
 assert(g.outcome==='win'?live().every(i=>!wolf(i)):live().every(wolf));tap('ok')
}`)
console.log('OK: migration, modes, scans, marks, saves, endings and 11500 simulated games')
