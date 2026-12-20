// Public demo persona selector. No network requests or real accounts.
export interface AuthSession {role:'owner'|'tenant';tenantId?:string;tenantName?:string;expiresAt:number;token:string}
let session:AuthSession|null=null
const events=new Set<(s:AuthSession|null)=>void>()
export const getSession=()=>session
export function subscribeToSession(f:(s:AuthSession|null)=>void){events.add(f);return ()=>{events.delete(f)}}
export function setSession(s:AuthSession|null){session=s;events.forEach(f=>f(s))}
export const clearSession=()=>setSession(null)
export const logout=clearSession
export const isAuthenticated=()=>!!session
export const hasRole=(role:string)=>session?.role===role
const rooms=[{id:'1',name:'101',floor:'1',monthlyRent:9000,status:'occupied',tenantId:'1'},{id:'2',name:'102',floor:'1',monthlyRent:8500,status:'available'}]
const tenants=[{id:'1',roomId:'1',name:'Demo Alex',phone:'01000000001',moveInDate:new Date().toISOString().slice(0,10),advanceBalance:9000,status:'active'}]
let data:any={rooms,tenants,payments:[],electricity:[]}
async function choose(role:'owner'|'tenant',ok:boolean){
 if(!ok)return {success:false,error:'Use the example credentials from README.md'}
 setSession({role,expiresAt:Date.now()+3600000,token:'preview',...(role==='tenant'?{tenantId:'1',tenantName:'Demo Alex'}:{})})
 return {success:true,tenantName:'Demo Alex'}
}
export const loginAsOwner=(value:string)=>choose('owner',value==='demo-only')
export const loginAsTenant=(phone:string,pin:string)=>choose('tenant',phone==='01000000001'&&pin==='1234')
export async function authenticatedRequest<T=any>(action:string,params:any={}):Promise<{success:boolean;data?:T;error?:string}>{
 if(!session)return {success:false,error:'Select a demo role first'}
 if(action==='saveAllData'&&session.role==='owner') data={...data,...params}
 const preview=session.role==='owner'?data:{tenant:data.tenants[0],room:data.rooms[0],payments:[],electricity:[]}
 return {success:true,data:preview as T}
}
