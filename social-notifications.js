'use strict';
// Uses the existing feed's authenticated client. No new session or service key.
window.ConnexSocialNotifications=(()=>{
 const $=id=>document.getElementById(id);
 const types={
  'social-follow':{icon:'👤',verb:' followed your profile.',section:'Student Network',url:'profiles.html'},
  'social-like':{icon:'♥',verb:' liked your post.',section:'My posts',tab:'posts'},
  'social-comment':{icon:'💬',verb:' commented on your post.',section:'My posts',tab:'posts'},
  'social-story-view':{icon:'◉',verb:' viewed your story.',section:'My stories',tab:'stories'},
  'social-post-approved':{icon:'✓',section:'My posts',tab:'posts'},
  'social-story-approved':{icon:'✓',section:'My stories',tab:'stories'}
 };
 let state=null,seq=0;
 function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
 function button(text,cls,fn){const b=node('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;}
 const valid=s=>state===s;
 function date(value){const d=new Date(value);return Number.isFinite(+d)?d.toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg',dateStyle:'medium',timeStyle:'short'})+' SAST':'';}
 function status(s,text){if(valid(s))s.status.textContent=text;}
 function close(s){if(s.dialog.open)s.dialog.close();s.bell.setAttribute('aria-expanded','false');}
 function reset(){const s=state;state=null;seq++;if(!s)return;clearInterval(s.timer);clearTimeout(s.toastTimer);if(s.channel)Promise.resolve(s.client.removeChannel(s.channel)).catch(()=>{});s.bell.removeEventListener('click',s.open);s.bell.removeAttribute('aria-expanded');s.bell.removeAttribute('aria-haspopup');s.bell.removeAttribute('aria-controls');s.bell.removeAttribute('aria-label');s.badge.remove();s.dialog.remove();s.toast.remove();document.removeEventListener('visibilitychange',s.wake);window.removeEventListener('focus',s.wake);}
 function mount(client,session,admin){reset();const bell=$('notificationLink');if(!bell||!session?.user?.id)return;
  const s={client,id:session.user.id,admin,bell,channel:null,live:false,filter:'all',limit:30,count:null,refreshing:false,again:false,writing:false,fingerprint:null};state=s;
  s.badge=node('span','cn-badge');s.badge.hidden=true;s.badge.setAttribute('aria-hidden','true');bell.append(s.badge);bell.setAttribute('aria-haspopup','dialog');bell.setAttribute('aria-expanded','false');bell.setAttribute('aria-controls','connexNotificationPanel');bell.setAttribute('aria-label','Notifications');
  const d=s.dialog=node('dialog','cn-dialog');d.id='connexNotificationPanel';d.setAttribute('aria-labelledby','cn-title');
  const head=node('div','cn-head'),title=node('h2',null,'Notifications');title.id='cn-title';head.append(title,button('Close','cn-close',()=>close(s)));d.append(head);
  const meta=node('div','cn-meta');s.connection=node('span','cn-connection','Connecting…');s.summary=node('span','cn-summary','Checking unread…');meta.append(s.connection,s.summary);d.append(meta);
  const filters=node('div','cn-filters');s.filters=new Map();for(const [v,label] of [['all','All'],['unread','Unread'],['social','Social']]){const b=button(label,'cn-filter',()=>{s.filter=v;s.limit=30;s.fingerprint=null;for(const [key,el] of s.filters)el.setAttribute('aria-pressed',String(key===v));s.list.replaceChildren();status(s,'Loading notifications…');refresh(s);});b.setAttribute('aria-pressed',String(v==='all'));s.filters.set(v,b);filters.append(b);}d.append(filters);
  const actions=node('div','cn-actions');s.readAll=button('Mark all as read','cn-action',()=>mark(s,null));s.readAll.disabled=true;actions.append(s.readAll,button('Refresh','cn-action',()=>refresh(s)));d.append(actions);
  s.status=node('p','cn-status');s.status.setAttribute('role','status');d.append(s.status);s.list=node('div','cn-list');d.append(s.list);
  s.more=button('Show older notifications','cn-more',()=>{s.limit=Math.min(90,s.limit+30);refresh(s);});s.more.hidden=true;d.append(s.more);
  const full=node('a','cn-full','Open full notification centre ↗');full.href=bell.getAttribute('href')||'delivery.html?tab=notifications';full.addEventListener('click',()=>{full.href=bell.href;});d.append(full);document.body.append(d);
  d.addEventListener('close',()=>{if(valid(s))bell.setAttribute('aria-expanded','false');});
  s.toast=node('div','cn-toast');s.toast.setAttribute('role','status');s.toast.hidden=true;document.body.append(s.toast);
  s.open=e=>{e.preventDefault();if(!valid(s))return;if(!d.open){d.showModal();bell.setAttribute('aria-expanded','true');full.href=bell.href;refresh(s);}else close(s);};bell.addEventListener('click',s.open);
  s.wake=()=>{if(!document.hidden)refresh(s);};document.addEventListener('visibilitychange',s.wake);window.addEventListener('focus',s.wake);
  try{s.channel=client.channel('connex-social-inbox-'+s.id+'-'+(++seq)).on('postgres_changes',{event:'*',schema:'public',table:'connex_notifications',filter:'recipient_id=eq.'+s.id},()=>refresh(s)).subscribe(event=>{if(!valid(s))return;s.live=event==='SUBSCRIBED';s.connection.textContent=s.live?'Live updates':'Automatic refresh';if(s.live)refresh(s);});}catch{s.connection.textContent='Automatic refresh';}
  s.timer=setInterval(s.wake,15000);refresh(s);
 }
 function updateCount(s,n){if(!valid(s))return;const old=s.count;s.count=n;s.badge.hidden=n===0;s.badge.textContent=n>99?'99+':String(n);s.bell.setAttribute('aria-label',`Notifications, ${n} unread`);s.summary.textContent=`${n} unread`;s.readAll.disabled=s.writing||n===0;
  if(old!==null&&n>old&&!document.hidden&&!s.dialog.open){s.toast.textContent='You have new Plaude Connex activity.';s.toast.hidden=false;clearTimeout(s.toastTimer);s.toastTimer=setTimeout(()=>{if(valid(s))s.toast.hidden=true;},3500);}
 }
 function render(s,rows,names){const key=JSON.stringify([s.filter,rows,names]);if(s.fingerprint===key)return;s.fingerprint=key;const frag=document.createDocumentFragment();if(!rows.length)frag.append(node('p','cn-empty',s.filter==='unread'?'You’re all caught up.':'No notifications yet.'));
  for(const r of rows){const t=types[r.destination];const row=node('article','cn-row'+(r.read_at?'':' cn-unread'));const symbol=node('div','cn-symbol',t?.icon||'●');symbol.setAttribute('aria-hidden','true');const text=node('div','cn-text');text.append(node('strong','cn-title',r.title));const actor=names?.[String(r.id)];text.append(node('p','cn-body',t?.verb&&typeof actor==='string'?actor+t.verb:r.body),node('time','cn-time',date(r.created_at)));
   const controls=node('div','cn-row-actions');if(!r.read_at)controls.append(button('Mark read','cn-mini',()=>mark(s,r.id)));if(t?.url){const link=node('a','cn-mini',t.section+' ↗');link.href=t.url;controls.append(link);}else if(t?.tab&&!s.admin){controls.append(button(t.section,'cn-mini',()=>{close(s);const el=t.tab==='posts'?document.querySelector('#tabs [data-view="mine"]'):document.querySelector('#storiesHost [data-story-act="mode-mine"]');if(el){el.click();el.scrollIntoView({block:'center'});}}));}text.append(controls);row.append(symbol,text);if(!r.read_at){const dot=node('i','cn-dot');dot.setAttribute('aria-label','Unread');row.append(dot);}frag.append(row);
  }s.list.replaceChildren(frag);
 }
 async function refresh(s){if(!valid(s))return;if(s.refreshing||s.writing){s.again=true;return;}s.refreshing=true;try{
   const r=await s.client.from('connex_notifications').select('id',{count:'exact',head:true}).eq('recipient_id',s.id).is('read_at',null);if(!valid(s))return;if(r.error)throw r.error;updateCount(s,r.count??0);if(!s.live)s.connection.textContent='Automatic refresh';
   if(!s.dialog.open)return;
   const filter=s.filter,limit=s.limit;let q=s.client.from('connex_notifications').select('id,title,body,destination,created_at,read_at').eq('recipient_id',s.id);if(filter==='unread')q=q.is('read_at',null);if(filter==='social')q=q.like('destination','social-%');const result=await q.order('created_at',{ascending:false}).order('id',{ascending:false}).range(0,limit);if(!valid(s))return;if(result.error)throw result.error;const rows=(result.data||[]).slice(0,limit);let names={};const ids=rows.filter(x=>types[x.destination]?.verb).map(x=>String(x.id));if(ids.length){try{const details=await s.client.rpc('connex_social_notification_details',{p_ids:ids});if(!details.error&&details.data&&typeof details.data==='object')names=details.data;}catch{/* generic inbox messages remain usable */}}
   if(!valid(s)||filter!==s.filter||limit!==s.limit)return;render(s,rows,names);s.more.hidden=(result.data||[]).length<=limit||limit>=90;status(s,limit>=90&&(result.data||[]).length>limit?'Showing the latest 90. Open the full notification centre for older alerts.':'');
  }catch{if(valid(s)){s.connection.textContent='Updates unavailable · retrying';status(s,'Could not load notifications. Check your connection and database migration.');}}
  finally{if(valid(s)){s.refreshing=false;if(s.again){s.again=false;queueMicrotask(()=>refresh(s));}}}
 }
 async function mark(s,id){if(!valid(s)||s.writing)return;s.writing=true;s.readAll.disabled=true;try{let q=s.client.from('connex_notifications').update({read_at:new Date().toISOString()}).eq('recipient_id',s.id).is('read_at',null);if(id!==null)q=q.eq('id',id);const r=await q;if(r.error)throw r.error;}catch{status(s,'Could not mark notifications as read. Try again.');}finally{if(valid(s)){s.writing=false;refresh(s);}}}
 return {mount,reset};
})();
