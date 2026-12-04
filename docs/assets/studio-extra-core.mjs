import {number} from "./studio-ui-core.mjs?v=3";
import {validateLocalization} from "./studio-core.mjs?v=2";
const f=n=>String(Number(n.toFixed(8)));
export function cframeFromEuler(position,angles){
 const p=position.map(v=>number(v,-1000000,1000000)),r=angles.map(v=>number(v,-3600,3600)*Math.PI/180);
 if(p.length!==3||r.length!==3)throw Error("Expected three position and rotation values.");
 const [a,b,c]=r,[cx,cy,cz]=r.map(Math.cos),[sx,sy,sz]=r.map(Math.sin);
 // Roblox CFrame.Angles uses XYZ rotation: Rx * Ry * Rz.
 const matrix=[cy*cz,-cy*sz,sy,cx*sz+sx*sy*cz,cx*cz-sx*sy*sz,-sx*cy,sx*sz-cx*sy*cz,sx*cz+cx*sy*sz,cx*cy];
 return {matrix,components:[...p,...matrix],code:"CFrame.new("+p.map(f).join(", ")+") * CFrame.Angles("+r.map(f).join(", ")+")",matrixCode:"CFrame.new("+[...p,...matrix].map(f).join(", ")+")"}
}
export function cframeToEuler(position,matrix){
 if(position.length!==3||matrix.length!==9)throw Error("Expected three position and nine matrix values.");
 const p=position.map(v=>number(v,-1000000,1000000)),m=matrix.map(v=>number(v,-1.000001,1.000001));
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),rows=[m.slice(0,3),m.slice(3,6),m.slice(6,9)];
 const det=m[0]*(m[4]*m[8]-m[5]*m[7])-m[1]*(m[3]*m[8]-m[5]*m[6])+m[2]*(m[3]*m[7]-m[4]*m[6]);
 if(Math.abs(det-1)>1e-5||rows.some((a,i)=>rows.some((b,j)=>Math.abs(dot(a,b)-(i===j?1:0))>1e-5)))throw Error("Matrix must be a proper orthonormal rotation.");
 const y=Math.asin(Math.max(-1,Math.min(1,m[2]))),singular=Math.abs(Math.cos(y))<1e-5;
 const x=singular?Math.atan2(m[7],m[4]):Math.atan2(-m[5],m[8]),z=singular?0:Math.atan2(-m[1],m[0]);
 return {angles:[x,y,z].map(v=>v*180/Math.PI),singular,matrixCode:"CFrame.new("+[...p,...m].map(f).join(", ")+")"}
}
function placeholders(value){
 const out=new Map();for(const m of String(value).matchAll(/\{([A-Za-z_][A-Za-z0-9_]*|\d+)\}/g)){out.set(m[1],(out.get(m[1])||0)+1)}return [...out].sort((a,b)=>a[0].localeCompare(b[0])).map(([k,n])=>k+":"+n).join(",")
}
export function localizationAudit(rows){
 const base=validateLocalization(rows),headers=rows[0],source=headers.indexOf("Source"),reserved=new Set(["Key","Context","Example","Source"]),locales=headers.map((name,index)=>({name,index})).filter(x=>!reserved.has(x.name));
 const summary=locales.map(({name,index})=>({locale:name,missing:0,placeholderMismatch:0,total:base.rows,index}));
 const issues=[];let count=0;const add=item=>{count++;if(issues.length<500)issues.push(item)};
 for(let i=1;i<rows.length;i++){const row=rows[i],expected=placeholders(row[source]);for(const s of summary){const cell=row[s.index];if(!cell.trim()){s.missing++;add({row:i+1,locale:s.locale,kind:"Missing translation"});continue}if(placeholders(cell)!==expected){s.placeholderMismatch++;add({row:i+1,locale:s.locale,kind:"Placeholder mismatch"})}}}
 return {rows:base.rows,structuralIssues:base.issues,summary:summary.map(({index,...x})=>x),issues,issueCount:count,truncated:count>issues.length}
}
