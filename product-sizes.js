/* Plaude Connex mandatory product review v1 */
'use strict';
/* Plaude / Plaude Connex. Sizes are independently stocked existing product records. */
(()=>{
 if(window.connexSizesInstalled||typeof openListing!=='function'||typeof openDetail!=='function'||typeof sellerSubmit!=='function')return;
 window.connexSizesInstalled=true;
 const $s=id=>document.getElementById(id), origListing=openListing, origSubmit=sellerSubmit, origDetail=openDetail, origCard=card, origSeller=renderSeller;
 const grouped=p=>!!(p?.sizeGroup&&p?.sizeLabel);
 const groupKey=p=>`${p.businessId}:${p.sizeGroup}`;
 const siblings=p=>state.products.filter(x=>grouped(x)&&groupKey(x)===groupKey(p)&&x.active!==false&&!x.adminHidden);
 const title=p=>grouped(p)&&p.name.endsWith(' — '+p.sizeLabel)?p.name.slice(0,-(' — '+p.sizeLabel).length):p.name;
 window.connexGroupRows=rows=>{const seen=new Set();return rows.filter(p=>{if(!grouped(p))return true;const k=groupKey(p);if(seen.has(k))return false;seen.add(k);return true;});};
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
 function btn(label,cls='btn'){const b=el('button',cls,label);b.type='button';return b;}
 function lock(f,name){const control=f.elements[name];if(!control)return;if(control.tagName==='SELECT'){const h=el('input');h.type='hidden';h.name=name;h.value=control.value;control.disabled=true;f.append(h);}else control.readOnly=true;}
 function sizeRow(host,label='',price='',stock=''){
  if(host.children.length>=12)return notify('Add up to 12 sizes at a time.');
  const row=el('div','cx-size-row');
  for(const [name,placeholder,type,val] of [['sizeLabel','e.g. M or Medium','text',label],['sizePrice','Price (R)','number',price],['sizeStock','Stock','number',stock]]){
   const l=el('label','',name==='sizeLabel'?'Size':name==='sizePrice'?'Price (R)':'Stock');const input=el('input','field');input.name=name;input.type=type;input.placeholder=placeholder;input.value=val;input.required=true;if(type==='text')input.maxLength=30;else{input.min='0';input.max=name==='sizePrice'?'1000000':'100000';input.step=name==='sizePrice'?'0.01':'1';}l.append(input);row.append(l);
  }
  const remove=btn('Remove','btn cx-size-remove');remove.addEventListener('click',()=>{if(host.children.length>1)row.remove();else notify('Keep at least one size or turn off sizes.');});row.append(remove);host.append(row);
 }
 function setupListing(seed){
  const f=$s('listingForm');if(!f)return;const existing=f.dataset.id?getProduct(f.dataset.id):null;
  if(existing){if(grouped(existing)){const p=el('p','cx-size-note',`Size: ${existing.sizeLabel}. Edit price, stock, image and availability here. Add a new size from inventory; the size identity and title are fixed.`);f.prepend(p);for(const n of ['name','type','category','businessId'])lock(f,n);}return;}
  if(seed){for(const [key,val] of Object.entries({name:title(seed),type:'Product',category:seed.category,businessId:seed.businessId,description:seed.description,active:(seed.reviewPublish??seed.active)?'yes':'no',price:seed.price,stock:0}))f.elements[key].value=val;for(const n of ['name','type','category','businessId'])lock(f,n);}
  const box=el('section','cx-size-editor');const heading=el('h3','','Product sizes & variants');const toggle=el('input');toggle.type='checkbox';toggle.id='cxSizeToggle';toggle.checked=!!seed;toggle.disabled=!!seed;const label=el('label','cx-size-switch');label.append(toggle,document.createTextNode(' Offer multiple sizes / portions'));box.append(heading,label,el('p','cx-size-note','Each size has its own price, stock and administrator review. The chosen size appears on the customer order. Existing single-size listings remain unchanged.'));
  const editor=el('div','cx-size-editor-body'), rows=el('div','cx-size-rows');const templates=el('div','cx-size-tools');const fashion=btn('Clothing: S / M / L / XL'), food=btn('Food: Small / Medium / Large'), add=btn('+ Add custom size');templates.append(fashion,food,add);editor.append(templates,rows,el('p','cx-size-note','Optional photo: the same selected file is uploaded separately for each size. You can change it per size later. Original price discounts can be set after publishing.'));box.append(editor);f.querySelector('.form-grid').after(box);
  f.cxSizeGroup=seed?.sizeGroup||(crypto.randomUUID?.()||[...crypto.getRandomValues(new Uint8Array(16))].map((b,i)=>((i===6?(b&15)|64:i===8?(b&63)|128:b).toString(16).padStart(2,'0'))).join('').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5'));f.cxSizeSeed=seed||null;
  const simple=['price','oldPrice','stock'].map(n=>f.elements[n]);const switchMode=()=>{const service=f.querySelector('[name=type]').value==='Service';if(service)toggle.checked=false;box.hidden=service;editor.hidden=!toggle.checked;for(const n of simple){n.disabled=toggle.checked||(n.name==='stock'&&service);n.closest('label').hidden=n.disabled;}for(const n of rows.querySelectorAll('input'))n.disabled=!toggle.checked;};
  const fill=labels=>{if([...rows.querySelectorAll('input')].some(n=>n.value!=='' )&&!confirm('Replace the size rows you have entered?'))return;rows.replaceChildren();for(const l of labels)sizeRow(rows,l);switchMode();};
  fashion.onclick=()=>fill(['S','M','L','XL']);food.onclick=()=>fill(['Small','Medium','Large']);add.onclick=()=>{sizeRow(rows);switchMode();};toggle.onchange=switchMode;f.querySelector('[name=type]').addEventListener('change',switchMode);sizeRow(rows);switchMode();
  if(seed){$s('modalTitle').textContent='Add sizes · '+title(seed);box.querySelector('h3').textContent='Add sizes to this product';}
 }
 openListing=function(id=''){const result=origListing(id);if($s('listingForm'))setupListing();return result;};
 async function saveSizes(f){
  if(!canSell()||profile?.suspended||profile?.seller_review!=='approved')throw Error('Administrator-approved seller access is required.');
  const account=user.id, epoch=authEpoch, d=new FormData(f), v=k=>String(d.get(k)||'').trim(), base=v('name');
  // Disabled locked selects are mirrored by hidden fields for the original form contract.
  if(v('type')!=='Product'||!getBusiness(v('businessId'))||!base||!v('description'))throw Error('Complete the product title, business and description.');
  const labels=d.getAll('sizeLabel'),prices=d.getAll('sizePrice'),stocks=d.getAll('sizeStock');
  if(!labels.length||labels.length>12||labels.length!==prices.length||labels.length!==stocks.length)throw Error('Add 1 to 12 valid size rows.');
  const used=new Set(state.products.filter(p=>p.businessId===v('businessId')&&p.sizeGroup===f.cxSizeGroup).map(p=>p.sizeLabel.toLocaleLowerCase('en-ZA')));
  const rows=labels.map((raw,i)=>{const size=String(raw).trim(),price=Number(prices[i]),stock=Number(stocks[i]),name=base+' — '+size;const key=size.toLocaleLowerCase('en-ZA');if(!size||size.length>30||/[\u0000-\u001f\u007f]/.test(size)||name.length>100||used.has(key)||String(prices[i]).trim()===''||String(stocks[i]).trim()===''||!Number.isFinite(price)||price<0||price>1000000||Math.abs(price*100-Math.round(price*100))>1e-6||!Number.isInteger(stock)||stock<0||stock>100000)throw Error('Check size labels (unique, up to 30 characters), total title length (100), price and stock.');used.add(key);return {business_id:v('businessId'),name,type:'Product',category:v('category'),price,old_price:0,stock,description:v('description'),active:v('active')==='yes',image_path:'',size_group:f.cxSizeGroup,size_label:size};});
  // Avoid uploading before discovering that the migration is missing.
  check(await db.from('products').select('size_group,size_label').limit(1));
  const paths=[];let attempted=false;
  try{for(const row of rows){if(epoch!==authEpoch||user?.id!==account)throw Error('Account changed. Sign in again.');row.image_path=await uploadImage(d.get('image'));if(row.image_path)paths.push(row.image_path);}if(epoch!==authEpoch||user?.id!==account)throw Error('Account changed. Sign in again.');attempted=true;const res=await db.from('products').insert(rows).select('id');if(res.error)throw res.error;if(!Array.isArray(res.data)||res.data.length!==rows.length)throw Error('Publication result uncertain. Refresh inventory before trying again.');}
  catch(e){if(!attempted&&epoch===authEpoch&&user?.id===account)for(const p of paths)await removeImage(p);throw Error((e.message||'Publication failed')+(attempted?' Refresh inventory before retrying; existing size labels cannot be duplicated.':''));}
  if(epoch!==authEpoch)return;closeModal();notify(`${rows.length} size option(s) submitted for administrator review.`);await refresh();
 }
 // v2: show errors inside the top-layer dialog, not just in the page toast.
 function listingStatus(f,message,kind='error'){
  if(!f?.isConnected)return;
  let node=f.querySelector('.cx-publish-status');
  if(!node){node=el('div','cx-publish-status');node.style.cssText='padding:12px 14px;border:1px solid;border-radius:6px;font:500 14px/1.5 Segoe UI,Arial,sans-serif;overflow-wrap:anywhere';const submit=(f.querySelector('button[type="submit"]')||f.querySelector('button:not([type])'));if(submit)submit.before(node);else f.append(node);}
  node.setAttribute('role',kind==='error'?'alert':'status');node.setAttribute('aria-live',kind==='error'?'assertive':'polite');node.dataset.kind=kind;node.style.background=kind==='error'?'#fff2f0':'#edf5ef';node.style.color=kind==='error'?'#8b2925':'#214c38';node.style.borderColor=kind==='error'?'#e0a49e':'#b6d0bf';node.textContent=message;node.hidden=false;
 }
 function publicationError(e){
  const code=String(e?.code||'');const msg=String(e?.message||'The request failed. Please try again.');
  if(/size_group|size_label|schema cache/i.test(msg)&&(/column|schema cache|does not exist/i.test(msg)||['42703','PGRST204'].includes(code)))return 'Product sizes are not set up in Supabase. Run product-sizes-upgrade.sql in the same project as config.js, then reload the website. '+msg;
  if(code==='42501'||/row.level security|permission denied/i.test(msg))return 'Publication was refused by Supabase. Check that your seller account is approved, not suspended, and owns the selected business. Do not disable database security. '+msg;
  if(code==='23505')return 'This listing conflicts with an existing record. Refresh your inventory before retrying. '+msg;
  return msg+(code?' (Error '+code+')':'');
 }
 if(IS_SELLER){
  // Native HTML validation can stop a submit before the original handler fires.
  // Keep native validation and show the first invalid field in the form as well.
  let validationForm=null;
  document.addEventListener('invalid',event=>{const input=event.target,f=input.form;if(!f||!['listingForm','businessForm'].includes(f.id)||validationForm===f)return;validationForm=f;setTimeout(()=>{validationForm=null;},0);const label=input.closest('label');const field=label?.childNodes[0]?.textContent?.trim()||input.name||'Required field';listingStatus(f,field+': '+(input.validationMessage||'Please complete this field.'));},true);
  for(const name of ['input','change'])document.addEventListener(name,event=>{const f=event.target.form;if(!f||!['listingForm','businessForm'].includes(f.id))return;const node=f.querySelector('.cx-publish-status');if(node?.dataset.kind==='error')node.hidden=true;});
 }
 sellerSubmit=async function(f){
  if(!['listingForm','businessForm'].includes(f.id))return origSubmit(f);
  const submit=(f.querySelector('button[type="submit"]')||f.querySelector('button:not([type])')),caption=submit?.textContent;
  listingStatus(f,f.id==='listingForm'?'Saving listing for review… Please do not close this window.':'Saving business profile…','progress');
  if(submit){submit.textContent='Saving…';submit.disabled=true;}
  try{
   if(!canSell()||profile?.suspended||profile?.seller_review!=='approved')throw Error('Your seller account must be approved by an administrator before publishing.');
   if(f.id==='listingForm'&&$s('cxSizeToggle')?.checked)await saveSizes(f);else await origSubmit(f);
  }catch(e){listingStatus(f,publicationError(e));const node=f.querySelector('.cx-publish-status');if(node?.isConnected)node.scrollIntoView({block:'nearest'});throw e;}
  finally{if(submit?.isConnected){submit.textContent=caption;submit.disabled=false;}}
 };
 if(IS_SELLER){
  function filter(){const q=$s('cxInventorySearch')?.value.trim().toLowerCase()||'';for(const row of $s('sellerInventory')?.querySelectorAll('.portal-line')||[])row.hidden=!!q&&!row.textContent.toLowerCase().includes(q);}
  renderSeller=function(){origSeller();const host=$s('sellerInventory');if(!host)return;if(!$s('cxInventorySearch')){const bar=el('div','cx-inventory-tools');const lab=el('label','','Search your inventory');const input=el('input','field');input.type='search';input.id='cxInventorySearch';input.placeholder='Product, size or category';lab.append(input);bar.append(lab);host.before(bar);input.oninput=filter;}for(const row of host.querySelectorAll('.portal-line')){const edit=row.querySelector('[data-action="editListing"]'),p=edit&&getProduct(edit.dataset.id);if(!grouped(p)||p.adminHidden)continue;const b=btn('+ Add sizes');b.addEventListener('click',()=>{if(busy||!canSell()||profile?.suspended||profile?.seller_review!=='approved')return notify('Approved seller access is required.');origListing();setupListing(p);});row.querySelector('.actions')?.prepend(b);}filter();};
  // Keep the original links and controls, grouping them visually without changing their hooks.
  const nav=document.querySelector('.header .nav-row');if(nav){const group=(label,nodes)=>{if(!nodes.length)return;const block=el('div','cx-seller-nav-group');block.append(el('span','cx-seller-nav-label',label),...nodes);nav.append(block);};const links=[...nav.children];const match=regex=>links.filter(x=>regex.test(x.getAttribute('href')||''));const acct=links.filter(x=>x.id==='accountButton');group('Account',acct);group('Workspace',match(/^#/));group('Commerce',match(/^(trust|delivery|finance|business-finance|bookings)\.html/));group('Community & settings',match(/^(community|profiles|feed|security)\.html/));}
 }else{
  card=function(p){const html=origCard(p);if(!grouped(p))return html;const t=document.createElement('template');t.innerHTML=html;const root=t.content.querySelector('.product-card');if(!root)return html;const choices=siblings(p);const name=root.querySelector('.product-title');if(name)name.textContent=title(p);const add=root.querySelector('.card-actions [data-action="add"]');if(add){add.dataset.action='detail';add.disabled=false;add.textContent='Choose size';}const compare=root.querySelector('[data-action=toggleCompare]');if(compare)compare.setAttribute('aria-label','Compare size '+p.sizeLabel);const stock=root.querySelector('.stock');if(stock){stock.textContent=`${choices.length} size option(s) · ${choices.filter(available).length} in stock`;stock.classList.toggle('out',!choices.some(available));}for(const badge of root.querySelectorAll('.product-body .badge'))if(/% off$/.test(badge.textContent))badge.remove();const priceNode=root.querySelector('.price');if(priceNode&&choices.length){const prices=choices.map(x=>x.price),lo=Math.min(...prices),hi=Math.max(...prices);priceNode.textContent=lo===hi?rand(lo):rand(lo)+' – '+rand(hi);priceNode.parentElement.querySelector('.old-price')?.remove();}return root.outerHTML;};
  openDetail=function(id,selected=false){const p=getProduct(id);const result=origDetail(id);if(!grouped(p)||p.active===false||p.adminHidden)return result;const detail=$s('modalBody')?.querySelector('.detail-grid .stack');if(!detail)return result;const box=el('fieldset','cx-size-picker');box.append(el('legend','',selected?'Selected size: '+p.sizeLabel:'Choose your size'));const choices=el('div','cx-size-options');for(const x of siblings(p)){const b=btn(`${x.sizeLabel} · ${rand(x.price)}${x.stock?'':' · Sold out'}`,'btn cx-size-option');b.disabled=!available(x);b.setAttribute('aria-pressed',String(selected&&x.id===p.id));b.onclick=()=>openDetail(x.id,true);choices.append(b);}box.append(choices);const actions=detail.querySelector('.actions');if(actions)actions.before(box);else detail.append(box);if(!selected){for(const b of detail.querySelectorAll('[data-action="add"],[data-action="buy"]'))b.disabled=true;}return result;};
 }
 if(ready&&!catalogueError)render();
})();
