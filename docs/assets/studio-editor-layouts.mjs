const fill=["Horizontal","Vertical"], sort=["Name",null,"LayoutOrder"];
const horizontal=["Center","Left","Right"],vertical=["Center","Top","Bottom"];
const flex=["None","Fill","SpaceAround","SpaceBetween","SpaceEvenly"];
const enumOf=(name,values,value)=>({type:"token",name,values,default:value});
const bool=(value=false)=>({type:"bool",default:value});
const int=(value,min,max)=>({type:"int",default:value,min,max});
const float=(value,min,max)=>({type:"float",default:value,min,max});
const dim=(...value)=>({type:value.length===2?"UDim":"UDim2",default:value});
const common={
 FillDirection:enumOf("FillDirection",fill,"Horizontal"),SortOrder:enumOf("SortOrder",sort,"LayoutOrder"),
 HorizontalAlignment:enumOf("HorizontalAlignment",horizontal,"Left"),VerticalAlignment:enumOf("VerticalAlignment",vertical,"Top")
};
export const layoutSchemas={
 UIListLayout:{...common,Padding:dim(0,0),Wraps:bool(),HorizontalFlex:enumOf("UIFlexAlignment",flex,"None"),
  VerticalFlex:enumOf("UIFlexAlignment",flex,"None"),ItemLineAlignment:enumOf("ItemLineAlignment",["Automatic","Start","Center","End","Stretch"],"Automatic")},
 UIGridLayout:{...common,CellSize:dim(0,100,0,100),CellPadding:dim(0,5,0,5),FillDirectionMaxCells:int(0,0,40),
  StartCorner:enumOf("StartCorner",["TopLeft","TopRight","BottomLeft","BottomRight"],"TopLeft")},
 UITableLayout:{...common,FillDirection:enumOf("FillDirection",fill,"Vertical"),Padding:dim(0,0,0,0),MajorAxis:enumOf("TableMajorAxis",["RowMajor","ColumnMajor"],"RowMajor"),
  FillEmptySpaceColumns:bool(),FillEmptySpaceRows:bool()},
 UIPageLayout:{...common,Padding:dim(0,0),Animated:bool(true),Circular:bool(),TweenTime:float(.3,0,10),
  GamepadInputEnabled:bool(true),ScrollWheelInputEnabled:bool(true),TouchInputEnabled:bool(true)}
};
export function normalizeLayout(layout){
 if(!layout||!Object.hasOwn(layoutSchemas,layout.kind))return null;
 const result={kind:layout.kind};
 for(const [key,spec] of Object.entries(layoutSchemas[layout.kind])){
  const value=Object.hasOwn(layout,key)?layout[key]:spec.default;
  const valid=spec.values?value!==null&&spec.values.includes(value):
   spec.type==="bool"?typeof value==="boolean":
   Array.isArray(spec.default)?Array.isArray(value)&&value.length===spec.default.length&&value.every((n,i)=>Number.isFinite(n)&&(i%2?Number.isInteger(n)&&Math.abs(n)<=8192:Math.abs(n)<=8)):
   Number.isFinite(value)&&value>=spec.min&&value<=spec.max&&(spec.type!=="int"||Number.isInteger(value));
  if(!valid)return null;
  result[key]=Array.isArray(value)?[...value]:value;
 }
 return result;
}
export function nodeLayout(node){
 if(node.layout)return node.layout;
 if(node.listLayout!=="None")return normalizeLayout({kind:"UIListLayout",FillDirection:node.listLayout,Padding:[0,node.listGap]});
 return null;
}
export function layoutLuau(spec,value){
 if(spec.values)return `Enum.${spec.name}.${value}`;
 return Array.isArray(value)?`${spec.type}.new(${value.join(", ")})`:String(value);
}
const resolve=(d,base,at=0)=>d[at]*base+d[at+1];
const align=(space,value)=>value==="Center"?space/2:["Right","Bottom","End"].includes(value)?space:0;
const order=(children,layout)=>children.filter(child=>child.visible).sort(layout.SortOrder==="Name"?
 (a,b)=>a.name<b.name?-1:a.name>b.name?1:0:(a,b)=>a.layoutOrder-b.layoutOrder);
function tableBoxes(layout,items,bounds,size,childrenOf){
 // Studio places direct siblings side by side for horizontal fill even when
 // the model serializes RowMajor. Vertical fill retains explicit ColumnMajor.
 const outer=layout.FillDirection==="Horizontal"||layout.MajorAxis==="ColumnMajor"?0:1,inner=1-outer;
 const gaps=bounds.map((base,i)=>resolve(layout.Padding,base,i*2));
 const groups=items.map(node=>({node,cells:order(childrenOf(node.id),layout)}));
 const columns=[],rows=groups.map(({cells})=>Math.max(1,...cells.map((cell,i)=>{
  const dimensions=size(cell,...bounds);
  columns[i]=Math.max(columns[i]??0,dimensions[inner]);return dimensions[outer];
 })));
 const fit=(values,axis,enabled)=>{
  if(!enabled||!values.length)return values;
  let available=bounds[axis]-(values.length-1)*gaps[axis],remaining=values.length;
  // Fill allocates equal tracks where possible, reserving space for larger tracks first.
  for(const minimum of [...values].sort((a,b)=>b-a)){
   if(minimum<=available/remaining)break;
   available-=minimum;
   remaining--;
  }
  const share=remaining?available/remaining:0;
  return values.map(minimum=>Math.max(minimum,share));
 };
 const sizes=[];
 sizes[inner]=fit(columns,inner,layout.FillEmptySpaceColumns);
 sizes[outer]=fit(rows,outer,layout.FillEmptySpaceRows);
 const totals=sizes.map((values,i)=>values.reduce((sum,value)=>sum+value,0)+Math.max(0,values.length-1)*gaps[i]);
 const pos=[align(bounds[0]-totals[0],layout.HorizontalAlignment),align(bounds[1]-totals[1],layout.VerticalAlignment)];
 const result=new Map();
 groups.forEach(({node,cells},i)=>{
  const dimensions=[];dimensions[outer]=sizes[outer][i];dimensions[inner]=Math.max(1,totals[inner]);
  result.set(node.id,{position:[...pos],dimensions});
  let cursor=0;
  cells.forEach((cell,j)=>{
   const origin=[0,0],cellSize=[...dimensions];origin[inner]=cursor;cellSize[inner]=sizes[inner][j];
   if(cell.sizeConstraint){
    cellSize[0]=Math.min(cell.maxWidth,Math.max(cell.minWidth,cellSize[0]));
    cellSize[1]=Math.min(cell.maxHeight,Math.max(cell.minHeight,cellSize[1]));
   }
   result.set(cell.id,{position:origin,dimensions:cellSize});cursor+=sizes[inner][j]+gaps[inner];
  });
  pos[outer]+=sizes[outer][i]+gaps[outer];
 });
 return result;
}
export function layoutBoxes(layout,children,width,height,size,page=0,childrenOf=()=>[]){
 const result=new Map();
 if(!layout)return result;
 const items=order(children,layout),bounds=[width,height],axes=[layout.HorizontalAlignment,layout.VerticalAlignment];
 const axis=layout.FillDirection==="Horizontal"?0:1,cross=1-axis;
 if(layout.kind==="UIPageLayout"){
  const active=Math.max(0,Math.min(page,items.length-1));
  items.forEach((node,i)=>{
   const dimensions=size(node,width,height),position=dimensions.map((value,dim)=>align(bounds[dim]-value,axes[dim]));
   result.set(node.id,{position,dimensions,hidden:i!==active});
  });
  return result;
 }
 if(layout.kind==="UITableLayout")return tableBoxes(layout,items,bounds,size,childrenOf);
 if(layout.kind==="UIGridLayout"){
  const dimensions=bounds.map((base,i)=>Math.max(1,resolve(layout.CellSize,base,i*2)));
  const gaps=bounds.map((base,i)=>resolve(layout.CellPadding,base,i*2));
  const stride=dimensions.map((value,i)=>Math.max(1,value+gaps[i]));
  const capacity=Math.max(1,Math.min(layout.FillDirectionMaxCells||Infinity,Math.floor((bounds[axis]+gaps[axis])/stride[axis])));
  const counts=[];counts[axis]=Math.min(items.length,capacity);counts[cross]=Math.ceil(items.length/capacity);
  const offsets=counts.map((n,i)=>align(bounds[i]-n*stride[i]+gaps[i],axes[i]));
  items.forEach((node,i)=>{
   const indices=[];indices[axis]=i%capacity;indices[cross]=Math.floor(i/capacity);
   if(layout.StartCorner.endsWith("Right"))indices[0]=counts[0]-1-indices[0];
   if(layout.StartCorner.startsWith("Bottom"))indices[1]=counts[1]-1-indices[1];
   result.set(node.id,{position:indices.map((n,dim)=>offsets[dim]+n*stride[dim]),dimensions});
  });
  return result;
 }
 const gap=resolve(layout.Padding,bounds[axis]),lines=[];
 let line=[],used=0;
 for(const node of items){
  const dimensions=size(node,width,height);
  if(layout.Wraps&&line.length&&used+gap+dimensions[axis]*node.uiScale>bounds[axis]){lines.push(line);line=[];used=0;}
  used+=(line.length?gap:0)+dimensions[axis]*node.uiScale;line.push({node,dimensions});
 }
 if(line.length)lines.push(line);
 const flexByAxis=[layout.HorizontalFlex,layout.VerticalFlex];
 const crossSizes=lines.map(entries=>Math.max(...entries.map(item=>item.dimensions[cross]*item.node.uiScale)));
 function distribute(sizes,available,mode,alignment,gap){
  const count=sizes.length,free=available-sizes.reduce((total,value)=>total+value,0)-gap*Math.max(0,count-1);
  if(mode==="Fill"&&count)return {start:0,gap,extra:free/count};
  if(free>0&&mode==="SpaceAround")return {start:free/count/2,gap:gap+free/count,extra:0};
  if(free>0&&mode==="SpaceEvenly")return {start:free/(count+1),gap:gap+free/(count+1),extra:0};
  if(free>0&&mode==="SpaceBetween"&&count>1)return {start:0,gap:gap+free/(count-1),extra:0};
  return {start:align(free,alignment),gap,extra:0};
 }
 const across=distribute(crossSizes,bounds[cross],flexByAxis[cross],axes[cross],gap);
 let crossPosition=across.start;
 lines.forEach((entries,i)=>{
  const along=distribute(entries.map(item=>item.dimensions[axis]*item.node.uiScale),bounds[axis],flexByAxis[axis],axes[axis],gap);
  const free=bounds[axis]-entries.reduce((sum,item)=>sum+item.dimensions[axis]*item.node.uiScale,0)-gap*(entries.length-1);
  const weights=entries.map(({node})=>{
   if(!node.flexEnabled)return flexByAxis[axis]==="Fill"?1:0;
   if(node.flexMode==="Custom")return free>=0?node.flexGrow:node.flexShrink;
   return Number(node.flexMode==="Fill"||node.flexMode===(free>=0?"Grow":"Shrink"));
  });
  const weighted=weights.reduce((sum,value)=>sum+value,0);
  let position=weighted?0:along.start;
  const crossSize=Math.max(1,crossSizes[i]+across.extra);
  for(const [index,{node,dimensions}] of entries.entries()){
   const lineAlignment=node.flexEnabled&&node.flexAlignment!=="Automatic"?node.flexAlignment:layout.ItemLineAlignment;
   const alignment=lineAlignment==="Automatic"?(flexByAxis[cross]!=="None"?"Stretch":axes[cross]):lineAlignment;
   dimensions[axis]=Math.max(1,dimensions[axis]+(weighted?free*weights[index]/weighted/node.uiScale:0));
   if(alignment==="Stretch")dimensions[cross]=crossSize/node.uiScale;
   const origin=[];origin[axis]=position;origin[cross]=crossPosition+align(crossSize-dimensions[cross]*node.uiScale,alignment);
   result.set(node.id,{position:origin,dimensions});
   position+=dimensions[axis]*node.uiScale+(weighted?gap:along.gap);
  }
  crossPosition+=crossSize+across.gap;
 });
 return result;
}
