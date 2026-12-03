export const endpoints = Object.freeze({
  user: {label:"User details", parameter:"User ID", host:"users.roblox.com", path:id=>"/v1/users/"+id},
  game: {label:"Experience details", parameter:"Universe ID", host:"games.roblox.com", path:id=>"/v1/games?universeIds="+id},
  votes: {label:"Experience votes", parameter:"Universe ID", host:"games.roblox.com", path:id=>"/v1/games/votes?universeIds="+id},
  universe: {label:"Place to Universe", parameter:"Place ID", host:"apis.roblox.com", path:id=>"/universes/v1/places/"+id+"/universe"},
  group: {label:"Community details", parameter:"Community ID", host:"groups.roblox.com", path:id=>"/v1/groups/"+id},
  asset: {label:"Asset details", parameter:"Asset ID", host:"economy.roblox.com", path:id=>"/v2/assets/"+id+"/details"},
  badge: {label:"Badge details", parameter:"Badge ID", host:"badges.roblox.com", path:id=>"/v1/badges/"+id},
  friends: {label:"Friend count", parameter:"User ID", host:"friends.roblox.com", path:id=>"/v1/users/"+id+"/friends/count"},
  followers: {label:"Follower count", parameter:"User ID", host:"friends.roblox.com", path:id=>"/v1/users/"+id+"/followers/count"},
  following: {label:"Following count", parameter:"User ID", host:"friends.roblox.com", path:id=>"/v1/users/"+id+"/followings/count"},
  bundle: {label:"Bundle details", parameter:"Bundle ID", host:"catalog.roblox.com", path:id=>"/v1/bundles/"+id+"/details"}
});
export function endpointURL(kind,id) {
  if(!Object.hasOwn(endpoints,kind)||!/^\d{1,16}$/.test(String(id))||!Number.isSafeInteger(Number(id))||Number(id)<=0)throw Error("Invalid endpoint or ID");
  const e=endpoints[kind];return "https://"+e.host+e.path(String(Number(id)));
}

export const categories={user:"Users",friends:"Users",followers:"Users",following:"Users",game:"Experiences",votes:"Experiences",universe:"Experiences",group:"Communities",asset:"Marketplace",bundle:"Marketplace",badge:"Experiences"};
export const examples={user:"1",friends:"1",followers:"1",following:"1",game:"1",votes:"1",universe:"1818",group:"1",asset:"1365767",bundle:"1",badge:"1"};
