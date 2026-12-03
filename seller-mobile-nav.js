/* Plaude | Seller Centre mobile menu. No authentication or database changes. */
(() => {
  'use strict';
  function init() {
    if (document.body.dataset.portal !== 'seller') return;
    const header = document.querySelector('.header');
    const bar = header?.querySelector('.portal-header');
    const nav = header?.querySelector('.nav-row');
    if (!bar || !nav || header.classList.contains('cx-mobile-nav-ready')) return;
    const mobile = window.matchMedia('(max-width:999px)');
    if (!nav.id) nav.id = 'cxSellerNavigation';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cx-mobile-nav-toggle';
    button.setAttribute('aria-controls', nav.id);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Open seller navigation');
    button.innerHTML = '<svg class="cx-menu-open" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><svg class="cx-menu-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg><span>Menu</span>';
    bar.append(button);
    header.classList.add('cx-mobile-nav-ready');
    function setOpen(open, restoreFocus = false) {
      const expanded = Boolean(open && mobile.matches);
      header.classList.toggle('cx-mobile-nav-open', expanded);
      button.setAttribute('aria-expanded', String(expanded));
      button.setAttribute('aria-label', expanded ? 'Close seller navigation' : 'Open seller navigation');
      if (restoreFocus && mobile.matches) button.focus();
    }
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', event => {
      if (event.target.closest('a,button') && mobile.matches) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') { event.preventDefault(); setOpen(false, true); }
    });
    document.addEventListener('click', event => {
      if (!header.contains(event.target) && button.getAttribute('aria-expanded') === 'true') setOpen(false);
    });
    if (mobile.addEventListener) mobile.addEventListener('change', () => setOpen(false));
    else mobile.addListener(() => setOpen(false));
    setOpen(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
