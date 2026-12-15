// Standard normal CDF via the integral of the normal density.
function cdf(z){
  if(Math.abs(z)>8) return z>0?1:0
  let term=z,sum=z
  for(let i=3;i<240;i+=2){
    term*=z*z/i
    sum+=term
    if(Math.abs(term)<1e-16)break
  }
  return Math.min(1,Math.max(0,.5+sum*Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)))
}
export const base={fee:.1,vol:.6,tax:.4,distress:50}
export function value(face,{fee,vol,tax,distress},protectedDeal=true){
  const df=Math.exp(-.05)
  const lower=protectedDeal?Math.max(fee*face/(1+fee),face-distress/fee):face
  const z=(x,drift=.05)=>(Math.log(x/100)-drift)/vol+vol/2
  // Discounted asset value and probability below each threshold.
  const prob=x=>cdf(z(x))
  const assets=x=>100*cdf(z(x)-vol)
  const p=prob(face),h=prob(lower),cap=Math.min(lower,distress)
  const fair=protectedDeal?Math.max(0,df*face*(p-h)-assets(face)+assets(lower)):0
  const loss=assets(cap)+distress*df*(h-prob(cap))
  const surplus=100-assets(face)-face*df*(1-p)
  const taxes=tax*surplus, equity=(1-tax)*surplus
  const premium=(1+fee)*fair
  const owner=100-loss-taxes-fee*fair
  return {face,lower,owner,taxes,loss,equity,premium,feeCost:fee*fair,debt:owner+premium-equity,
    defaultRisk:cdf(z(lower,.1)),trigger:cdf(z(face,.1))-cdf(z(lower,.1))}
}
export function best(a,deal=true){
  // Locate the best interval first. The contract threshold has a kink.
  let top=value(0,a,deal)
  for(let f=1;f<=600;f++){
    const v=value(f,a,deal)
    if(v.owner>top.owner)top=v
  }
  let lo=Math.max(0,top.face-1),hi=Math.min(600,top.face+1)
  for(let i=0;i<36;i++){
    const d=(hi-lo)/3
    if(value(lo+d,a,deal).owner>value(hi-d,a,deal).owner)hi-=d
    else lo+=d
  }
  const refined=value((lo+hi)/2,a,deal)
  return refined.owner>top.owner?refined:top
}
