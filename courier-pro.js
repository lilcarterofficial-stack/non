/* Plaude Connex | Courier workspace enhancement. Presentation only. */
'use strict';
(() => {
 const q=new URLSearchParams(location.search), mode=q.get('mode');
 if (['customer','seller','admin'].includes(mode)) return;
 const $=id=>document.getElementById(id), workspace=$('workspace'), content=$('content'), tabs=workspace?.querySelector('.tabs');
 if(!workspace||!content||!tabs||!$('jobsTab')||!$('refresh')||!$('paging')||document.querySelector('.cp-shell')) return;
 document.body.classList.add('cp-mode');
 const create=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 const button=(text,cls)=>{const b=create('button',cls,text);b.type='button';return b;};
 const header=document.querySelector('header .top');
 const menu=button('☰  Menu','cp-menu');menu.setAttribute('aria-controls','cp-nav');menu.setAttribute('aria-expanded','false');
 if(header)header.append(menu);
 const shell=create('div','cp-shell'), side=create('aside','cp-sidebar'), main=create('div','cp-main');side.id='cp-nav';side.setAttribute('aria-label','Courier navigation');
 const heading=create('div','cp-side-heading');heading.append(create('span','cp-eyebrow','COURIER WORKSPACE'),create('strong','','Delivery operations'));side.append(heading);
 const notif=tabs.querySelector('[data-tab="notifications"]');
 $('jobsTab').prepend(create('span','cp-nav-icon','▤'));if(notif)notif.prepend(create('span','cp-nav-icon','◉'));
 // Move the original tabs, not copies. Existing event handlers are retained.
 side.append(tabs);tabs.append(create('div','cp-nav-divider'));
 const navLink=(text,href,icon)=>{const a=create('a','cp-nav-link');a.href=href;a.append(create('span','cp-nav-icon',icon),document.createTextNode(text));return a;};
 side.append(create('div','cp-side-label','CONNECTED WORKSPACES'),navLink('Delivery charges','finance.html?mode=courier','▥'),navLink('Security & privacy','security.html','◇'),navLink('Help & policies','policies.html','?'),navLink('Marketplace','marketplace.html','↗'));
 const tip=create('div','cp-side-tip');tip.append(create('strong','','Secure handover'),create('p','','Collect only ready orders. Enter the customer’s PIN only at physical handover.'));side.append(tip);
 const bar=create('div','cp-heading');const title=create('div');title.append(create('span','cp-eyebrow','DELIVERY MANAGEMENT'),create('h2','','My deliveries'),create('p','','Manage assigned jobs and confirm secure handovers.'));bar.append(title);const refresh=button('↻ Refresh','btn cp-refresh');refresh.addEventListener('click',()=>$('refresh').click());bar.append(refresh);
 const summaries=create('section','cp-summaries');summaries.setAttribute('aria-label','Current delivery page summary');const summaryHeading=create('div','cp-summary-head');summaryHeading.append(create('strong','','Delivery snapshot'),create('span','','Current page only'));summaries.append(summaryHeading);
 const cards=create('div','cp-summary-grid');summaries.append(cards);
 const metrics=[['ready','Ready for pickup','Seller marked ready'],['waiting','Waiting for seller','Assigned, not ready'],['picked up','In transit','Collected by courier'],['delivered','Delivered','PIN-confirmed handovers']];
 const counters={}; for(const [key,name,hint] of metrics){const b=button('','cp-metric');const value=create('strong','cp-metric-value','0');b.append(create('span','cp-metric-label',name),value,create('small','',hint));b.addEventListener('click',()=>{filter.value=key;apply();});cards.append(b);counters[key]=value;}
 const tools=create('div','cp-tools'), searchWrap=create('label','cp-field'), filterWrap=create('label','cp-field');searchWrap.append(create('span','','Search deliveries'));const search=create('input');search.type='search';search.placeholder='Business, order ID or pickup point';search.autocomplete='off';searchWrap.append(search);filterWrap.append(create('span','','Delivery status'));const filter=create('select');for(const [v,n] of [['all','All deliveries'],['ready','Ready for pickup'],['waiting','Waiting for seller'],['picked up','In transit'],['delivered','Delivered'],['cancelled','Cancelled'],['other','Other']]){const opt=create('option','',n);opt.value=v;filter.append(opt);}filterWrap.append(filter);const reset=button('Clear filters','btn cp-clear');reset.addEventListener('click',()=>{search.value='';filter.value='all';apply();});tools.append(searchWrap,filterWrap,reset);
 const result=create('p','cp-result');result.setAttribute('role','status');const noMatches=create('div','panel cp-no-match','No deliveries match your filters. Clear filters or check another page.');noMatches.hidden=true;
 main.append(bar,summaries,tools,result,noMatches,content,$('paging'));shell.append(side,main);workspace.append(shell);
 const norm=s=>String(s||'').trim().toLowerCase().replaceAll('_',' ');
 function jobs(){return [...content.querySelectorAll('.grid > article.panel')].filter(a=>a.querySelector('.pill')&&a.querySelector('.detail'));}
 function field(a,name){return [...a.querySelectorAll('.detail > div')].find(d=>norm(d.querySelector('span')?.textContent)===name)?.querySelector('strong')?.textContent||'';}
 function stage(a){const s=norm(a.querySelector('.pill')?.textContent);return s==='assigned'?(norm(field(a,'order status'))==='ready'?'ready':'waiting'):['picked up','delivered','cancelled'].includes(s)?s:'other';}
 function decorate(a){if(a.dataset.cpDecorated)return;a.dataset.cpDecorated='1';const s=stage(a);a.dataset.cpStage=s;const pill=a.querySelector('.pill');if(pill)pill.classList.add('cp-stage');
  if(s==='cancelled'||s==='other')return;
  const progress=create('ol','cp-progress');progress.setAttribute('aria-label','Delivery progress');const step=s==='delivered'?2:s==='picked up'?1:0;
  ['Assigned','Picked up','Delivered'].forEach((n,i)=>{const li=create('li',i<step||s==='delivered'?'done':i===step?'current':'');if(i===step&&s!=='delivered')li.setAttribute('aria-current','step');li.append(create('span','cp-dot',i<step||s==='delivered'?'✓':String(i+1)),create('span','',n));progress.append(li);});a.querySelector('.detail')?.before(progress);
  const action=a.querySelector('[data-action="pickup"],form[data-form="deliver"]');if(action){const box=create('div','cp-action-label',s==='ready'?'NEXT STEP · PICKUP':s==='waiting'?'WAITING FOR SELLER':'NEXT STEP · HANDOVER');action.before(box);}
 }
 function isJobs(){return $('jobsTab').getAttribute('aria-pressed')==='true'||(!$('jobsTab').hasAttribute('aria-pressed')&&q.get('tab')!=='notifications');}
 function apply(){const visible=isJobs()&&!workspace.hidden;[summaries,tools,result].forEach(e=>e.hidden=!visible);noMatches.hidden=true;title.querySelector('h2').textContent=isJobs()?'My deliveries':'Notifications';title.querySelector('p').textContent=isJobs()?'Manage assigned jobs and confirm secure handovers.':'Review your delivery and marketplace updates.';if(!visible)return;
  const rows=jobs(), counts={ready:0,waiting:0,'picked up':0,delivered:0};let shown=0;const term=norm(search.value);
  for(const a of rows){decorate(a);const s=stage(a);if(s in counts)counts[s]++;const hay=norm([a.querySelector('h3')?.textContent,a.querySelector('.meta')?.textContent,field(a,'pickup point'),field(a,'handover location')].join(' '));const match=(filter.value==='all'||s===filter.value)&&(!term||hay.includes(term));a.hidden=!match;if(match)shown++;}
  for(const k in counters)counters[k].textContent=String(counts[k]);result.textContent=`Showing ${shown} of ${rows.length} deliveries on this page. Use Previous / Next to browse more.`;noMatches.hidden=!(rows.length&&shown===0);
 }
 search.addEventListener('input',apply);filter.addEventListener('change',apply);
 let scheduled=false;function schedule(){if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;apply();});}
 // Observe only original content replacement (not descendants we decorate).
 new MutationObserver(schedule).observe(content,{childList:true});new MutationObserver(()=>{menu.hidden=workspace.hidden;if(workspace.hidden){setMenu(false);search.value='';filter.value='all';}schedule();}).observe(workspace,{attributes:true,attributeFilter:['hidden']});new MutationObserver(schedule).observe($('jobsTab'),{attributes:true,attributeFilter:['aria-pressed']});
 function setMenu(open){side.classList.toggle('cp-open',open);menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'✕  Close':'☰  Menu';}
 menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));side.addEventListener('click',e=>{if(e.target.closest('a,button'))setMenu(false);});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){setMenu(false);menu.focus();}});document.addEventListener('click',e=>{if(!side.contains(e.target)&&!menu.contains(e.target)&&menu.getAttribute('aria-expanded')==='true')setMenu(false);});
 menu.hidden=workspace.hidden;apply();
})();
