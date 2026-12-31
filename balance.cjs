// Run "node balance.cjs 1000" for 1000 deterministic games per preset.
// The simulated player only uses public scans, night deaths, voting history and living seats.
const fs=require('node:fs'),vm=require('node:vm')
const js=fs.readFileSync(__dirname+'/index.html','utf8').split('<script>')[1].split('</script>')[0]
const root={addEventListener(){},querySelector(){return {addEventListener(){}}}}
const n=Number(process.argv[2]||500)
if(!Number.isInteger(n)||n<1)throw Error('Expected number of games')
vm.runInNewContext(js+`
render=()=>{}
let seed=82404
let metrics
function record(name,ok){const m=metrics[name]??={attempts:0,removed:0};m.attempts++;if(ok)m.removed++}
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function observer(){
 const living=live(),days=publicDays(g.council.days)
 let pool=possiblePacks(days,living)
 if(!pool.length)throw Error('No consistent wolf placement')
 if(g.phase===1){
  let low=Infinity,query=[]
  for(let j=0;j<12;j++){
   const choices=living.slice(),q=[],hist=[0,0,0,0,0]
   while(q.length<4)q.push(choices.splice(Math.floor(Math.random()*choices.length),1)[0])
   const mask=maskOf(q)
   for(const m of pool)hist[bits16(m&mask)]++
   const score=hist.reduce((s,k)=>s+k*k,0)
   if(score<low){low=score;query=q}
  }
  query.forEach(tile);scan();next()
  pool=possiblePacks(publicDays(g.council.days),living)
 }
 const odds=seatOdds(pool,living)
 const votes=days.filter(d=>d.ballots).slice(-2)
 const suspicion=i=>odds[i]+(odds[i]>0&&odds[i]<1&&votes.length===2&&
  living.filter(j=>votes.every(d=>d.ballots[i]&&d.ballots[j]===d.ballots[i])).length>=3 ? .15 : 0)
 if(g.round%2)g.council.delegate=sample(voteBest(living,i=>-odds[i]))
 const target=sample(voteBest(living,suspicion))
 if(suspicion(target)<.35)g.council.abstain=true
 else tile(target)
 const hit=!g.council.abstain&&wolf(target),top=voteBest(living,i=>odds[i])
 confirmVote()
 if(hit){
  const out=g.verdicts[0],ok=target===out
  record('all',ok)
  if(g.round===1)record('firstDay',ok)
  record(!top.includes(target)?'belowTop':top.length===1?'uniqueTop':'tiedTop',ok)
 }
}
for(const id of Object.keys(votePresets)){
 if(only&&only!==id)continue
 seed=82404
 metrics={}
 let wins=0,days=0,skips=0,votes=0,first=0
 const strategies=[0,0,0,0,0]
 for(let t=0;t<N;t++){
  mode=id;start()
  while(!g.outcome){
   if(g.round>12)throw Error('Invalid round')
   tile(live()[0]);days++
   if(g.outcome)break
   next();if(g.done)next()
   observer();votes++
   if(!g.done)throw Error('Ballot failed')
   if(!g.verdicts.length)skips++
   if(g.round===1&&g.verdicts.length&&!wolf(g.verdicts[0]))first++
   strategies[voteDay().kind]++
   next()
  }
  if(g.outcome==='win')wins++
 }
 console.log(JSON.stringify({id,N,wins,winPct:+(wins*100/N).toFixed(1),days:+(days/N).toFixed(2),passPct:+(100*skips/votes).toFixed(1),firstMistakePct:+(100*first/N).toFixed(1),strategies,metrics}))
}
`,{N:n,only:process.argv[3],document:root,localStorage:{getItem(){return null}},window:{scrollTo(){}},console})
