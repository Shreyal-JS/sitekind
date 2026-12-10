const STORE='images';
function database(){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(new Error('Browser image storage is unavailable.'));return;}
  const req=indexedDB.open('sitekind-generated-assets',1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE);};
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error||new Error('Could not open browser image storage.'));
  req.onblocked=()=>reject(new Error('Close other Sitekind tabs and try again.'));
 });
}
async function action<T>(mode:IDBTransactionMode,execute:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const db=await database();
 try{
  return await new Promise<T>((resolve,reject)=>{
   const tx=db.transaction(STORE,mode),req=execute(tx.objectStore(STORE));
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=tx.onerror=()=>reject(tx.error||req.error||new Error('Browser image storage failed.'));
  });
 }finally{db.close();}
}
const MAX_IMAGE_BYTES=10_000_000;
function validImage(bytes:Uint8Array,mime:string){
 return mime==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255 ||
  mime==='image/png'&&[137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b) ||
  mime==='image/webp'&&[82,73,70,70,87,69,66,80].every((b,i)=>bytes[i<4?i:i+4]===b);
}
async function storeImage(id:string,blob:Blob){
 const db=await database();
 try{
  await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE), scan=store.openCursor();let bytes=blob.size,files=1;
   tx.oncomplete=()=>resolve();
   tx.onabort=tx.onerror=()=>reject(tx.error||new Error('Browser image storage failed.'));
   scan.onsuccess=()=>{
    const cursor=scan.result;
    if(cursor){ if(cursor.value instanceof Blob){bytes+=cursor.value.size;files++;} cursor.continue();return; }
    if(bytes>60_000_000||files>24){reject(new Error('This browser’s generated image store is full. Use Download image instead.'));tx.abort();return;}
    store.put(blob,id);
   };
  });
 }finally{db.close();}
}
async function loadImage(url:string){
 const data=/^data:(image\/(?:jpeg|png|webp));base64,/.exec(url);
 if(data){
  if(url.length>14_000_000)throw new Error('Generated image exceeds 10 MB.');
  const binary=atob(url.slice(data[0].length)), bytes=Uint8Array.from(binary,b=>b.charCodeAt(0));
  return new Blob([bytes],{type:data[1]});
 }
 let local:URL|undefined;
 try{local=new URL(url);}catch{/* safe validation below */}
 if(!(local?.protocol==='http:'&&!local.username&&!local.password&&['127.0.0.1','localhost'].includes(local.hostname)&&local.pathname==='/view'))throw new Error('This image cannot be saved safely. Use the provider download instead.');
 let r:Response;
 try{r=await fetch(url,{signal:AbortSignal.timeout(8000),credentials:'omit',redirect:'error'});}catch{throw new Error('This local provider does not allow the image to be read from the browser. Download it from the source instead.');}
 const mime=(r.headers.get('content-type')||'').split(';')[0].toLowerCase();
 if(!r.ok||!['image/jpeg','image/png','image/webp'].includes(mime))throw new Error('The generated file is not a supported image.');
 if(!r.body)throw new Error('Image download was empty.');
 const reader=r.body.getReader(),chunks:BlobPart[]=[];let bytes=0;
 try{
  for(;;){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>MAX_IMAGE_BYTES)throw new Error('Generated image exceeds 10 MB.');chunks.push(part.value as BlobPart);}
 }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 return new Blob(chunks,{type:mime});
}
export async function saveGeneratedFile(url:string){
 const blob=await loadImage(url);
 if(blob.size>MAX_IMAGE_BYTES)throw new Error('Generated image exceeds 10 MB.');
 if(!validImage(new Uint8Array(await blob.slice(0,12).arrayBuffer()),blob.type))throw new Error('The generated file is not a supported image.');
 const id='gen-'+crypto.randomUUID();
 await storeImage(id,blob);
 return {id,mime:blob.type};
}
export async function readGeneratedFile(id:string){const data=await action('readonly',store=>store.get(id));return data instanceof Blob?data:null;}
export async function downloadGeneratedFile(id:string,mime:string){
 const data=await readGeneratedFile(id);
 if(!data)throw new Error('Image bytes aren’t on this device. If you imported the project, use the separately downloaded file.');
 const url=URL.createObjectURL(data),a=document.createElement('a');
 a.href=url;a.download=id+'.'+(mime==='image/jpeg'?'jpg':mime.split('/')[1]);a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
/** Clears every locally generated file, including files referenced by saved project copies. */
export async function clearGeneratedFiles(){await action('readwrite',store=>store.clear());}
