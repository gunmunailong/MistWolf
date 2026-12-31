// Alpha's forecast. Learns only from completed public ballots. Does not call any live policy.
function makeForecast(facts){
 const {view,voteBest,sageScore}=facts
 const zero=()=>Array(17).fill(0)
 function add(row,seats,weight){
  if(seats.length)for(const j of seats)row[j]+=weight/seats.length
 }
 function draw(row,random){
  let x=random(),last=0
  for(let j=0;j<row.length;j++)if(row[j]>0){
   last=j
   if((x-=row[j])<0)return j
  }
  return last
 }
 function forecast(v,i){
  const other=v.alive.filter(j=>j!==i),p=v.odds
  const sage=zero(),fool=zero(),troll=zero()
  if(v.focus){
   sage[v.focus]=1
   const groups=[other.filter(j=>p[j]===1),other.filter(j=>p[j]>0&&p[j]<1),other.filter(j=>p[j]===0),[0]]
   if(!groups[1].length)groups[0]=[v.focus]
   function mix(row,weights){
    const total=weights.reduce((s,w,k)=>s+(groups[k].length?w:0),0)
    groups.forEach((group,k)=>add(row,group,weights[k]/total))
   }
   mix(fool,[60,30,0,10]);mix(troll,[25,30,30,15])
  }else{
   const own=v.own(i),score=j=>sageScore(i,j,own[j],v.signals)
   const likely=voteBest(other,score)
   add(sage,score(likely[0])>=.35?likely:[0],1)
   fool[0]=troll[0]=.10
   add(fool,other,.90);add(troll,voteBest(other,j=>-p[j]),.90)
  }
  return [sage,fool,troll]
 }
 // Cache only forecasts reconstructed from the prefix visible before that ballot.
 // Serialized keys include all facts used; no team, future result or private field.
 const cache=new Map()
 function historical(days){
  const prior=[],alive=Array.from({length:16},(_,k)=>k+1),rows=[]
  for(const day of days){
   if(!day.ballots)continue
   alive.splice(alive.indexOf(day.victim),1)
   const visible=prior.concat({victim:day.victim,scan:day.scan})
   const key=JSON.stringify(visible)
   let cached=cache.get(key)
   if(!cached){
    const context=view(alive,visible)
    const scores={}
    for(const i of alive)if(context.odds[i]!==1)scores[i]=forecast(context,i)
    cached={scores,odds:context.odds,focus:context.focus}
    if(cache.size>=48)cache.delete(cache.keys().next().value)
    cache.set(key,cached)
   }
   rows.push({day,...cached})
   if(day.expelled)alive.splice(alive.indexOf(day.expelled),1)
   prior.push(day)
  }
  return rows
 }
 // Exact posterior over assignments under the forecast likelihoods. State is the
 // remaining number of each role, including dead seats. Work is polynomial for 3 roles.
 function posterior(weights,counts){
  if(counts.reduce((x,y)=>x+y,0)!==weights.length)throw Error('Wrong roster size')
  const levels=Array.from({length:weights.length+1},()=>new Map())
  function step(k,left){
   const key=left[0]*16+left[1]
   const cached=levels[k].get(key)
   if(cached)return cached
   const node={z:0,paths:[],mass:0}
   levels[k].set(key,node)
   if(k===weights.length){node.z=1;return node}
   for(let type=0;type<3;type++)if(left[type]){
    const next=left.slice();next[type]--
    const child=step(k+1,next),weight=weights[k][type]*child.z
    node.paths.push({type,child,weight});node.z+=weight
   }
   return node
  }
  const root=step(0,counts)
  if(!(root.z>0))throw Error('Impossible type constraints')
  root.mass=1
  const marginal=weights.map(()=>[0,0,0])
  for(let k=0;k<weights.length;k++)for(const node of levels[k].values())for(const path of node.paths){
   path.p=path.weight/node.z
   const mass=node.mass*path.p
   marginal[k][path.type]+=mass;path.child.mass+=mass
  }
  function sampleTypes(random){
   let node=root
   return weights.map(()=>{
    let x=random(),pick=node.paths[node.paths.length-1]
    for(const path of node.paths)if((x-=path.p)<0){pick=path;break}
    node=pick.child
    return pick.type
   })
  }
  return {marginal,sampleTypes}
 }
 function percent(prob){
  const pct=prob.map(v=>v*100),out=pct.map(Math.floor)
  const order=[0,1,2].sort((a,b)=>(pct[b]-out[b])-(pct[a]-out[a]))
  const missing=100-out[0]-out[1]-out[2]
  for(let k=0;k<missing;k++)out[order[k]]++
  return out
 }
 function estimate(v,team,counts){
  const history=historical(v.days)
  const civilians=Array.from({length:16},(_,k)=>k+1).filter(i=>!team.includes(i))
  const weights=civilians.map(i=>{
   const w=[1,1,1]
   for(const {day,scores} of history){
    const vote=day.ballots[i]
    if(vote==null)continue
    // Mild smoothing keeps a surprise vote from ruling out a role forever.
    for(let k=0;k<3;k++)w[k]*=.97*scores[i][k][vote]+.03/16
   }
   return w
  })
  const model=posterior(weights,counts)
  const ranks=[]
  civilians.forEach((id,k)=>{
   if(!v.alive.includes(id))return
   const p=model.marginal[k],boost=history.filter(h=>h.day.rep===id).length
   const score=Math.round(65*p[0]+20*(1-v.odds[id])+Math.min(15,boost*8)-18*p[2])
   ranks.push({id,score,guess:percent(p)})
  })
  ranks.sort((a,b)=>b.score-a.score)
  return {ranks,civilians,sampleTypes:model.sampleTypes,history}
 }
 // Estimate the player's tendency to abstain, follow evidence and repeat a vote.
 function player(v,history){
  const row=zero(),n=history.length
  let passes=0,matched=0,repeat=0,previous=0
  for(const h of history){
   const j=h.day.ballots[0]
   if(!j)passes++
   else{
    if(h.odds[j]===Math.max(...h.odds))matched++
    if(previous===j)repeat++
   }
   previous=j
  }
  const best=voteBest(v.alive,i=>v.odds[i])
  const pass=(passes+(v.odds[best[0]]<.35?2.6:.2))/(n+3)
  const stick=previous&&v.alive.includes(previous)&&v.odds[previous]>0?repeat/(n+3):0
  const follow=(matched+3)/(n-passes+4)
  row[0]=pass;row[previous]+=(1-pass)*stick
  const rest=(1-pass)*(1-stick)
  add(row,v.focus?[v.focus]:best,rest*follow)
  add(row,v.alive,rest*(1-follow))
  return row
 }
 return {draw,estimate,forecast,player,posterior,percent}
}
