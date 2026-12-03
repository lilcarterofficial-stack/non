'use strict';
// Presentation only. Keep marketplace.js, account-link.js and shopping-extras.js unchanged.
(() => {
  if (document.body.dataset.portal !== 'customer' || document.body.classList.contains('cx-retail')) return;
  const byId = id => document.getElementById(id);
  const shop = byId('shop'), header = document.querySelector('.header'), hero = document.querySelector('.hero'), nav = header?.querySelector('.nav-row');
  if (!shop || !header || !hero || !nav || !byId('categoryChips') || !byId('searchInput')) return;
  const cats = [['All','Shop all','✳'],['Fashion','Fashion','shirt'],['Food & Drinks','Food & drinks','food'],['Technology','Tech','tech'],['Books & Academic','Study essentials','book'],['Beauty & Wellness','Beauty','beauty'],['Creative Services','Creative services','pen'],['Home & Living','Home & living','home'],['Other','Other','plus']];
  const icon = (name) => ({shirt:'<path d="m8 3-5 3-2 5 4 2 2-3v11h10V10l2 3 4-2-2-5-5-3c0 4-8 4-8 0Z"/>',food:'<path d="M3 12a9 7 0 0 1 18 0H3ZM2 15h20M4 18h16v2H4Z"/><path d="M9 8h.1M15 7h.1"/>',tech:'<rect x="3" y="3" width="18" height="13" rx="1"/><path d="M2 20h20M9 16l-1 4m7-4 1 4"/>',book:'<path d="M12 5v16M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2Z"/>',beauty:'<path d="M9 8h6v4H9ZM8 12h8v10H8ZM10 8V4l4-2v6"/>',pen:'<path d="m4 16 13-13 4 4L8 20l-5 1 1-5ZM14 6l4 4"/>',home:'<path d="m2 11 10-8 10 8M5 10v11h14V10M10 21v-6h4v6"/>',plus:'<path d="M12 4v16M4 12h16"/>',bag:'<path d="M4 8h16l1 13H3L4 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>',heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',grid:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',box:'<path d="M3 7 12 3l9 4v10l-9 4-9-4V7Z M3 7l9 4 9-4 M12 11v10"/>',filter:'<path d="M3 6h18M6 12h12M9 18h6"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>'}[name] || '');
  const svg = name => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon(name)}</svg>`;
  document.body.classList.add('cx-retail');
  const topline = document.querySelector('.topline .wrap');
  if (topline) topline.innerHTML = '<span>SHOP STUDENT-OWNED. SUPPORT LOCAL.</span><span class="right">South Africa · ZAR</span>';
  byId('searchInput').placeholder = 'Search fashion, food, tech and more';
  const searchButton = byId('searchForm')?.querySelector('button');
  if(searchButton){searchButton.innerHTML=svg('search');searchButton.setAttribute('aria-label','Search marketplace');}
  const wish = header.querySelector('[data-action="wishlist"]');
  const cart = header.querySelector('[data-action="cart"]');
  for(const [el,name,label,id] of [[wish,'heart','Wishlist','wishCount'],[cart,'bag','Shopping cart','cartCount']]){
    if(!el) continue; const count = byId(id); if(!count) continue;
    el.replaceChildren(); el.insertAdjacentHTML('afterbegin',svg(name)); el.append(count); el.setAttribute('aria-label',label);
  }
  const existingLinks = [...nav.querySelectorAll('a')].map(a=>a.getAttribute('href'));
  for(const [href,label] of [['bookings.html','Book services'],['feed.html','Social feed'],['profiles.html','Student Network'],['community.html','Campus Hub']]){
    if(!existingLinks.includes(href)){const a=document.createElement('a');a.href=href;a.textContent=label;nav.append(a);}
  }
  const catnav = document.createElement('nav'); catnav.className='cx-category-nav';catnav.setAttribute('aria-label','Shop by category');
  catnav.innerHTML = `<div class="wrap cx-category-inner">${cats.map(([id,label])=>`<button type="button" data-cx-category="${id.replace(/&/g,'&amp;')}" aria-pressed="${id==='All'}">${label.replace(/&/g,'&amp;')}</button>`).join('')}<button type="button" class="cx-sale-link" data-cx-quick="deals">Deals</button></div>`;
  header.append(catnav);
  hero.innerHTML = `<div class="wrap cx-campaign-grid"><article class="cx-campaign-main"><div class="cx-campaign-copy"><span class="cx-kicker">THE CAMPUS EDIT / 01</span><h1>Find your<br>next <em>favourite.</em></h1><p>Fashion, food, tech and everyday essentials from campus entrepreneurs.</p><a class="cx-hero-cta" href="#shop">SHOP NOW ${svg('arrow')}</a></div><div class="cx-campaign-art" aria-hidden="true"><span class="cx-orbit"></span><span class="cx-orbit cx-orbit-two"></span><div class="cx-tote"><span>PC.</span><small>SHOP LOCAL</small></div><span class="cx-art-caption">CONNECT. CREATE. GROW.</span><span class="cx-spark">✳</span></div></article><div class="cx-campaign-side"><button type="button" class="cx-mini cx-mini-gold" data-cx-quick="deals"><span class="cx-kicker">THE DEAL EDIT</span><strong>Find real <br>deals.</strong><span>Shop discounted listings ${svg('arrow')}</span></button><button type="button" class="cx-mini cx-mini-light" data-cx-quick="new"><span class="cx-kicker">JUST IN</span><strong>New <br>arrivals.</strong><span>Explore latest listings ${svg('arrow')}</span></button></div></div>`;
  const strip = document.createElement('section');strip.className='wrap cx-shop-categories';strip.setAttribute('aria-label','Popular shopping categories');
  strip.innerHTML=`<div class="cx-section-label"><h2>Shop by category</h2><span>Discover what campus has to offer</span></div><div class="cx-circle-grid">${cats.slice(1).map(([id,label,symbol])=>`<button type="button" data-cx-category="${id.replace(/&/g,'&amp;')}"><span class="cx-circle" aria-hidden="true">${svg(symbol)}</span><span>${label.replace(/&/g,'&amp;')}</span></button>`).join('')}</div>`;
  (document.querySelector('.trust') || hero).after(strip);
  const head=shop.querySelector('.section-head');
  if(head){const eyebrow=head.querySelector('.eyebrow'), h=head.querySelector('h2'), p=head.querySelector('p');if(eyebrow)eyebrow.textContent='THE CONNEX MARKET';if(h)h.textContent='Discover your next favourite';if(p)p.textContent='Shop published products and services from local entrepreneurs.';}
  const quick=document.createElement('div');quick.className='cx-quick';quick.innerHTML='<button type="button" data-cx-quick="all">For you · All listings</button><button type="button" data-cx-quick="new">New arrivals</button><button type="button" data-cx-quick="deals">Deals</button><button type="button" data-cx-quick="low">Lowest price</button><button type="button" data-cx-quick="rating">Top rated</button>';
  byId('categoryChips').before(quick);
  const filters=shop.querySelector('.filters'), toolbar=shop.querySelector('.toolbar');
  if(filters&&toolbar){filters.id='cx-retail-filters';const toggle=document.createElement('button');toggle.type='button';toggle.className='cx-filter-toggle';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',filters.id);toggle.innerHTML=svg('filter')+' Filters';toolbar.prepend(toggle);toggle.addEventListener('click',()=>{const expanded=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!expanded));filters.classList.toggle('cx-filter-open',!expanded);});}
  const bottom=document.createElement('nav');bottom.className='cx-bottom';bottom.setAttribute('aria-label','Mobile shopping navigation');
  bottom.innerHTML=`<a href="#shop">${svg('grid')}<span>Shop</span></a><button type="button" data-action="wishlist">${svg('heart')}<span>Wishlist <b data-cx-count="wishCount"></b></span></button><button type="button" data-action="cart">${svg('bag')}<span>Bag <b data-cx-count="cartCount"></b></span></button><button type="button" data-action="orders">${svg('box')}<span>Orders</span></button><button type="button" data-action="account">${svg('user')}<span>Account</span></button>`;document.body.append(bottom);
  const updateCounts=()=>bottom.querySelectorAll('[data-cx-count]').forEach(el=>{const v=byId(el.dataset.cxCount)?.textContent||'0';el.textContent=v==='0'?'':v;});
  for(const id of ['cartCount','wishCount'])if(byId(id))new MutationObserver(updateCounts).observe(byId(id),{childList:true,characterData:true,subtree:true});updateCounts();
  const sync=()=>{const selected=byId('categoryChips').querySelector('.chip.active')?.dataset.id||'All';catnav.querySelectorAll('[data-cx-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cxCategory===selected)));};
  new MutationObserver(sync).observe(byId('categoryChips'),{childList:true,subtree:true,attributes:true});sync();
  function chooseCategory(id){const chip=[...byId('categoryChips').querySelectorAll('[data-action="category"]')].find(b=>b.dataset.id===id);if(!chip)return false;chip.click();return true;}
  document.addEventListener('click',event=>{const el=event.target.closest('[data-cx-category],[data-cx-quick]');if(!el)return;
    if(el.dataset.cxCategory){const ok=chooseCategory(el.dataset.cxCategory);if(ok)shop.scrollIntoView({block:'start'});return;}
    const q=el.dataset.cxQuick;const reset=shop.querySelector('[data-action="clearFilters"]');if(!byId('categoryChips').children.length)return;reset?.click();
    if(q==='deals'){const d=byId('dealsOnly');if(d){d.checked=true;d.dispatchEvent(new Event('input',{bubbles:true}));}}
    else if(q==='low'||q==='rating'||q==='new'){const s=byId('sortFilter');if(s){s.value=q;s.dispatchEvent(new Event('input',{bubbles:true}));}}
    shop.scrollIntoView({block:'start'});
  });
})();
