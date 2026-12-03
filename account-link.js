'use strict';
// Load AFTER marketplace.js in marketplace.html and seller.html. Preserve the
// existing guest login, checkout, sign-up and email recovery implementation.
(() => {
 if (typeof openAccount !== 'function') return;
 const original = openAccount;
 openAccount = function(mode='signin') {
   if (typeof user !== 'undefined' && user && !recovering) {
     location.assign('account.html'); return;
   }
   original(mode);
   if (mode === 'reset' && window.CONNEX_ACCOUNT_SMS_ENABLED === true) {
     const host = document.getElementById('modalBody');
     if (host && !host.querySelector('[data-sms-recovery]')) {
       const a = document.createElement('a');
       a.href = 'account.html?recover=sms'; a.className = 'btn';
       a.dataset.smsRecovery = 'true'; a.textContent = 'Recover using verified cellphone';
       host.append(a);
     }
   }
 };
})();
