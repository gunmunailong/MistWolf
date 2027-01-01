// node balance.cjs [games per preset] [cEasy|cNormal|cHard|cExpert|cKing|all] [style|all] [open|secret]
// The observer sees public evidence only. Private state is read after voting for metrics.
const fs=require('node:fs'),vm=require('node:vm')
const js=fs.readFileSync(__dirname+'/index.html','utf8').split('<script>')[1].split('</script>')[0]
const root={addEventListener(){},querySelector(){return {addEventListener(){}}}}
const n=Number(process.argv[2]||500),only=process.argv[3]||'all',style=process.argv[4]||'standard'
const format=process.argv[5]||'open'
if(!['open','secret'].includes(format))throw Error('Invalid ballot mode')
const styles=['standard','bold','careful','random']
if(!Number.isInteger(n)||n<1||!['all',...styles].includes(style))throw Error('Invalid parameters')
vm.runInNewContext(js+`
render=()=>{}
secretPref=format==='secret'
if(only!=='all'&&!votePresets[only])throw Error('Unknown preset')
let seed=82404,metrics,times
const measure=fn=>(...args)=>{
 const start=performance.now(),r=fn(...args)
 times.push(performance.now()-start)
 return r
}
councilEngine.vote=measure(councilEngine.vote)
councilEngine.night=measure(councilEngine.night)
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function record(name,ok){
 const m=metrics[name]??={attempts:0,hits:0};m.attempts++;if(ok)m.hits++
}
function query(living,pool,random){
 let low=Infinity,best=[]
 for(let j=0;j<(random?1:12);j++){
  const choices=living.slice(),q=[],hist=[0,0,0,0,0],size=Math.min(living.length,2+(random?Math.floor(Math.random()*3):j%3))
  while(q.length<size)q.push(choices.splice(Math.floor(Math.random()*choices.length),1)[0])
  const mask=maskOf(q)
  for(const m of pool)hist[bits16(m&mask)]++
  const score=hist.reduce((s,k)=>s+k*k,0)
  if(score<low){low=score;best=q}
 }
 return best
}
function observer(style){
 const living=live(),days=publicDays(g.council.days)
 let pool=possiblePacks(days,living)
 if(!pool.length)throw Error('Inconsistent evidence')
 if(g.phase===1){
  query(living,pool,style==='random').forEach(tile);scan();next()
  pool=possiblePacks(publicDays(g.council.days),living)
 }
 const odds=seatOdds(pool,living),top=voteBest(living,i=>odds[i])
 const certain=living.filter(i=>odds[i]===1)
 const focus=councilFacts.focus(living,odds,days)
 const prior=days.filter(d=>d.ballots).slice(-2)
 const suspicion=i=>odds[i]+(odds[i]>0&&odds[i]<1&&prior.length===2&&
  living.filter(j=>prior.every(d=>d.ballots[i]&&d.ballots[j]===d.ballots[i])).length>=3 ? .15 : 0)
 if(g.round%2&&!voteDay().polls?.length)g.council.delegate=style==='random'?sample(living):sample(voteBest(living,i=>-odds[i]))
 const target=style==='random'?sample(living):focus||sample(voteBest(living,style==='standard'?suspicion:i=>odds[i]))
 if(style==='careful'&&odds[target]<.7||style==='standard'&&suspicion(target)<.35)g.council.abstain=true
 else tile(target)
 const passed=g.council.abstain
 confirmVote()
 const d=voteDay(),out=secretPref?d.polls.at(-1).expelled:g.verdicts[0],pack=living.filter(wolf)
 if(!passed&&wolf(target)){
  record('all',target===out)
  if(g.round===1)record('firstDay',target===out)
  record(!top.includes(target)?'belowTop':top.length===1?'uniqueTop':'tiedTop',target===out)
 }
 if(certain.length>=2){
  const sages=living.filter(i=>g.council.roles[i]===1)
  if(!secretPref&&sages.length>=2)record('consensus',sages.every(i=>d.ballots[i]===focus))
  record('multiWolfOut',!!out&&wolf(out))
  record('multiMistake',!!out&&!wolf(out))
 }
 if(pack.length>=2&&prior.length){
  const bloc=b=>b[pack[0]]&&pack.every(i=>b[i]===b[pack[0]])
  const repeated=bloc(d.ballots)&&bloc(prior[prior.length-1].ballots)
  record('repeatBloc',repeated)
  if(!certain.length)record('repeatHidden',repeated)
 }
 if(!secretPref)for(const r of d.ranks)record('guess',r.guess.indexOf(Math.max(...r.guess))+1===g.council.roles[r.id])
 return {allKnown:certain.length===pack.length,allFour:certain.length===4,out}
}
for(const player of styles)for(const id of Object.keys(votePresets)){
 if(style!=='all'&&style!==player||only!=='all'&&only!==id)continue
 metrics={};times=[]
 let wins=0,days=0,skips=0,votes=0,first=0
 const strategies=[0,0,0,0,0]
 for(let t=0;t<N;t++){
  seed=(82404+Math.imul(t,2654435761))>>>0
  mode=id;start()
  let known=false,four=false,early=false
  while(!g.outcome){
   if(g.round>12)throw Error('Invalid round')
   tile(live()[0]);days++
   if(g.outcome)break
   next();if(g.done)next()
   do{
    const info=observer(player);votes++
    known||=info.allKnown;four||=info.allFour;early||=info.allFour&&g.round<=3
    if(!g.done&&(!secretPref||!info.out||!wolf(info.out)))throw Error('Ballot failed')
    if(!info.out)skips++
    if(g.round===1&&info.out&&!wolf(info.out))first++
    if(!secretPref)strategies[voteDay().kind]++
   }while(!g.done&&!g.outcome)
   if(secretPref)record('chain',voteDay().polls.length>1)
   next()
  }
  const won=g.outcome==='win'
  if(known)record('allRemainingKnownWin',won)
  if(four)record('fourKnownWin',won)
  if(early)record('earlyFourWin',won)
  if(won)wins++
 }
 for(const m of Object.values(metrics))m.pct=+(m.hits*100/m.attempts).toFixed(1)
 times.sort((a,b)=>a-b)
 console.log(JSON.stringify({id,player,format,N,wins,winPct:+(100*wins/N).toFixed(1),days:+(days/N).toFixed(2),
  passPct:+(100*skips/votes).toFixed(1),firstMistakePct:+(100*first/N).toFixed(1),strategies:secretPref?undefined:strategies,
  p95ms:+times[Math.floor(times.length*.95)].toFixed(2),metrics}))
}
`,{N:n,only,format,style,styles,performance,document:root,localStorage:{getItem(){return null}},window:{scrollTo(){}},console})
