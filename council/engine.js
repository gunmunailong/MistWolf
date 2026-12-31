// The referee alone routes private input. Independent random streams make policy
// substitutions local: extra samples in the wolf planner cannot change a sage's coin toss.
function createCouncilEngine(facts,policies){
 const stream=(seed,id)=>{
  let state=(seed^Math.imul(0x9e3779b9,id+1))>>>0
  return ()=>{
   state=(state+0x6d2b79f5)|0
   let x=Math.imul(state^state>>>15,1|state)
   x^=x+Math.imul(x^x>>>7,61|x)
   return ((x^x>>>14)>>>0)/4294967296
  }
 }
 const seed=()=>Math.floor(Math.random()*4294967296)
 function wolfInputs(v,team,cfg,s){
  return [v,Object.freeze(v.alive.filter(i=>team.includes(i))),Object.freeze(team.slice()),Object.freeze(cfg.slice()),stream(s,0)]
 }
 function night(alive,days,team,config,s=seed()){
  return policies.wolves.attack(...wolfInputs(facts.view(alive,days),team,config,s))
 }
 function vote(alive,days,team,config,roles,s=seed()){
  const v=facts.view(alive,days)
  const args=wolfInputs(v,team,config,s),pack=args[1]
  const plan=policies.wolves.plan(...args)
  const ballots=Array(17).fill(null),ratings=[]
  for(const i of alive){
   const k=pack.indexOf(i)
   if(k>=0)ballots[i]=plan.targets[k]
   else if(roles[i]===1){
    const choice=policies.sage(v,i,stream(s,i))
    ballots[i]=choice.vote;ratings.push(choice.rating)
   }else ballots[i]=policies.villager(v,i,roles[i]===3,stream(s,i))
   if(ballots[i]!==0&&(i===ballots[i]||!alive.includes(ballots[i])))throw Error('Invalid policy vote')
  }
  return {ballots,ratings,kind:plan.kind,tried:plan.tried,focus:v.focus}
 }
 return {night,vote}
}
const councilFacts=makeCouncilFacts({possiblePacks,seatOdds,voteSignals,sageScore,voteBest,tally})
const forecastModel=makeForecast(councilFacts)
const councilPolicies={sage:makeSage(councilFacts),villager:makeVillagers(councilFacts),wolves:makeWolves(councilFacts,forecastModel)}
const councilEngine=createCouncilEngine(councilFacts,councilPolicies)
