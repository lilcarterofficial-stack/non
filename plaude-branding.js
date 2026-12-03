/* Visual attribution only: does not access auth, storage, forms or APIs. */
(() => {
  'use strict';
  if (window.__connexPlaudeBranding) return;
  window.__connexPlaudeBranding = true;
  function credit(kind) {
    const node = document.createElement('span');
    node.className = 'plaude-credit plaude-credit--' + kind;
    const label = document.createElement('span');
    label.className = 'plaude-label';
    label.textContent = 'Powered by';
    const wordmark = document.createElement('span');
    wordmark.className = 'plaude-wordmark';
    wordmark.textContent = 'Plaude';
    node.append(label, wordmark);
    return node;
  }
  function start() {
    const brand = document.querySelector('header .brand');
    // Add to the existing text wrapper, not the emblem or navigation controls.
    if (brand && !brand.querySelector('.plaude-credit--header')) {
      const subtitle = brand.querySelector('small');
      if (subtitle && subtitle.parentElement !== brand) subtitle.after(credit('header'));
    }
    // The installer provides a static footer credit. Fallback supports manual installation.
    if (!document.querySelector('.plaude-credit--footer')) {
      (document.querySelector('footer') || document.body).append(credit('footer'));
    }
    // Login and signup dialogs are generated dynamically. Observe only their content.
    const host = document.getElementById('modalBody');
    if (host) {
      const decorate = () => {
        const pane = host.querySelector('.cxauth-pane');
        if (pane && !pane.querySelector('.plaude-credit--auth')) pane.append(credit('auth'));
      };
      new MutationObserver(decorate).observe(host, {childList: true, subtree: true});
      decorate();
    }
    // Social feed has a dedicated rail footer on desktop.
    const rail = document.querySelector('.left-rail .rail-footer');
    if (rail && !rail.querySelector('.plaude-credit')) rail.append(credit('footer'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
