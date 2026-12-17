export const owners = ["Me","Dad","Shared",""];
export const deliveryStatuses = ["Unverified","Label created","Not shipped","In transit","Out for delivery","Delivered","Exception"];
export const payoutStatuses = ["Unverified","On hold","Available","Paid"];
export const money = n => n === null || n === undefined || n === "" || !Number.isFinite(Number(n)) ? "—" : new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(Number(n));
export const num = x => typeof x==="number" && Number.isFinite(x) ? x : 0;
export const sum = (arr,key) => Math.round(arr.reduce((a,x)=>a+num(x[key]),0)*100)/100;
export const ownerName = owner => owner==="Me"?"You":owner||"Unassigned";
export function summarize(orders, transactions=[],owner=null) {
  const list=owner===null?orders:orders.filter(o=>(o.owner||"")===owner);
  const tx=owner===null?transactions:transactions.filter(t=>(t.owner||"")===owner);
  const known=list.filter(o=>Number.isFinite(o.proceeds));
  const paid=sum(tx.filter(t=>t.type==="Owner payout"),"amount");
  const expenses=sum(tx.filter(t=>t.type==="Other expense"),"amount");
  const proceeds=known.length?sum(known,"proceeds"):null;
  return {count:list.length,gross:sum(list,"sale"),proceeds,known:known.length,missing:list.length-known.length,refunds:sum(list,"pendingRefund"),projected:known.length?sum(known,"projected"):null,labels:sum(list,"labelCost"),ads:sum(list,"adFee"),hold:sum(known.filter(o=>o.payout==="On hold"),"proceeds"),available:sum(known.filter(o=>o.payout==="Available"),"proceeds"),paidByEbay:sum(known.filter(o=>o.payout==="Paid"),"proceeds"),paid,expenses,remaining:proceeds===null?null:Math.round((proceeds-paid-expenses)*100)/100,delivered:list.filter(o=>o.delivery==="Delivered").length};
}
