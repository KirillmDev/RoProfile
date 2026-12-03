// Read-only capability probe. No credentials, redirects, retries, or arbitrary URLs.
const base="https://catalog.roblox.com/v1/search/items/details";
const queries=[
 ["accessories",{Category:"11",Subcategory:"20",Keyword:"hair",Limit:"10"}],
 ["price-and-sort",{Category:"11",Subcategory:"20",Keyword:"hair",MinPrice:"1",MaxPrice:"100",SortType:"4",Limit:"10"}],
 ["creator",{Category:"11",Subcategory:"20",CreatorType:"User",CreatorTargetId:"1",Limit:"10"}]
];
for(const [name,params] of queries){
 const started=performance.now();
 try{
  const response=await fetch(base+"?"+new URLSearchParams(params),{redirect:"manual",signal:AbortSignal.timeout(15000),headers:{Accept:"application/json"}});
  const result={name,http:response.status,ms:Math.round(performance.now()-started)};
  if(!response.ok){await response.body?.cancel();console.log(JSON.stringify(result));if([401,403,429].includes(response.status))break;continue}
  const data=await response.json(),items=Array.isArray(data?.data)?data.data:[];
  result.count=items.length;result.valid=Array.isArray(data?.data)&&items.every(i=>Number.isSafeInteger(i?.id)&&i.id>0&&typeof i.name==="string");
  result.nextCursor=typeof data?.nextPageCursor==="string"&&data.nextPageCursor.length>0;
  result.fields=Object.fromEntries(["id","name","itemType","assetType","creatorName","creatorTargetId","creatorType","price","lowestPrice","priceStatus","itemRestrictions","collectibleItemId","saleLocationType","saleLocation","unitsAvailableForConsumption"].map(k=>[k,items.filter(i=>i[k]!=null).length]));
  result.itemTypes=[...new Set(items.map(i=>i.itemType).filter(v=>typeof v==="string"))];
  result.priceFilter=name==="price-and-sort"?items.filter(i=>typeof i.price==="number").every(i=>i.price>=1&&i.price<=100):null;
  console.log(JSON.stringify(result));
 }catch(e){console.log(JSON.stringify({name,state:"unverified",reason:e?.name==="TimeoutError"?"timeout":"request or response invalid"}));break}
 await new Promise(r=>setTimeout(r,1200));
}
