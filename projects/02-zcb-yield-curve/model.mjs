export const loading=x=>x===0?1:-Math.expm1(-x)/x;
export function zero(t,[level,slope,bend,hump,t1,t2]){
  const x=t/t1,y=t/t2,a=loading(x);
  return level+slope*a+bend*(a-Math.exp(-x))+hump*(loading(y)-Math.exp(-y));
}
export const discount=(t,p)=>Math.exp(-t*zero(t,p));
export const forward=(start,end,p)=>(end*zero(end,p)-start*zero(start,p))/(end-start);
export function decode(q){
  const i=Math.floor(q), digits=Math.round((q-i)*1000);
  if(!Number.isFinite(q)||q<0||digits>317||digits%10>7)throw Error('Invalid Treasury quote');
  return i+(Math.floor(digits/10)+digits%10/8)/32;
}
export function bond(row,settlement,p,id,exact=false){
  const [date,coupon,bidRaw,askRaw,yieldPct]=row;
  const bid=decode(bidRaw),ask=decode(askRaw),clean=(bid+ask)/2;
  const [year,month,day]=date.split('-').map(Number);
  const end=m=>new Date(Date.UTC(year,m,0)).getUTCDate();
  const start=Date.parse(settlement), flows=[];
  let previous;
  for(let k=0;;k++){
    const m=month-6*k;
    const stamp=Date.UTC(year,m-1,day===end(month)?end(m):Math.min(day,end(m)));
    if(stamp<=start){ previous=stamp;break; }
    const years=(stamp-start)/31536000000;
    const t=exact?years:Math.round(years*10000)/10000,amount=coupon/2+(k?0:100),df=discount(t,p);
    flows.unshift({stamp,date:new Date(stamp).toISOString().slice(0,10),t,amount,df,pv:df*amount});
  }
  const calculated=coupon/2*(start-previous)/(flows[0].stamp-previous);
  const accrued=exact?calculated:row[5];
  const dirty=clean+accrued,price=flows.reduce((s,f)=>s+f.pv,0);
  const error=price-dirty,inside=price-accrued>=bid&&price-accrued<=ask;
  return {id,date,coupon,bidRaw,askRaw,yieldPct,bid,ask,clean,accrued,dirty,price,error,inside,flows,t:flows.at(-1).t};
}
export function metrics(bonds){
  const mean=fn=>bonds.reduce((s,b)=>s+fn(b),0)/bonds.length;
  return {rmse:Math.sqrt(mean(b=>b.error**2)),mae:mean(b=>Math.abs(b.error)),
    max:Math.max(...bonds.map(b=>Math.abs(b.error))),inside:mean(b=>+b.inside)};
}
export const shock=(t,short,long)=>short+(long-short)*t/30;
export function risk(positions,short,long){
  let base=0,shocked=0,d1=0,d2=0,estimate=0;
  for(const {asset,face} of positions){
    for(const {t,pv} of asset.flows){
      const v=pv*face/100, change=t*shock(t,short,long)/10000;
      base+=v;shocked+=v*Math.exp(-change);
      d1+=v*t;d2+=v*t*t;
      estimate+=v*(-change+.5*change**2);
    }
  }
  return {base,shocked,pnl:shocked-base,dv01:d1/10000,duration:d1/base,convexity:d2/base,estimate};
}
