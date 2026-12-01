export const endpoints = Object.freeze({
  user: {label:"User details", parameter:"User ID", host:"users.roblox.com", path:id=>"/v1/users/"+id},
  game: {label:"Experience details", parameter:"Universe ID", host:"games.roblox.com", path:id=>"/v1/games?universeIds="+id},
  votes: {label:"Experience votes", parameter:"Universe ID", host:"games.roblox.com", path:id=>"/v1/games/votes?universeIds="+id},
  universe: {label:"Place to Universe", parameter:"Place ID", host:"apis.roblox.com", path:id=>"/universes/v1/places/"+id+"/universe"},
  group: {label:"Community details", parameter:"Community ID", host:"groups.roblox.com", path:id=>"/v1/groups/"+id},
  asset: {label:"Asset details", parameter:"Asset ID", host:"economy.roblox.com", path:id=>"/v2/assets/"+id+"/details"},
  badge: {label:"Badge details", parameter:"Badge ID", host:"badges.roblox.com", path:id=>"/v1/badges/"+id},
  bundle: {label:"Bundle details", parameter:"Bundle ID", host:"catalog.roblox.com", path:id=>"/v1/bundles/"+id+"/details"}
});
export function endpointURL(kind,id) {
  if(!Object.hasOwn(endpoints,kind)||!/^\d{1,16}$/.test(String(id))||!Number.isSafeInteger(Number(id))||Number(id)<=0)throw Error("Invalid endpoint or ID");
  const e=endpoints[kind];return "https://"+e.host+e.path(String(Number(id)));
}
