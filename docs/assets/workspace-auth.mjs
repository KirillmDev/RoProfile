import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm";
export const sb=createClient("https://jtcvegqyigtympyuefcb.supabase.co","sb_publishable_qam06Z2HYTuwSRpnWGzLiA_ppu_Zrkc",{auth:{flowType:"pkce",persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:"roprofile.auth.v1"}});
export const login=()=>sb.auth.signInWithOAuth({provider:"custom:roblox",options:{redirectTo:"https://roprofile.fun/workspace/",scopes:"openid profile"}});
