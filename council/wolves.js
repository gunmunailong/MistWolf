function makeWolves(facts,model){
 const {voteBest}=facts
 const choose=(a,r)=>a.length?a[Math.floor(r()*a.length)]:0
 const best=(a,score,r)=>choose(voteBest(a,score),r)
 function attack(v,pack,team,config,random){
  const level=config[3],good=v.alive.filter(i=>!pack.includes(i))
  if(level===1||!v.days.length)return {victim:choose(good,random),ranks:[]}
  if(level===4){
   const {ranks}=model.estimate(v,team,config.slice(0,3))
   return {victim:best(ranks,r=>r.score,random).id,ranks}
  }
  const last=v.days[v.days.length-1].scan
  // Tacticians notice who has repeatedly voted against the pack, without
  // access to their roles. Lower priority for publicly obvious votes.
  const value=i=>{
   let danger=0
   if(level===3)for(const d of v.days){
    if(d.rep===i)danger+=.14
    if(d.ballots&&team.includes(d.ballots[i]))danger+=.52
   }
   return danger-v.odds[i]+(last?.ids.includes(i) ? .05 : 0)
  }
  return {victim:best(good,value,random),ranks:[]}
 }
 // A pair repeats a visible alliance only if both vote together again.
 function exposure(v,pack,targets){
  if(pack.length<2||v.days.some(d=>d.polls))return 0
  const history=v.days.filter(d=>d.ballots).slice(-3)
  let cost=0
  for(let k=0;k<pack.length;k++)for(let j=0;j<k;j++){
   if(targets[j]!==targets[k])continue
   const a=pack[j],b=pack[k]
   if(v.odds[a]===1&&v.odds[b]===1)continue
   let repeated=0
   for(const d of history)if(d.ballots[a]===d.ballots[b])repeated+=d.ballots[a]?1:.35
   cost+=(.12+repeated*.38)*(targets[j]?1:.35)
  }
  return cost*2/(pack.length*(pack.length-1))
 }
 function options(v,pack,good,random){
  const opts=[],n=pack.length
  const add=(kind,targets)=>opts.push({kind,targets,risk:exposure(v,pack,targets)})
  const bloc=best(good,j=>v.odds[j],random)
  const order=good.slice().sort((a,b)=>v.odds[b]-v.odds[a])
  for(const j of good)add(1,pack.map(()=>j))
  add(2,pack.map(()=>0))
  if(n>1&&pack.some(i=>v.odds[i]!==1)){
   for(let k=0;k<n;k++){
    const alt=best(good.filter(i=>i!==bloc),i=>v.odds[i],random)
    add(3,pack.map((_,j)=>j===k?alt:bloc))
    add(3,pack.map((_,j)=>j===k?0:bloc))
    if(n===4)add(3,pack.map((_,j)=>(k+j)%4<2?bloc:alt))
    if(order.length>=3)add(3,pack.map((_,j)=>order[(j+k)%Math.min(order.length,n)]))
   }
   const suspect=best(pack,i=>v.odds[i],random)
   if(v.odds[suspect]>=.55)add(4,pack.map(i=>i===suspect?bloc:suspect))
  }
  return opts
 }
 // Sample the non-wolf votes once per world. All candidate plans face the same
 // 48 worlds. Double units preserve the player's half vote; delegate is still private.
 function alpha(v,pack,team,config,opts,random){
  const {ranks,civilians,sampleTypes,history}=model.estimate(v,team,config.slice(0,3))
  const beliefs=civilians.map(i=>v.alive.includes(i)?model.forecast(v,i):null)
  const player=model.player(v,history),worlds=[]
  const scores=Array(17).fill(0)
  for(const r of ranks)scores[r.id]=2+r.score/50
  for(const i of pack)scores[i]=-4
  for(let k=0;k<48;k++){
   const types=sampleTypes(random),points=new Int16Array(17)
   points[model.draw(player,random)]=3
   for(let j=0;j<civilians.length;j++)if(beliefs[j])points[model.draw(beliefs[j][types[j]],random)]+=2
   worlds.push(points)
  }
  const exposed=pack.every(i=>v.odds[i]===1)
  for(const p of opts){
   let total=0
   const extra=new Int16Array(17)
   for(const j of p.targets)extra[j]+=2
   for(const points of worlds){
    let top=0,winner=0
    for(let i=0;i<=16;i++){
     const val=points[i]+extra[i]
     if(val>top){top=val;winner=i}else if(val===top)winner=0
    }
    total+=!winner?1:p.kind===4&&pack.includes(winner)?-2.6:scores[winner]
   }
   const penalty=exposed?0:v.focus ? .76 : 4
   p.value=total/48-p.risk*penalty
  }
  return best(opts,p=>p.value,random)
 }
 function plan(v,pack,team,config,random){
  const level=config[3],good=v.alive.filter(i=>!pack.includes(i))
  if(level<3){
   const previous=v.days.filter(d=>d.ballots).slice(-1)[0]
   const targets=pack.map(i=>{
    const available=level===2?good:v.alive.filter(j=>j!==i)
    if(random()<.10)return 0
    if(level===2&&random()<.35){
     const last=previous?.ballots[0]
     if(last&&available.includes(last))return last
     return best(available,j=>v.odds[j],random)
    }
    return choose(available,random)
   })
   return {kind:0,targets,tried:0}
  }
  const opts=options(v,pack,good,random)
  let selected
  if(level===4)selected=alpha(v,pack,team,config,opts,random)
  else{
   const allKnown=pack.every(i=>v.odds[i]===1)
   const control=pack.length>good.length+1.5
   const pressure=allKnown||control
   const preferred=best(good,i=>v.odds[i],random)
   const evidence=v.odds[preferred]
   for(const p of opts){
    const counts=Array(17).fill(0)
    for(const j of p.targets)counts[j]++
    const strength=Math.max(...counts.slice(1))/pack.length
    const plausibility=p.targets.reduce((s,j)=>s+v.odds[j],0)/pack.length
    p.value=pressure?(p.kind===1?1+v.odds[p.targets[0]]:-1):
     .52*strength+.62*plausibility-.88*p.risk+random()*.38
    if(!pressure&&p.kind===2&&evidence<.15)p.value+=.52
    if(!pressure&&p.kind===4)p.value-=.25
   }
   selected=best(opts,p=>p.value,random)
  }
  return {kind:selected.kind,targets:selected.targets,tried:opts.length}
 }
 return {attack,plan,exposure}
}
