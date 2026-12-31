// A sage knows its own seat and the public record, never the other sages.
function makeSage({voteBest,sageScore}){
 return function decide(view,i,random){
  const {focus,alive,signals}=view,own=view.own(i)
  const score=j=>sageScore(i,j,own[j],signals)
  const options=focus?[focus]:voteBest(alive.filter(j=>i!==j),score)
  const target=options[Math.floor(random()*options.length)],value=score(target)
  return {vote:value>=.35?target:0,rating:[i,target,Math.round(value*100),
   Math.round(own[target]*100),Math.round(signals.history[target]*100),Math.round(signals.bloc[target]*100)]}
 }
}
