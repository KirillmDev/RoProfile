export function retrySeconds(ms=0){return Math.max(1,Math.ceil((Number.isFinite(ms)&&ms>0?ms:30500)/1000));}
export function retryTimestamp(seconds,now=Date.now()){return Math.ceil(now/1000)+Math.max(1,Math.ceil(seconds));}
