// Almacén en el propio dispositivo (IndexedDB) con la misma forma que usa la página.
{
const open=new Promise((ok,no)=>{const r=indexedDB.open('tiempo-estudio',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const D=new Map(),L=new Set(),cl=x=>JSON.parse(JSON.stringify(x));
const ready=open.then(d=>new Promise((ok,no)=>{const s=d.transaction('docs').objectStore('docs'),k=s.getAllKeys(),v=s.getAll();v.onsuccess=()=>{k.result.forEach((x,i)=>D.set(x,v.result[i]));ok()};v.onerror=()=>no(v.error)}));
const bc=window.BroadcastChannel?new BroadcastChannel('tiempo-estudio'):null;
const fire=()=>L.forEach(f=>f());
const write=async(p,v)=>{ // primero al disco: si falla, la pantalla no miente
  const d=await open;await new Promise((ok,no)=>{const t=d.transaction('docs','readwrite'),s=t.objectStore('docs');v===undefined?s.delete(p):s.put(v,p);t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)});
  v===undefined?D.delete(p):D.set(p,v);fire();bc?.postMessage([p,v]);
};
if(bc)bc.onmessage=e=>{const[p,v]=e.data;v===undefined?D.delete(p):D.set(p,v);fire()};
const merge=(a,b)=>{const o={...a};for(const k in b){const x=b[k],y=o[k],obj=z=>z&&typeof z==='object'&&!Array.isArray(z);o[k]=obj(x)&&obj(y)?merge(y,x):x}return o};
const meta={fromCache:false,hasPendingWrites:false};
const snap=p=>({id:p.split('/').pop(),exists:D.has(p),data:()=>D.has(p)?cl(D.get(p)):undefined,metadata:meta});
const sub=(get,f,err)=>{const g=()=>f(get());ready.then(()=>{L.add(g);g()},err);return()=>L.delete(g)};
const db={
  doc:p=>({get:async()=>(await ready,snap(p)),set:async v=>{await ready;await write(p,cl(v))},update:async v=>{await ready;if(!D.has(p))throw Error('no existe');await write(p,merge(D.get(p),cl(v)))},delete:async()=>{await ready;await write(p,undefined)},onSnapshot:(f,e)=>sub(()=>snap(p),f,e)}),
  collection:p=>({onSnapshot:(f,e)=>sub(()=>({docs:[...D.keys()].filter(k=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')).sort().map(snap),metadata:meta}),f,e)}),
};
const downloads={save:async({filename,data})=>{
  const type=/json$/.test(filename)?'application/json':'text/csv',file=new File([data],filename,{type});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}))return navigator.share({files:[file]}); // en el móvil, la hoja de compartir
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
}};
window.SOLO_LOCAL=true;
window.claude={use:async n=>({db,downloads,user:{id:async()=>'local'}})[n]||null};
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(console.error);
}
