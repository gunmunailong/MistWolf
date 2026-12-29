const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync(__dirname+'/index.html','utf8'),js=html.split('<script>')[1].split('</script>')[0]
let data=new Map()
function boot(){
 const dom=()=>({style:{},innerHTML:'',addEventListener(k,fn){this[k]=fn},showModal(){this.open=true},close(){this.open=false}})
 const views={'#app':dom(),'#modal':dom(),'#msg':dom()}
 const ctx=vm.createContext({assert,document:{...dom(),querySelector:k=>views[k]},window:{scrollTo(){}},localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},setTimeout(){},clearTimeout(){}})
 return code=>vm.runInContext(code,ctx)
}
function init(){const run=boot();run(js+'\nconst tap=k=>document.click({target:{closest:()=>({dataset:{do:k}})}});');return run}
let run=init()
run(`start();tap('home');tap('nightopts');tap('friendly:0');assert(!friendly&&g.friendly);assert.equal(sample([]),null)`)
run=init()
run(`assert(!friendly&&g.friendly);assert(app.innerHTML.includes('该存档 · 可误杀同伴'));tap('resume')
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
run(`for(mode of [3,4])for(friendly of [true,false])for(let t=0;t<250;t++){
 start()
 for(let i=0;!g.outcome;i++){
 assert(i<85);assert(validSave(g),JSON.stringify(g))
 if(g.done)next()
 else if(!g.phase){tile(live()[0]);if(!friendly)assert(!g.night.some(wolf))}
 else if(g.phase===1){live().slice(0,4).forEach(tile);scan()}
 else if(t%3===0)execute(true)
 else{tile(t%3===1?live().find(wolf):sample(live()));execute(false)}
 }
 assert(g.outcome==='win'?live().every(i=>!wolf(i)):live().every(wolf));tap('ok')
}`)
console.log('OK: saves, preferences, selection, result screen and 1000 rounds of whole-game testing')
