'use strict';
window.ConnexPush=(()=>{
 const KEY='connex-push-owner-v1';
 let state=null, cleanup=Promise.resolve();
 const current=s=>state===s;
 function owner(){try{return localStorage.getItem(KEY);}catch{return null;}}
 function setOwner(id){if(id)localStorage.setItem(KEY,id);else localStorage.removeItem(KEY);}
 function workerURL(){return new URL('connex-push-sw.js',location.href).href;}
 function scopeURL(){return new URL('./',location.href).href;}
 function ownWorker(reg){const w=reg?.active||reg?.waiting||reg?.installing;return reg?.scope===scopeURL()&&w?.scriptURL===workerURL();}
 function decode(s){const raw=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4));return Uint8Array.from(raw,c=>c.charCodeAt(0));}
 function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
 function btn(text,handler){const e=el('button','cp-button',text);e.type='button';e.addEventListener('click',handler);return e;}
 function show(s,text){if(current(s))s.status.textContent=text;}
 function controls(s,on){if(!current(s))return;s.enabled=on;s.enable.disabled=s.busy||!s.reg||on||window.Notification?.permission==='denied';s.disable.disabled=s.busy||!s.sub;s.all.disabled=s.busy;}
 async function rpc(s,name,args={}){const {data,error}=await s.client.rpc(name,args);if(error)throw Error(error.message||'Database request failed.');return data;}
 async function localOff(reg,sub){if(!navigator.serviceWorker)return true;let ok=true;try{if(!reg){reg=await navigator.serviceWorker.getRegistration(scopeURL());if(!ownWorker(reg))return true;}sub=sub||await reg.pushManager.getSubscription();if(sub){await sub.unsubscribe();if(await reg.pushManager.getSubscription())ok=false;}for(const n of await reg.getNotifications({tag:'connex-social'}))n.close();}catch{ok=false;}if(ok)try{setOwner(null);}catch{}return ok;}
 function reset(signedOut=false){const old=state;state=null;old?.ui.remove();if(signedOut&&owner()&&'serviceWorker' in navigator){cleanup=cleanup.catch(()=>{}).then(()=>localOff(old?.reg,old?.sub));}}
 async function prepare(s){try{
   await cleanup;if(!current(s))return;
   if(!window.isSecureContext||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('Push is unavailable here. Use HTTPS and a supported browser. On iPhone/iPad open the installed Home Screen app.');
   const key=window.CONNEX_PUSH_PUBLIC_KEY||'';
   if(!/^[A-Za-z0-9_-]{87}$/.test(key)||decode(key)[0]!==4)throw Error('Push delivery is not configured yet. In-app notifications still work.');
   // Do not replace any other service worker/PWA.
   const existing=await navigator.serviceWorker.getRegistration(scopeURL());
   if(existing&&!ownWorker(existing))throw Error('An existing service worker manages this site. Merge the push handler into it before enabling push.');
   const reg=existing||await navigator.serviceWorker.register(workerURL(),{scope:scopeURL()});
   if(!ownWorker(reg))throw Error('Unexpected service worker.');
   if(!reg.active){const ready=await navigator.serviceWorker.ready;if(!ownWorker(ready))throw Error('Unexpected active service worker.');}
   if(!current(s))return;s.reg=reg;s.key=decode(key);
   s.sub=await reg.pushManager.getSubscription();if(!current(s))return;
   if(s.sub&&owner()!==s.id){if(!await localOff(reg,s.sub))throw Error('Could not remove an old browser subscription. Clear this site’s notification permissions before continuing.');s.sub=null;}
   if(!current(s))return;
   const on=!!s.sub&&await rpc(s,'connex_push_status',{p_endpoint:s.sub.endpoint});
   if(!current(s))return;
   if(s.sub&&!on){if(!await localOff(reg,s.sub))throw Error('Could not clear inactive subscription. Use browser site settings.');s.sub=null;}
   if(!current(s))return;
   show(s,on?'Enabled on this device. Alerts may arrive within a few minutes.':window.Notification?.permission==='denied'?'Notifications blocked. Allow notifications in browser site settings, then reload.':'Off on this device. You can enable private lock-screen alerts below.');controls(s,on);
 }catch(e){if(current(s)){s.reg=null;show(s,e.message);s.enable.disabled=true;s.disable.disabled=!s.sub;}}}
 function enable(s){if(!current(s)||s.busy||!s.reg||s.enabled)return;s.busy=true;controls(s,false);
   // Subscribe directly from the click handler (required by Safari and other browsers).
   let request;try{request=s.reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:s.key});}catch(e){request=Promise.reject(e);}
   (async()=>{let sub;try{sub=await request;if(!current(s)){await sub.unsubscribe();return;}s.sub=sub;const j=sub.toJSON();if(!j.keys?.p256dh||!j.keys?.auth)throw Error('Browser did not supply encryption keys.');setOwner(s.id);await rpc(s,'connex_push_enable',{p_endpoint:sub.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth});if(!current(s)){await localOff(s.reg,sub);return;}s.enabled=true;show(s,'Enabled on this device. New social activity can arrive even when this tab is closed.');}catch(e){if(sub)await localOff(s.reg,sub);if(current(s)){s.sub=null;s.enabled=false;show(s,window.Notification?.permission==='denied'?'Permission denied. Change browser site settings to enable alerts.':e.message);}}finally{s.busy=false;controls(s,s.enabled);}})();
 }
 async function disable(s,all=false){if(!current(s)||s.busy)return;s.busy=true;controls(s,s.enabled);let server=false,local=false;
  try{await rpc(s,'connex_push_disable',{p_endpoint:s.sub?.endpoint||'',p_all:all});server=true;}catch{show(s,'Could not reach the server. Trying to remove this browser subscription.');}
  local=await localOff(s.reg,s.sub);if(!current(s))return;s.sub=local?null:s.sub;s.enabled=!server&&!local&&s.enabled;s.busy=false;controls(s,s.enabled);
  show(s,server?(all?'All registered devices disabled.':'Push disabled on this device.')+(local?'':' Browser cleanup failed; review site settings.'):(local?'Local alerts disabled, but server removal could not be confirmed. Retry Disable all devices when online.':'Could not disable alerts. Turn off notifications in browser site settings and retry.'));
 }
 async function beforeSignout(){const s=state;if(!s||!s.sub)return;const results=await Promise.allSettled([rpc(s,'connex_push_disable',{p_endpoint:s.sub.endpoint,p_all:false}),localOff(s.reg,s.sub)]);if(results[0].status==='rejected'&&(results[1].status==='rejected'||results[1].value!==true))alert('Push cleanup failed. Disable this site’s notifications in browser settings, especially on a shared device.');}
 function mount(client,session,admin){if(admin||!session?.user?.id)return;const dialog=document.getElementById('connexNotificationPanel');if(!dialog)return;
  const s={client,id:session.user.id,reg:null,sub:null,busy:false,enabled:false};state=s;
  const ui=s.ui=el('details','cp-settings');ui.append(el('summary','cp-summary','Phone & desktop push notifications'));const content=el('div','cp-content');content.append(el('p','cp-explain','Optional alerts outside the website. Lock-screen messages never include names or post content.'));s.status=el('p','cp-status','Checking this device…');s.status.setAttribute('role','status');content.append(s.status);
  const buttons=el('div','cp-buttons');s.enable=btn('Enable on this device',()=>enable(s));s.disable=btn('Disable this device',()=>disable(s));s.all=btn('Disable all devices',()=>{if(confirm('Turn off push notifications on every registered device?'))disable(s,true);});s.enable.disabled=true;s.disable.disabled=true;buttons.append(s.enable,s.disable,s.all);content.append(buttons);content.append(el('p','cp-help','On iPhone/iPad, add Plaude Connex to your Home Screen first. On shared devices, disable push before signing out from another portal.'));ui.append(content);const actions=dialog.querySelector('.cn-actions');if(actions)actions.after(ui);else dialog.append(ui);prepare(s);
 }
 return {mount,reset,beforeSignout};
})();
