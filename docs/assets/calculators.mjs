// Shared, dependency-free calculator engine for the browser and Worker.
export const MAX=999999999999;
export const RATES={standard:38,legacy:35,qualified:54};
export const definitions={
 tax:{title:"Robux Tax Calculator",description:"Estimate proceeds after a percentage fee.",inputs:[["amount","Gross Robux",1000,0,MAX],["fee","Fee (%)",30,0,100]]},
 reversetax:{title:"Reverse Tax Calculator",description:"Find the minimum gross Robux needed for a target net amount.",inputs:[["amount","Target net Robux",1000,0,MAX],["fee","Fee (%)",30,0,99]]},
 devex:{title:"DevEx Calculator",description:"Estimate gross USD for eligible Earned Robux before taxes and payout fees.",inputs:[["amount","Earned Robux",30000,0,MAX],["rate","DevEx rate","standard",["standard","legacy","qualified"]]]},
 split:{title:"Robux Split Calculator",description:"Allocate a percentage of a Robux budget to one collaborator and retain the remainder.",inputs:[["amount","Total Robux",10000,0,MAX],["share","Collaborator share (%)",25,0,100]]},
 revenue:{title:"Roblox Revenue Calculator",description:"Estimate revenue from multiple sales, rounding each sale down separately.",inputs:[["price","Price per sale",100,0,MAX],["sales","Number of sales",100,0,MAX],["fee","Fee (%)",30,0,100]]},
 ugcprofit:{title:"UGC Profit Calculator",description:"Estimate profit using your actual creator share and unrecovered costs; not a universal Marketplace fee.",inputs:[["price","Sale price",100,0,MAX],["sales","Copies sold",100,0,MAX],["share","Creator share (%)",30,0,100],["cost","Unrecovered costs (Robux)",1000,0,MAX]]}
};
const integer=(v,min=0,max=MAX)=>{if(v===""||v==null||!Number.isSafeInteger(Number(v))||Number(v)<min||Number(v)>max)throw Error("Enter a whole number from "+min+" to "+max+".");return BigInt(Number(v));};
const pct=(v,max=100)=>integer(v,0,max);
const robux=n=>n.toLocaleString("en-US")+" R$";
const usd=n=>"$"+(n/100n).toLocaleString("en-US")+"."+String(n%100n).padStart(2,"0");
export const rateLabels={standard:"Standard — $0.0038",legacy:"Legacy — $0.0035",qualified:"Qualifying U.S. 18+ player spend — $0.0054"};
export const notes={tax:"Estimate only. 30% is an example for own in-experience sales; other sale types differ.",reversetax:"Estimate only; the result assumes floor rounding and the selected fee.",devex:"Only eligible Earned Robux qualify. Legacy earnings and qualifying U.S. adult-player spend have distinct rules; actual payout may differ. Minimum balance: 30,000 eligible Earned Robux.",split:"Allocation uses whole Robux; rounding remainder stays with the owner. Not a payout action.",revenue:"Estimate only; actual fees, regional pricing and rounding may vary.",ugcprofit:"Creator shares vary by asset, price floor and sale channel. Enter actual creator share and only costs not already recovered or credited."};
export function calculate(key,o){
 if(!Object.hasOwn(definitions,key))throw Error("Unknown calculator.");
 const a=()=>integer(o.amount),fee=()=>pct(o.fee??30),share=()=>pct(o.share??(key==="split"?25:30));
 let rows;
 if(key==="tax"){const g=a(),n=g*(100n-fee())/100n;rows=[["Net received",robux(n)],["Estimated fee",robux(g-n)]];}
 if(key==="reversetax"){const n=a(),d=100n-pct(o.fee??30,99),g=(n*100n+d-1n)/d;rows=[["Minimum gross",robux(g)],["Estimated fee",robux(g-n)]];}
 if(key==="devex"){const n=a(),rate=o.rate??"standard";if(!Object.hasOwn(RATES,rate))throw Error("Select a valid DevEx rate.");rows=[["Estimated gross USD",usd((n*BigInt(RATES[rate])+50n)/100n)],["Rate",rateLabels[rate]],["Minimum balance",n>=30000n?"Amount meets numeric minimum":"Below 30,000 Earned Robux"]];}
 if(key==="split"){const g=a(),n=g*share()/100n;rows=[["Collaborator",robux(n)],["Remaining",robux(g-n)]];}
 if(key==="revenue"){const p=integer(o.price),s=integer(o.sales),n=p*(100n-fee())/100n;rows=[["Net revenue",robux(n*s)],["Gross revenue",robux(p*s)],["Net per sale",robux(n)]];}
 if(key==="ugcprofit"){const p=integer(o.price),s=integer(o.sales),c=integer(o.cost),n=p*share()/100n;rows=[["Estimated profit",robux(n*s-c)],["Creator revenue",robux(n*s)],["Break-even sales",n===0n?(c===0n?"0":"Not possible at this share"):((c+n-1n)/n).toLocaleString("en-US")]];}
 return {title:definitions[key].title,rows,note:notes[key]};
}
