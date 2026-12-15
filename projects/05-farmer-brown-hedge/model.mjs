// Quantities in millions of bushels, money in millions of dollars.
export const puts = [[3.6,.025],[4,.05],[4.6,.02],[5.2,.465]]
export const scenarios = {
  'Regional drought': [.3, 5.8, -.05, 3],
  'Normal harvest': [1, 4, -.25, 0],
  'Local drought · no payout': [.3, 4, -.05, 0],
  'Local drought · payout': [.3, 4, -.05, 3],
  'Price collapse': [1.1, 2.8, -.25, 0],
  'Weak local market': [1, 4, -.75, 0]
}
export function settle({crop,price,basis,payout,short,bundle,cost}) {
  const cash = crop * (price + basis)
  const open = cash - 2
  const futures = short * (4 - price)
  const options = bundle ? puts.reduce((sum,[strike,size]) =>
    sum + size * Math.max(0,strike - price),0) : 0
  const insurance = bundle ? payout : 0
  const premium = bundle ? -1.17 : 0
  const fees = short ? -cost : 0
  const change = futures + options + insurance + premium + fees
  return {cash,open,futures,options,insurance,premium,fees,change,profit:open+change}
}
export function sweep(state) {
  return Array.from({length:121},(_,i)=>{
    const price = 2 + i/20
    return {price,...settle({...state,price})}
  })
}
