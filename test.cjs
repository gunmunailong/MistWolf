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
 next();tile(live().find(wolf));execute(false);assert(!g.done)
 tile(live().find(i=>!wolf(i)));execute(false);assert(g.done)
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
for(const w of [1,2,3,4]){if(w>1)tile(w);tap('kill')}
assert.equal(g.outcome,'win');tap('ok')
start();g.wolves=[1,2,3,4];for(let i=2;i<=11;i++)g.dead[i]=wolf(i)?'狼':'夜'
g.dead[11]='';tile(1);next();assert(g.done&&g.phase===1&&validSave(g));next();tap('pass');next()
tile(1);assert.equal(g.outcome,'lose');tap('ok')`)
run=init()
run(`let seed=823;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(mode of Object.keys(modes))for(friendly of [true,false])for(let t=0;t<250;t++){
 start()
 for(let i=0;!g.outcome;i++){
  assert(i<85);assert(validSave(g),JSON.stringify(g))
  if(g.done)next()
  else if(!g.phase){
   tile(live()[0]);if(!friendly)assert(!g.night.some(wolf))
   if(current().one)assert.equal(g.night.length,1)
  }else if(g.phase===1){
   const size=Math.min(live().length,current().min+t%(current().max-current().min+1))
   live().slice(0,size).forEach(tile);scan();assert(g.done)
  }else if(t%3===0)execute(true)
  else{tile(t%3===1?live().find(wolf):sample(live()));execute(false)}
 }
 assert(g.outcome==='win'?live().every(i=>!wolf(i)):live().every(wolf));tap('ok')
}`)
console.log('OK: migration, modes, scans, marks, saves, endings and 2500 simulated games')
