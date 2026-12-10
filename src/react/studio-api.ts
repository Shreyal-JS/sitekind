export async function studioRequest<T>(path:string, init?:RequestInit):Promise<T>{
 const hasBody=init?.body!==undefined;
 const response=await fetch('/api/studio'+path,{
   ...init, credentials:'same-origin',cache:'no-store',
   headers:{Accept:'application/json',...(hasBody?{'Content-Type':'application/json'}:{}),...init?.headers}
 });
 const data=await response.json().catch(()=>null);
 if(!response.ok||data===null){
   throw Object.assign(new Error(typeof data?.error==='string'?data.error:'Studio is unavailable. Please try again.'),{status:response.status});
 }
 return data as T;
}
