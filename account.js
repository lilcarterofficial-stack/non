'use strict';
(() => {
 const $=id=>document.getElementById(id), show=(id,on)=>{$(id).hidden=!on;};
 const sms=window.CONNEX_ACCOUNT_SMS_ENABLED===true;
 const config=window.CONNEX_CONFIG;
 let db, member=null, info=null, recoveryPhone='', changePhone='', recoverySession=false, factor=null, pendingPhone='', working=false;
 const result=r=>{if(r.error)throw r.error;return r.data;};
 const say=(msg,bad=false)=>{$('message').textContent=msg;$('message').classList.toggle('error',bad);};
 const phone=v=>{let s=String(v).trim().replace(/[\s()-]/g,'');if(/^0\d{9}$/.test(s))s='+27'+s.slice(1);if(!/^\+[1-9]\d{7,14}$/.test(s))throw Error('Enter a valid international number, e.g. +27 followed by your cellphone number.');return s;};
 const code=v=>{if(!/^\d{6}$/.test(v))throw Error('Enter the six-digit code.');return v;};
 const mask=v=>v?'••••••'+String(v).slice(-4):'Not linked';
 const set=(id,text)=>{$(id).textContent=text;};
 function form(id,fn){$(id).addEventListener('submit',async e=>{e.preventDefault();if(working)return;const f=e.currentTarget, data=new FormData(f);working=true;const btn=f.querySelector('button[type=submit],button:not([type])');if(btn)btn.disabled=true;try{await fn(data,f);}catch(err){say(err?.message||'Request failed. Please try again.',true);}finally{working=false;if(btn)btn.disabled=false;}});}
 async function current(){const u=result(await db.auth.getUser()).user;if(!u)throw Error('Sign in required.');if(member&&u.id!==member.id)throw Error('Your account changed in another tab. Reload this page.');return u;}
 async function refresh(){member=await current();info=result(await db.rpc('connex_account_me'));if(!info||info.suspended){show('account',false);window.ConnexAccountSocial?.clear();throw Error('Account restricted or unavailable. Contact support.');}
  show('guest',false);show('logout',true);
  set('name',info.display_name);set('role',info.role==='seller'?'Entrepreneur account':'Customer account');set('email',member.email||'');set('avatar',String(info.display_name||'PC').trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase());
  $('back').href=info.role==='seller'?'seller.html':'marketplace.html';$('back').textContent=info.role==='seller'?'Seller centre':'Marketplace';
  $('profileForm').elements.display.value=info.display_name;$('profileForm').elements.sync.checked=false;show('syncWrap',info.role==='seller'&&info.seller_review==='approved');
  set('phoneStatus',member.phone_confirmed_at&&member.phone?'Verified number · '+mask(member.phone):'No verified recovery number');
  set('identity',({not_started:'Not started',pending:'Pending provider verification',verified:'Verified',failed:'Not verified',expired:'Verification expired'})[info.identity_status]||'Not started');
  const aal=result(await db.auth.mfa.getAuthenticatorAssuranceLevel());
  // A recovered session with an enrolled authenticator must step up before editing.
  if((info.is_admin||aal.nextLevel==='aal2')&&aal.currentLevel!=='aal2'){
   const list=result(await db.auth.mfa.listFactors());factor=list.totp.find(f=>f.status==='verified')?.id||null;
   show('account',false);window.ConnexAccountSocial?.clear();show('mfa',true);if(!factor)throw Error('Set up an authenticator in the security centre first.');return false;
  }
  show('mfa',false);show('account',true);let social=null;try{social=result(await db.rpc('connex_social_me'));}catch{/* optional social profile */}window.ConnexPhotoDisplay?.own($('avatar'),social?.id);window.ConnexPhotoDisplay?.render(db,$('avatar'));window.ConnexAccountSocial?.mount(db,social,member.id);show('phoneTools',sms&&!info.is_admin);show('phoneUnavailable',!sms||info.is_admin);show('passwordForm',recoverySession&&!info.is_admin);return true;
 }
 async function beginPhone(){if(!pendingPhone)throw Error('Enter a number first.');const u=await current();if(info?.is_admin)throw Error('Administrator SMS changes are not supported here.');const requested=pendingPhone;result(await db.auth.updateUser({phone:requested}));changePhone=requested;pendingPhone='';show('phoneVerify',true);say('If the number is eligible, an SMS verification code has been sent. The old number is not replaced until confirmation.');}
 form('profileForm',async d=>{await current();result(await db.rpc('connex_account_save',{p_name:String(d.get('display')).trim(),p_sync_business:d.has('sync')}));await refresh();say('Profile saved. Return to the marketplace or storefront to see the updated name.');});
 form('phoneForm',async(d,f)=>{if(!sms||info?.is_admin)throw Error('SMS setup unavailable.');const u=await current();const next=phone(d.get('phone'));if(!u.email)throw Error('An email-linked account is required.');if(u.phone_confirmed_at&&String(u.phone||'').replace(/^\+/,'')===next.slice(1))throw Error('This number is already verified.');const pw=String(d.get('password'));f.elements.password.value='';
  const session=result(await db.auth.signInWithPassword({email:u.email,password:pw}));if(session.user?.id!==u.id)throw Error('Account changed. Sign in again.');pendingPhone=next;const allowed=await refresh();if(allowed)await beginPhone();else say('Verify your authenticator to continue the phone change.');});
 form('phoneVerify',async(d,f)=>{if(!sms||!changePhone||info?.is_admin)throw Error('Request a new code first.');await current();const before=member.id;const verified=result(await db.auth.verifyOtp({phone:changePhone,token:code(String(d.get('code'))),type:'phone_change'}));f.reset();if(verified.user?.id!==before)throw Error('Account changed. Sign in again.');changePhone='';show('phoneVerify',false);await refresh();if(!member.phone_confirmed_at)throw Error('Number confirmation is incomplete.');say('Recovery cellphone verified.');});
 form('sendRecovery',async d=>{if(!sms||member)throw Error('Sign out before starting recovery.');const n=phone(d.get('phone'));recoveryPhone='';show('verifyRecovery',false);const session=result(await db.auth.getSession()).session;if(session)throw Error('Sign out before starting recovery.');
  // Existing account only; never create a new account by SMS.
  const r=await db.auth.signInWithOtp({phone:n,options:{shouldCreateUser:false}});// Keep the same visible response for unknown numbers and provider errors.
  // Provider/API rate limits and CAPTCHA must still be configured separately.
  recoveryPhone=n;show('verifyRecovery',true);say('If this number is linked to an eligible account, a code will be sent.');});
 form('verifyRecovery',async(d,f)=>{if(!sms||!recoveryPhone||member)throw Error('Start a new recovery request.');if(result(await db.auth.getSession()).session)throw Error('Sign out before recovery.');const r=result(await db.auth.verifyOtp({phone:recoveryPhone,token:code(String(d.get('code'))),type:'sms'}));if(!r.session||!r.user)throw Error('Sign-in not completed.');f.reset();recoveryPhone='';member=r.user;recoverySession=true;const allowed=await refresh();say(allowed?'SMS sign-in successful. You can set a new password below.':'Verify your authenticator before continuing.');});
 form('mfaForm',async(d,f)=>{if(!factor)throw Error('No verified authenticator found.');await current();const challenge=result(await db.auth.mfa.challenge({factorId:factor}));result(await db.auth.mfa.verify({factorId:factor,challengeId:challenge.id,code:code(String(d.get('code')))}));f.reset();const allowed=await refresh();if(!allowed)throw Error('Authenticator verification is incomplete.');if(pendingPhone)await beginPhone();else say('Authenticator verified.');});
 form('passwordForm',async(d,f)=>{if(!recoverySession||info?.is_admin)throw Error('Use your normal email recovery method.');await current();const aal=result(await db.auth.mfa.getAuthenticatorAssuranceLevel());if(aal.nextLevel==='aal2'&&aal.currentLevel!=='aal2')throw Error('Verify your authenticator first.');const p=String(d.get('password'));if(p.length<12||p!==String(d.get('confirm')))throw Error('Use at least 12 characters and matching passwords.');f.reset();result(await db.auth.updateUser({password:p}));recoverySession=false;show('passwordForm',false);say('Password updated. Sign out and test the new password.');});
 $('logout').addEventListener('click',async()=>{if(working)return;working=true;try{result(await db.auth.signOut());location.replace('account.html');}catch(e){say(e.message,true);working=false;}});
 async function start(){if(!config?.url||!config?.publishableKey||!window.supabase||!/^https:\/\//.test(config.url)||!/^(sb_publishable_|eyJ)/.test(config.publishableKey)||config.url.includes('YOUR_'))throw Error('Configure your public Supabase project in config.js.');
  // Plaude Connex: shared profile session v1
  db=window.supabase.createClient(config.url,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true}});const session=result(await db.auth.getSession()).session;
  db.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT'||(s?.user&&member&&s.user.id!==member.id)){window.ConnexPhotoDisplay?.clear();window.ConnexAccountSocial?.clear();show('account',false);show('mfa',false);setTimeout(()=>location.replace('account.html'),0);}});
  if(!session){show('guest',true);show('recovery',sms);show('smsDisabled',!sms);say('Sign in or recover your existing account.');return;}
  member=session.user;const allowed=await refresh();if(new URLSearchParams(location.search).get('recover')==='sms')say('You are already signed in. Sign out before recovering a different account.');else say(allowed?'Your account information is up to date.':'Verify your authenticator once for this session. Your verified session is reused when you reopen your profile.');
 }
 start().catch(e=>say(e?.message||'Unable to load account.',true));
})();
