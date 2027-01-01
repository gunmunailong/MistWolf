// Public facts only. No references to the match, actual factions or pending ballots.
function makeCouncilFacts({possiblePacks,seatOdds,voteSignals,sageScore,voteBest,tally}){
 const freeze=Object.freeze
 function snapshot(days){
  return freeze(days.map(({victim,scan,ballots,rep,expelled,side,polls})=>freeze({
   victim,scan:scan&&freeze({ids:freeze(scan.ids.slice()),num:scan.num,at:scan.at}),
   ...(polls?{polls:freeze(polls.map(p=>freeze({sums:freeze(p.sums.slice()),expelled:p.expelled,side:p.side})))}:{}),
   ...(ballots?{ballots:freeze(ballots.slice()),rep,expelled,side}:{})
  })))
 }
 // Rank mathematically certain wolves by weighted historical total, latest tally, then seat.
 function historyRank(active,days){
  const total=Array(17).fill(0)
  let last=total
  for(const day of days)for(const d of day.polls||[day])if(d.ballots||d.sums){
   last=d.sums||tally(d.ballots,d.rep).sums
   for(const i of active)total[i]+=last[i]
  }
  return active.map(id=>({id,total:total[id]/2,last:last[id]/2}))
   .sort((a,b)=>b.total-a.total||b.last-a.last||a.id-b.id)
 }
 function focus(alive,odds,days){
  const sure=alive.filter(i=>odds[i]===1)
  if(sure.length<2)return sure[0]||0
  return historyRank(sure,days)[0].id
 }
 function view(living,history){
  const days=snapshot(history),alive=freeze(living.slice()),pool=possiblePacks(days,alive)
  if(!pool.length)throw Error('Contradictory council evidence')
  const odds=freeze(seatOdds(pool,alive)),signals=voteSignals(days,alive)
  freeze(signals.history);freeze(signals.bloc);freeze(signals)
  // A conditional calculation is possible for any hypothetical villager.
  const conditional=new Map()
  function own(i){
   if(!conditional.has(i))conditional.set(i,freeze(seatOdds(pool,alive,i)))
   return conditional.get(i)
  }
  return freeze({days,alive,odds,signals,own,focus:focus(alive,odds,days)})
 }
 return freeze({view,focus,historyRank,voteBest,sageScore,tally})
}
