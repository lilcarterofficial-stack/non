'use strict';
// No caching, authentication tokens, personal information, or arbitrary navigation.
self.addEventListener('push',event=>{
 let payload;try{payload=event.data?.json();}catch{return;}
 if(payload?.kind!=='social')return;
 event.waitUntil(self.registration.showNotification('Plaude Connex',{
  body:'You have new social activity. Open Plaude Connex to view your notifications.',
  icon:new URL('connex-push-icon-192.png',self.registration.scope).href,
  tag:'connex-social',renotify:false
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=new URL('feed.html?notifications=1',self.registration.scope).href;
 event.waitUntil((async()=>{
  const wins=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const w of wins){if(w.url===target){await w.focus();return;}}
  await self.clients.openWindow(target);
 })());
});
