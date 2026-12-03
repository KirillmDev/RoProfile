export const resourceTypes=["game","group","asset","limited","gamepass","badge","bundle"];
export function allowedTypes(view){return view==="game"?["game"]:view==="group"?["group"]:view==="assets"?resourceTypes.slice(2):view==="favorites"?[]:resourceTypes.slice()}
export function matchesView(x,view){return view==="all"||view==="unassigned"&&!x.collectionId||view==="favorites"&&!!x.favorite||view==="assets"&&resourceTypes.slice(2).includes(x.kind)||view===x.kind||view.startsWith("collection:")&&view.slice(11)===x.collectionId}
export function collectionFor(view){return view.startsWith("collection:")?view.slice(11):null}
