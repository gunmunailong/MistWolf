// Only remove the weight of empty groups. Each remaining category keeps its relative weight.
function makeVillagers({voteBest}){
 return function decide({alive,odds,focus},i,disruptor,random){
  const other=alive.filter(j=>j!==i),pick=a=>a[Math.floor(random()*a.length)]
  if(!focus)return random()<.1?0:pick(disruptor?voteBest(other,j=>-odds[j]):other)
  const groups=[other.filter(j=>odds[j]===1),other.filter(j=>odds[j]>0&&odds[j]<1),
   other.filter(j=>odds[j]===0),[0]]
  // When every seat is public, even random voters can follow the common target.
  if(!groups[1].length)groups[0]=[focus]
  const weights=(disruptor?[25,30,30,15]:[60,30,0,10]).map((w,k)=>groups[k].length?w:0)
  let draw=random()*weights.reduce((sum,x)=>sum+x,0)
  for(let k=0;k<4;k++)if((draw-=weights[k])<0)return pick(groups[k])
  return 0
 }
}
