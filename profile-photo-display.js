'use strict';
// Shared renderer for account, network, feed and stories. No public URLs or local storage.
window.ConnexPhotoDisplay=(()=>{
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const requests=new WeakMap();let epoch=0;
 function clear(root=document){epoch++;root.querySelectorAll('[data-connex-photo] > .connex-photo-img').forEach(img=>img.remove());}
 function image(el,blob){const img=document.createElement('img');img.className='connex-photo-img';img.alt='';img.decoding='async';const url=URL.createObjectURL(blob);const release=()=>URL.revokeObjectURL(url);img.onload=release;img.onerror=()=>{release();img.remove();};img.src=url;el.append(img);}
 async function render(client,root){if(!client||!root)return;const gen=epoch,seq=(requests.get(root)||0)+1;requests.set(root,seq);const nodes=[...(root.matches?.('[data-connex-photo]')?[root]:[]),...root.querySelectorAll('[data-connex-photo]')];for(const el of nodes)el.querySelectorAll(':scope > .connex-photo-img').forEach(img=>img.remove());const ids=[...new Set(nodes.map(n=>n.dataset.photoProfile).filter(x=>uuid.test(x||'')))];if(!ids.length)return;
 const current=()=>gen===epoch&&requests.get(root)===seq;
 try{for(let i=0;i<ids.length;i+=100){const {data,error}=await client.rpc('connex_photo_lookup',{p_profiles:ids.slice(i,i+100)});if(error||!current())return;const found=new Map((data||[]).map(x=>[x.profile_id+':'+x.kind,x.id]));const matches=nodes.filter(n=>found.has(n.dataset.photoProfile+':'+n.dataset.connexPhoto));const files=[...new Set(matches.map(n=>found.get(n.dataset.photoProfile+':'+n.dataset.connexPhoto)))];
 // Limit parallel downloads and reuse the same downloaded blob on this render only.
 for(let j=0;j<files.length;j+=6){await Promise.all(files.slice(j,j+6).map(async id=>{if(!uuid.test(id||''))return;try{const {data:blob,error}=await client.storage.from('connex-profile-photos').download(id+'.jpg',{cacheNonce:crypto.randomUUID()},{cache:'no-store'});if(error||!blob||!current())return;for(const el of matches)if(el.isConnected&&found.get(el.dataset.photoProfile+':'+el.dataset.connexPhoto)===id)image(el,blob);}catch{/* initials remain */}}));if(!current())return;}}
 }catch{/* optional integration: keep existing initials if migration unavailable */}}
 function own(el,id){if(!el)return;el.dataset.connexPhoto='avatar';el.dataset.photoProfile=id||'';}
 return {render,clear,own};
})();
