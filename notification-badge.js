'use strict';
// Runs after the existing marketplace/admin scripts; reuses their Supabase client and auth session.
(() => {
let running=false, subscribedId=null, channel=null;
const links=()=>document.querySelectorAll('[data-notification-count]');
function show(n){links().forEach(el=>el.textContent=n===null?'':String(n));}
async function update(){if(running||document.hidden||typeof db==='undefined'||!db)return;running=true;try{const {data,error}=await db.auth.getSession();if(error)throw error;const id=data.session?.user?.id||null;if(id!==subscribedId){if(channel)db.removeChannel(channel);channel=null;subscribedId=id;show(null);if(id)channel=db.channel('connex-bell-'+id).on('postgres_changes',{event:'*',schema:'public',table:'connex_notifications',filter:'recipient_id=eq.'+id},update).subscribe();}if(!id){show(null);return;}const r=await db.from('connex_notifications').select('id',{count:'exact',head:true}).eq('recipient_id',id).is('read_at',null);if(r.error)throw r.error;const latest=await db.auth.getSession();if(latest.data.session?.user?.id===id)show(r.count??0);else show(null);}catch{show(null);}finally{running=false;}}
update();setInterval(update,10000);document.addEventListener('visibilitychange',update);window.addEventListener('focus',update);
})();
