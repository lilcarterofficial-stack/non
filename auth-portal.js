'use strict';
(()=>{
function connexRegistrationToday(){
 const parts=new Intl.DateTimeFormat('en-ZA',{timeZone:'Africa/Johannesburg',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const v=t=>Number(parts.find(p=>p.type===t).value);return {y:v('year'),m:v('month'),d:v('day')};
}
function connexRegistrationAdultCutoff(){
 const t=connexRegistrationToday(),y=t.y-18,day=Math.min(t.d,new Date(Date.UTC(y,t.m,0)).getUTCDate());
 return `${y}-${String(t.m).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}
function connexRegistrationPayload(d,password){
 const val=k=>String(d.get(k)||'').trim(), name=k=>{const s=val(k);if(!s||s.length>80||/[\u0000-\u001f\u007f]/.test(s))throw Error('Enter valid names (1–80 characters).');return s;};
 const first=name('firstName'),last=name('lastName'),displayName=name('displayName');
 let phone=val('contactPhone').replace(/[\s()-]/g,'');if(/^0\d{9}$/.test(phone))phone='+27'+phone.slice(1);
 if(!/^\+[1-9]\d{7,14}$/.test(phone))throw Error('Enter a South African or international cellphone number.');
 const birth=val('birthDate'),date=new Date(birth+'T00:00:00Z');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(birth)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==birth||birth<'1900-01-01'||birth>connexRegistrationAdultCutoff())throw Error('Enter a valid date of birth. You must be at least 18.');
 if(password.length<10)throw Error('Use at least 10 password characters.');if(password!==String(d.get('confirmPassword')||''))throw Error('Passwords do not match.');if(d.get('privacyRead')!=='on')throw Error('Read and acknowledge the privacy notice.');
 return {displayName,privateData:{first_name:first,last_name:last,contact_phone:phone,birth_date:birth,privacy_acknowledged:true}};
}
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search), hash=new URLSearchParams(location.hash.slice(1));
const flow=params.get('flow'), recoveryFlow=flow==='recovery'||hash.get('type')==='recovery';
const incomingError=params.has('error')||hash.has('error')||params.has('error_code')||hash.has('error_code');
let mode=params.get('mode')==='signup'?'signup':'signin', db=null, busy=false, recoveryUserId=null;
 let customerMfaUserId=null;
const signupRole=params.get('account')==='seller'?'seller':'customer';
const result=r=>{if(r.error)throw r.error;return r.data;};
const url=flow=>new URL('auth.html?flow='+flow,location.href).href;
function message(text='',error=false){const el=$('message');el.textContent=text;el.className=text?'message'+(error?' error':''):'';}
function lock(value){busy=value;for(const el of document.querySelectorAll('#screen button,#tabs button'))el.disabled=value||!db;}
function heading(title,intro,tabs=true){$('heading').textContent=title;$('intro').textContent=intro;$('tabs').hidden=!tabs;}
const field=(name,label,type='text',extra='')=>`<label>${label}<input name="${name}" type="${type}" required ${extra}></label>`;
function password(name,label,signup){return field(name,label,'password',`autocomplete="${signup?'new-password':'current-password'}" ${signup?'minlength="10"':''} placeholder="${signup?'At least 10 characters':'Enter your password'}"`);}
function render(next,notice='',error=false){mode=next;message(notice,error);const reg=mode==='signup',reset=mode==='reset',recover=mode==='recovery';
 heading(recover?'Choose a new password.':reset?'Reset your password.':reg?'Create your account.':'Welcome back.',recover?'Enter and confirm your new password.':reset?'We will send a reset link to your email address if registered.':reg?'Join the Plaude Connex community.':'Sign in to open your assigned workspace.',!recover);
 $('signTab').setAttribute('aria-selected',String(!reg&&!reset));$('regTab').setAttribute('aria-selected',String(reg));
 let content='';
 if(reg)content=`<p class="note">${signupRole==='seller'?'Entrepreneur registration · Administrator approval required.':'Customer registration'} · <a href="auth.html?mode=signup${signupRole==='seller'?'':'&amp;account=seller'}">${signupRole==='seller'?'Register as a customer instead':'Register as an entrepreneur instead'}</a></p><p class="section">01 · Personal details</p><div class="two">${field('firstName','First name','text','maxlength="80" autocomplete="given-name"')}${field('lastName','Surname','text','maxlength="80" autocomplete="family-name"')}</div>${field('displayName','Public display name','text','maxlength="80" autocomplete="nickname"')}<div class="two">${field('contactPhone','Cellphone number','tel','maxlength="25" autocomplete="tel" placeholder="082 123 4567"')}${field('birthDate','Date of birth','date',`min="1900-01-01" max="${connexRegistrationAdultCutoff()}" autocomplete="bday"`)}</div><p class="note">Full names, phone numbers and dates of birth are private. The pilot is for adults aged 18+. Phone numbers are not SMS-verified.</p><p class="section">02 · Account security</p>`;
 if(!recover)content+=field('email','Email address','email','autocomplete="email" placeholder="you@example.com"');
 if(!reset)content+=password('password',recover?'New password':'Password',reg||recover)+'<button type="button" class="text-btn password-toggle" id="togglePassword">Show password</button>';
 if(reg||recover)content+=password('confirmPassword','Confirm password',true);
 if(reg)content+='<label class="consent"><input name="privacyRead" type="checkbox" required><span>I have read the <a href="policies.html" target="_blank" rel="noopener noreferrer">privacy notice and platform policies</a> and confirm I am 18 or older.</span></label>';
 $('screen').innerHTML=`<form class="form" id="authForm">${content}${mode==='signin'?'<button type="button" class="text-btn" data-mode="reset">Forgot password?</button>':''}<button class="primary" type="submit">${recover?'Update password':reset?'Send reset email':reg?'Create account':'Sign in →'}</button>${reset?'<button type="button" class="secondary" data-mode="signin">Back to sign in</button>':''}</form>`;
 lock(busy);}
function signedIn(u){heading('You are signed in.','Continue to your assigned workspace or switch accounts.',false);message('');$('screen').innerHTML='<div class="session"><p id="signedEmail"></p><button class="primary" type="button" id="continue">Continue to workspace →</button><button class="secondary" type="button" id="switch">Sign out and switch accounts</button></div>';$('signedEmail').textContent=u.email||'Current account';lock(busy);}
function inbox(reset){heading('Check your email.',reset?'Follow the password reset link to choose a new password.':'Follow your email confirmation link to activate your account.',false);message('If the address is eligible, you should receive an email. Check your spam folder.');$('screen').innerHTML='<div class="session"><button class="primary" type="button" data-mode="signin">Back to sign in</button></div>';lock(busy);}
async function verifiedUser(){const u=result(await db.auth.getUser()).user;if(!u||!u.email_confirmed_at)throw Error('Confirm your email address before continuing.');return u;}
// Plaude Connex: customer MFA at shared sign-in v1
 // Trust the real Supabase session, never a browser-owned trust flag.
 async function customerMfa(u){
  const a=result(await db.auth.mfa.getAuthenticatorAssuranceLevel());
  if(!a||!['aal1','aal2'].includes(a.currentLevel)||!['aal1','aal2'].includes(a.nextLevel))throw Error('Unable to verify your session security. Sign in again.');
  if(a.currentLevel==='aal2'||a.nextLevel!=='aal2')return false;
  const list=result(await db.auth.mfa.listFactors());
  const factors=(list?.totp||[]).filter(f=>f.status==='verified'&&f.id);
  if(!factors.length)throw Error('Your account requires a verified authenticator. Contact support if you cannot access it.');
  if((await verifiedUser()).id!==u.id)throw Error('Your account session changed. Sign in again.');
  customerMfaUserId=u.id;mode='customerMfa';
  heading('Verify your sign-in.','Enter your authenticator code once for this signed-in session. You can reopen your profile without another code while this session remains verified.',false);message('');
  $('screen').innerHTML='<form class="form" id="authForm"><label>Authenticator<select name="factor" id="customerFactor" required></select></label><label>Six-digit code<input name="mfaCode" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button type="submit" class="primary">Verify and continue →</button><button type="button" class="secondary" id="switch">Sign out and switch accounts</button></form>';
  for(const f of factors){const o=document.createElement('option');o.value=f.id;o.textContent=f.friendly_name||'Authenticator';$('customerFactor').append(o);}
  lock(busy);return true;
 }
 // Server-derived roles only. This router grants no privileges; each destination
// retains its existing authentication, RLS and administrator MFA checks.
async function go(){
 const u=await verifiedUser();
 message('Checking your account and workspace…');
 const security=result(await db.rpc('connex_security_status'));
 const access=result(await db.rpc('connex_delivery_access'));
 if(!security||typeof security.member!=='boolean'||typeof security.admin_access!=='boolean'||!access||typeof access.suspended!=='boolean'||typeof access.courier!=='boolean'||typeof access.admin!=='boolean'||!['customer','seller'].includes(access.role))throw Error('Account permissions could not be verified. Contact support or try again.');
 if(access.suspended)throw Error('Your account is restricted. Contact Plaude Connex support.');
 let destination;
 if(security.member===true){
  if(security.aal!=='aal2')destination='security.html?continue=admin';
  else if(security.admin_access===true&&access.admin===true)destination='admin.html';
  else throw Error('Administrator access could not be verified. Contact support.');
 }else if(security.admin_access||access.admin)throw Error('Account permissions are inconsistent. Sign in again.');
 else if(access.courier===true)destination='delivery.html?mode=courier';
 else if(access.role==='seller')destination='seller.html';
 else {
  if(await customerMfa(u))return;
  destination=params.get('next')==='account'?'account.html':'marketplace.html';
 }
 // Avoid redirecting a changed session after asynchronous checks.
 const current=await verifiedUser();if(current.id!==u.id)throw Error('Your account session changed. Sign in again.');
 location.replace(new URL(destination,location.href).href);
}
function clearCallback(){if(flow||location.hash||params.has('code')||incomingError)history.replaceState(null,'',new URL('auth.html?mode=signin',location.href).href);}
function friendly(e){return e?.message||'Unable to complete this request. Please try again.';}
$('tabs').addEventListener('click',selectMode);$('screen').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||busy||!db)return;if(b.dataset.mode)return selectMode(e);if(b.id==='togglePassword'){const fields=$('authForm').querySelectorAll('input[name="password"],input[name="confirmPassword"]');const show=fields[0].type==='password';for(const f of fields)f.type=show?'text':'password';b.textContent=show?'Hide password':'Show password';return;}if(b.id==='continue'||b.id==='switch'){lock(true);try{if(b.id==='continue')await go();else{result(await db.auth.signOut({scope:'local'}));customerMfaUserId=null;clearCallback();render('signin');}}catch(err){message(friendly(err),true);}finally{lock(false);}}});
function selectMode(e){const b=e.target.closest('button[data-mode]');if(!b||busy||!db||mode==='recovery'||mode==='customerMfa')return;clearCallback();render(b.dataset.mode);}
$('screen').addEventListener('submit',async e=>{if(e.target.id!=='authForm')return;e.preventDefault();if(busy||!db)return;const d=new FormData(e.target),email=String(d.get('email')||'').trim(),password=String(d.get('password')||'');lock(true);message('');try{
 if(mode==='customerMfa'){
  const u=await verifiedUser();if(!customerMfaUserId||u.id!==customerMfaUserId)throw Error('Your account session changed. Sign out and sign in again.');
  const token=String(d.get('mfaCode')||'').trim();e.target.elements.mfaCode.value='';if(!/^\d{6}$/.test(token))throw Error('Enter a six-digit authenticator code.');
  const factorId=String(d.get('factor')||'');const factors=result(await db.auth.mfa.listFactors());if(!(factors?.totp||[]).some(f=>f.status==='verified'&&f.id===factorId))throw Error('Authenticator unavailable. Sign in again.');
  result(await db.auth.mfa.challengeAndVerify({factorId,code:token}));
  const a=result(await db.auth.mfa.getAuthenticatorAssuranceLevel());if(a.currentLevel!=='aal2'||(await verifiedUser()).id!==u.id)throw Error('Verification is incomplete. Please try again.');
  customerMfaUserId=null;await go();
 }else if(mode==='signin'){const r=result(await db.auth.signInWithPassword({email,password}));if(!r.session)throw Error('Sign-in did not create a session. Please try again.');await go();}
 else if(mode==='signup'){const r=connexRegistrationPayload(d,password);if(result(await db.rpc('connex_registration_ready'))!==true)throw Error('Registration is temporarily unavailable. Please contact support.');const data=result(await db.auth.signUp({email,password,options:{data:{role:signupRole,display_name:r.displayName,connex_registration_v1:r.privateData},emailRedirectTo:url('confirm')}}));if(!data.session)inbox(false);else await go();}
 else if(mode==='reset'){result(await db.auth.resetPasswordForEmail(email,{redirectTo:url('recovery')}));inbox(true);}
 else if(mode==='recovery'){if(password.length<10||password!==String(d.get('confirmPassword')||''))throw Error('Use at least 10 characters and matching passwords.');const u=await verifiedUser();if(u.id!==recoveryUserId)throw Error('Recovery session changed. Request a new reset link.');result(await db.auth.updateUser({password}));result(await db.auth.signOut({scope:'local'}));recoveryUserId=null;clearCallback();render('signin','Password updated. Sign in with your new password.');}
 }catch(err){message(friendly(err),true);}finally{lock(false);}});
async function start(){render(mode);try{const c=window.CONNEX_CONFIG;if(!c||!window.supabase||!/^https:\/\//.test(c.url)||!/^sb_publishable_/.test(c.publishableKey)||c.url.includes('YOUR_')||c.publishableKey.includes('YOUR_'))throw Error('Authentication setup required. Check config.js and your connection.');
 db=window.supabase.createClient(c.url,c.publishableKey,{auth:{persistSession:true,autoRefreshToken:true}});lock(true);
 db.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'&&session?.user){recoveryUserId=session.user.id;setTimeout(()=>{render('recovery');lock(false);},0);}});
 const session=result(await db.auth.getSession()).session;
 if(incomingError){clearCallback();render('signin','The email link is invalid or expired. Request a new link.',true);return;}
 if(recoveryFlow||recoveryUserId){if(recoveryUserId)render('recovery');else {heading('Reset link required.','Open a fresh password reset email to continue.',false);$('screen').innerHTML='<div class="session"><a href="auth.html?mode=signin">Return to sign in</a></div>';message('This recovery link could not be validated.',true);}return;}
 if(session){const u=await verifiedUser();clearCallback();signedIn(u);if(flow==='confirm'||params.get('next')==='account')await go();}
 else if(flow==='confirm'){clearCallback();render('signin','If your email has been confirmed, sign in to continue.');}
 }catch(err){message(friendly(err),true);}finally{lock(false);}}
start();
})();
