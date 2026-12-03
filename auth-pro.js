'use strict';
// Presentation-only enhancement. Load after marketplace.js and account-link.js.
(() => {
  const dialog = document.getElementById('modal');
  const host = document.getElementById('modalBody');
  const title = document.getElementById('modalTitle');
  if (!dialog || !host || !title) return;
  const seller = document.body.dataset.portal === 'seller';
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const copy = {
    signin: ['Welcome back.', 'Sign in to continue to your '+(seller?'business dashboard.':'campus marketplace and social community.')],
    signup: [seller?'Start your business journey.':'Your campus. Your community.', seller?'Create an entrepreneur account to manage your business. Seller approval rules still apply.':'Create your customer account to shop, connect and discover campus opportunities.'],
    reset: ['Forgot your password?', 'Enter your account email. We’ll send a password reset link if the address is registered.'],
    recovery: ['Choose a new password.', 'Use a unique password of at least 10 characters.'],
    email: ['Check your inbox.', 'Follow the instructions in the email to continue.']
  };
  function decorate() {
    // Only enhance the known authentication screens. Never touch checkout or other dialogs.
    const form = host.querySelector('#authForm, #recoveryForm');
    const mode = form ? (form.id === 'recoveryForm' ? 'recovery' : form.dataset.mode) : (title.textContent.trim() === 'Check your email' ? 'email' : '');
    if (!Object.hasOwn(copy,mode)) return;
    if (host.querySelector(':scope > .cxauth-layout')) return;
    const layout = make('div','cxauth-layout');
    const visual = make('aside','cxauth-visual');
    const brand = make('div','cxauth-brand');
    const mark = make('span','cxauth-mark logo-mark');
    const logo = make('img','brand-logo');
    logo.src = 'images/plaude-connex.svg'; logo.alt = 'Plaude Connex logo';
    mark.append(logo);
    brand.append(mark,make('span','cxauth-wordmark','PLAUDE CONNEX'));
    visual.append(brand,make('p','cxauth-kicker',seller?'ENTREPRENEUR CENTRE':'CAMPUS COMMUNITY'),make('p','cxauth-display',seller?'Build your business. Grow your reach.':'Connect. Create. Grow.'),make('p','cxauth-description',seller?'Your storefront, inventory and orders in one workspace.':'Shop local, meet talented people and discover new opportunities.'));
    const features = make('div','cxauth-features');
    for (const text of seller?['Manage your listings','Track orders & deliveries','Reach campus customers']:['Student-powered marketplace','Campus network & stories','Services & opportunities']) {
      const row=make('div','cxauth-feature');row.append(make('span','cxauth-check','✓'),make('span','',text));features.append(row);
    }
    visual.append(features,make('p','cxauth-foot','Independent campus platform'));
    const pane = make('section','cxauth-pane');
    const intro=make('div','cxauth-intro');
    intro.append(make('p','cxauth-kicker',seller?'SELLER ACCOUNT':'CUSTOMER ACCOUNT'),make('h3','cxauth-heading',copy[mode][0]),make('p','cxauth-subtitle',copy[mode][1]));
    pane.append(intro);
    // Move (not clone or replace) the existing form and controls. Their identities, attributes,
    // IDs, validation, delegated event handlers and submit logic remain unchanged.
    const original = [...host.childNodes];
    for (const node of original) pane.append(node);
    if (form) {
      const email = form.querySelector('input[name="email"]');
      if (email && !email.placeholder) email.placeholder='you@example.com';
      const name = form.querySelector('input[name="displayName"]');
      if (name && !name.placeholder) name.placeholder='Your display name';
      const pwd = form.querySelector('input[name="password"]');
      if (pwd) {
        if (!pwd.placeholder) pwd.placeholder=mode==='signin'?'Enter your password':'At least 10 characters';
        const toggle=make('button','cxauth-toggle','Show password');toggle.type='button';toggle.setAttribute('aria-pressed','false');
        toggle.addEventListener('click',()=>{const show=pwd.type==='password';pwd.type=show?'text':'password';toggle.textContent=show?'Hide password':'Show password';toggle.setAttribute('aria-pressed',String(show));});
        pwd.closest('label')?.after(toggle);
      }
      if (mode==='signup') {
        const note=make('p','cxauth-university','Have a university email? Use your @ump.ac.za address and confirm it in your inbox.');
        form.querySelector('input[name="email"]')?.closest('label')?.after(note);
      }
      const submit=form.querySelector('button[type="submit"]');
      if (submit) submit.classList.add('cxauth-submit');
      const switches=pane.querySelector('.actions');
      if (switches) {
        switches.classList.add('cxauth-switch');
        for (const button of switches.querySelectorAll('button[data-action]')) {
          if (button.dataset.action===({signin:'signin',signup:'signup',reset:'resetPassword'})[mode]) button.setAttribute('aria-current','true');
        }
      }
    }
    const links=make('div','cxauth-links');
    if (mode==='email') {
      const back=make('button','cxauth-return','Return to sign in');back.type='button';back.dataset.action='signin';links.append(back);
    }
    if (mode==='signin'||mode==='signup') {
      const other=make('a','',seller?'Looking to shop instead? Customer marketplace':'Want to sell? Entrepreneur portal');other.href=seller?'marketplace.html':'seller.html';links.append(other);
    }
    const privacy=make('a','','Privacy & policies');privacy.href='policies.html';privacy.target='_blank';privacy.rel='noopener noreferrer';links.append(privacy);pane.append(links);
    layout.dataset.mode=mode;layout.append(visual,pane);host.append(layout);
  }
  // Existing code replaces modalBody.innerHTML on each mode change. Observe that exact
  // container; do not override openAccount, openModal, Supabase or submit handlers.
  const observer=new MutationObserver(decorate);
  observer.observe(host,{childList:true});
  decorate();
})();
