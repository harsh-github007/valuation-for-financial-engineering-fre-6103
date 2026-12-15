const annuity = (r,n) => r ? -Math.expm1(-n*Math.log1p(r))/r : n;

export function loan(cash, months, rate, feePct, discount) {
  const fee=cash*feePct/100, financed=cash+fee, r=rate/1200;
  const payment=financed/annuity(r,months);
  let low=0, high=payment/cash;
  for(let i=0;i<64;i++){
    const mid=(low+high)/2;
    if(payment*annuity(mid,months)>cash) low=mid;
    else high=mid;
  }
  let balance=financed, cost=fee;
  const rows=[{month:0,interest:0,principal:0,balance,cost}];
  for(let month=1;month<=months;month++){
    const interest=balance*r, principal=payment-interest;
    balance=payment*annuity(r,months-month);
    cost+=interest;
    const pv=payment*annuity(discount/1200,months-month);
    rows.push({month,interest,principal,balance,cost,pv});
  }
  return {cash,r,rows,fee,financed,payment,apr:low*1200};
}

// All rates are entered as percentages. Default precedes the scheduled
// payment. Prepayment follows it. Recovery is on opening principal.
export function pool(offer,count,funding,defaults,prepay,recovery=0,lag=0,details=false){
  let live=count, value=0;
  const n=offer.rows.length-1, discount=1+funding/1200;
  const advance=count*offer.cash, rows=[], pending=[];
  for(let t=1;t<=n+(recovery && defaults ? lag : 0);t++){
    const opening=live, bad=live*defaults/100;
    const early=t<n ? live*prepay/100 : 0;
    const payments=(live-bad)*offer.payment;
    const payoff=early*(offer.rows[t]?.balance??0);
    pending[t+lag]=bad*(offer.rows[t-1]?.balance??0)*recovery/100;
    const recovered=pending[t]??0;
    const pv=(payments+payoff+recovered)/discount**t;
    value+=pv;
    live=t>=n?0:Math.max(0,live-bad-early);
    if(details) rows.push([t,opening,bad,early,payments,payoff,recovered,pv,live]);
  }
  return {value,advance,npv:value-advance,rows};
}

export function defaultLimit(price,max){
  let lo=0,hi=max;
  if(price(0)<-1e-7) return null;
  if(price(max)>=-1e-7) return max;
  for(let i=0;i<48;i++){
    const mid=(lo+hi)/2;
    if(price(mid)<0) hi=mid; else lo=mid;
  }
  return lo;
}

export function feeLimit(a,b,m){
  // At fixed rate, outlays up to settlement scale with financed principal.
  const factor=(b.cash+b.rows[m].cost)/b.financed;
  return (a.cash+a.rows[m].cost)/factor-b.cash;
}

export function accelerate(offer,extra,lump,at){
  let balance=offer.financed, interest=0;
  const rows=[];
  let reduction=0;
  for(let t=1;t<offer.rows.length && balance>1e-7;t++){
    const charge=balance*offer.r;
    const regular=Math.min(balance+charge,offer.payment);
    const additional=Math.min(balance+charge-regular,extra+(t===at?lump:0));
    reduction=reduction*(1+offer.r)+additional;
    balance=Math.max(0,offer.rows[t].balance-reduction);
    if(t===offer.rows.length-1) balance=0;
    interest+=charge;
    rows.push([t,regular,additional,charge,balance]);
  }
  return {rows,interest,saved:offer.rows.at(-1).cost-offer.fee-interest};
}

export function refinance(offer,month,rate,fee){
  const remaining=offer.rows.length-1-month;
  if(remaining<=0) return null;
  const replacement=loan(offer.rows[month].balance,remaining,rate,fee,0);
  const saving=(offer.payment-replacement.payment)*remaining;
  return {payment:replacement.payment,fee:replacement.fee,saving,remaining};
}
