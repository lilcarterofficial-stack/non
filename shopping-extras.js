'use strict';
// Load AFTER marketplace.js. Adds browsing tools without replacing checkout code.
(() => {
 if(document.body.dataset.portal!=='customer'||typeof openDetail!=='function'||typeof render!=='function'||typeof getProduct!=='function')return;
 const originalDetail=openDetail, originalRender=render;
 const $extra=id=>document.getElementById(id), valid=id=>typeof id==='string'&&/^[0-9a-f-]{36}$/i.test(id);
 const storageKey=()=>`connex-recent-v1:${user?.id||'guest'}`;
 let memory={};
 function recent(){const key=storageKey();try{const ids=JSON.parse(sessionStorage.getItem(key)||'[]');return Array.isArray(ids)?ids.filter(valid).slice(0,8):[];}catch{return memory[key]||[];}}
 function save(ids){const key=storageKey();memory[key]=ids;try{sessionStorage.setItem(key,JSON.stringify(ids));}catch{}}
 const section=document.createElement('section');section.className='section wrap cx-recent';section.hidden=true;section.innerHTML='<div class="section-head"><div><div class="eyebrow muted">CONTINUE EXPLORING</div><h2>Recently viewed</h2><p class="muted small">Your browsing history in this tab.</p></div><button class="text-button" type="button" id="cx-clear-recent">Clear history</button></div><div id="cx-recent-content" class="cx-recent-grid"></div>';
 const shop=$extra('shop');if(!shop)return;shop.before(section);
 $extra('cx-clear-recent').addEventListener('click',()=>{save([]);draw();});
 function draw(){if(!ready||catalogueError){section.hidden=true;return;}const products=recent().map(getProduct).filter(p=>p&&p.active!==false);section.hidden=!products.length;$extra('cx-recent-content').innerHTML=products.map(p=>`<button type="button" class="cx-recent-item" data-action="detail" data-id="${esc(p.id)}">${img(p,'cx-recent-image')}<span><strong>${esc(p.name)}</strong><small>${esc(rand(p.price))}</small></span></button>`).join('');}
 const requested=new URL(location.href).searchParams.get('product');let opened=false;
 function tryShared(){if(opened||!requested||!ready||catalogueError)return;opened=true;if(valid(requested)&&getProduct(requested)?.active!==false&&getProduct(requested))openDetail(requested);else notify('This shared listing is no longer available.');}
 function productLink(id){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('product',id);return u.href;}
 openDetail=function(id){const product=getProduct(id);const result=originalDetail.apply(this,arguments);if(!product||product.active===false||!valid(id))return result;save([id,...recent().filter(x=>x!==id)].slice(0,8));draw();const body=$extra('modalBody');if(body&&$extra('modal')?.open){const block=document.createElement('div');block.className='cx-share';const button=document.createElement('button');button.type='button';button.className='btn';button.textContent='Copy product link';const message=document.createElement('p');message.className='muted small';message.setAttribute('role','status');button.addEventListener('click',async()=>{const link=productLink(id);try{await navigator.clipboard.writeText(link);message.textContent='Product link copied.';}catch{const input=document.createElement('input');input.className='field';input.value=link;input.readOnly=true;block.append(input);input.select();message.textContent='Copy the selected link manually.';button.disabled=true;}});block.append(button,message);body.prepend(block);}return result;};
 render=function(){const result=originalRender.apply(this,arguments);draw();tryShared();return result;};
 // Existing auth flow calls render after a successful catalogue fetch. Clear stale UI on sign-out.
 if(db?.auth)db.auth.onAuthStateChange(()=>setTimeout(draw,0));
 draw();if(state.products.length)tryShared();
})();
