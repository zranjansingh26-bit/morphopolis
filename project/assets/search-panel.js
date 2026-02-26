(() => {
  const toast = (m) => (window.appToast ? window.appToast(m) : console.log(m));

  // Pages you want searchable (add/remove as needed)
  const ITEMS = [
    { t: 'Home', href: '/project/home.html', m: 'Project hub' },
    { t: 'Floor Plan Review', href: '/project/index.html', m: 'Main review screen' },
    { t: 'Settings', href: '/project/settings.html', m: 'Preferences' },
    { t: 'Profile', href: '/project/profile.html', m: 'User details' },

    { t: 'Plan Detail', href: '/project/plan-detail.html', m: 'Plan detail view' },
    { t: 'Modify 2D Plan', href: '/project/modify-2d.html', m: 'Edit the 2D layout' },
    { t: 'Regenerate 2D Plan', href: '/project/regenerate-2d.html', m: 'Regenerate using constraints' },

    { t: 'Export', href: '/project/export.html', m: 'Download files' },
    { t: 'Share', href: '/project/share.html', m: 'Share link' },

    { t: 'Generate 3D Model', href: '/project/generate-3d-model.html', m: '3D generation progress' },

    { t: 'Variation A', href: '/project/variation-a.html', m: 'AI variation A' },
    { t: 'Variation B', href: '/project/variation-b.html', m: 'AI variation B' },
    { t: 'Variation C', href: '/project/variation-c.html', m: 'AI variation C' },
    { t: 'Generating…', href: '/project/generating.html', m: 'Variation generation progress' },

    { t: 'Rooms', href: '/project/rooms.html', m: 'Room schedule' },
    { t: 'Master Bedroom', href: '/project/room-master-bedroom.html', m: 'Room detail' },
    { t: 'Living Lounge', href: '/project/room-living-lounge.html', m: 'Room detail' },
    { t: 'Dining Area', href: '/project/room-dining-area.html', m: 'Room detail' },
    { t: 'Guest Suite', href: '/project/room-guest-suite.html', m: 'Room detail' },
  ];

  const RECENT_KEY = 'search_recent_terms_v1';

  function ensurePanel(){
    let el = document.getElementById('searchPanel');
    if (el) return el;

    el = document.createElement('div');
    el.id = 'searchPanel';
    el.className = 'searchPanel';
    el.setAttribute('aria-hidden', 'true');

    el.innerHTML = `
      <div class="searchPanel__backdrop" data-close="1"></div>
      <div class="searchPanel__dialog" role="dialog" aria-modal="true" aria-labelledby="searchTitle">
        <div class="searchPanel__head">
          <div class="searchPanel__title" id="searchTitle">Search</div>
          <button class="searchPanel__close" type="button" data-close="1" aria-label="Close">×</button>
        </div>

        <div class="searchPanel__box">
          <input id="searchInput" class="searchPanel__input" type="search" placeholder="Search pages, rooms, variations…" autocomplete="off" />
          <div class="searchPanel__meta">Tip: Press Enter to open the first result • ESC to close</div>
        </div>

        <div class="searchPanel__section">
          <div class="searchPanel__label">RESULTS</div>
          <div id="searchResults" class="searchPanel__results"></div>
        </div>

        <div class="searchPanel__section">
          <div class="searchPanel__label">RECENT</div>
          <div id="searchRecent" class="searchPills"></div>
        </div>
      </div>
    `;

    document.body.appendChild(el);
    return el;
  }

  function openPanel(){
    const panel = ensurePanel();
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');

    renderRecent();
    renderResults('');

    // focus input
    setTimeout(() => {
      const input = document.getElementById('searchInput');
      input.value = '';
      input.focus();
    }, 0);

    toast('Search opened');
  }

  function closePanel(){
    const panel = document.getElementById('searchPanel');
    if (!panel) return;
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
  }

  function getRecent(){
    try{
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveRecent(term){
    const t = term.trim();
    if (!t) return;
    let list = getRecent();
    list = [t, ...list.filter(x => x.toLowerCase() !== t.toLowerCase())].slice(0, 8);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  }

  function renderRecent(){
    const wrap = document.getElementById('searchRecent');
    if (!wrap) return;
    const list = getRecent();
    wrap.innerHTML = '';

    if (!list.length){
      wrap.innerHTML = `<div style="color:rgba(233,238,246,.55); font-size:12px;">No recent searches.</div>`;
      return;
    }

    list.forEach(term => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'searchPill';
      b.textContent = term;
      b.addEventListener('click', () => {
        const input = document.getElementById('searchInput');
        input.value = term;
        renderResults(term);
        input.focus();
      });
      wrap.appendChild(b);
    });
  }

  function matchItems(q){
    const query = q.trim().toLowerCase();
    if (!query) return ITEMS.slice(0, 8);

    return ITEMS
      .filter(it => (it.t + ' ' + (it.m || '')).toLowerCase().includes(query))
      .slice(0, 12);
  }

  function renderResults(q){
    const wrap = document.getElementById('searchResults');
    if (!wrap) return;

    const results = matchItems(q);
    wrap.innerHTML = '';

    if (!results.length){
      wrap.innerHTML = `<div style="color:rgba(233,238,246,.55); font-size:12px;">No results.</div>`;
      return;
    }

    results.forEach(it => {
      const a = document.createElement('a');
      a.className = 'searchItem';
      a.href = it.href;
      a.innerHTML = `
        <div class="searchItem__left">
          <div class="searchItem__t">${it.t}</div>
          <div class="searchItem__m">${it.m || ''}</div>
        </div>
        <div class="searchItem__go">→</div>
      `;

      a.addEventListener('click', () => {
        const input = document.getElementById('searchInput');
        saveRecent(input.value || it.t);
        closePanel();
        toast('Opening: ' + it.t);
        // navigation continues normally (ui-actions.js will also toast; that's fine)
      });

      wrap.appendChild(a);
    });
  }

  // Intercept click on your Search icon link/button
  document.addEventListener('click', (e) => {
    const t = e.target.closest('a[aria-label="Search"], button[aria-label="Search"]');
    if (!t) return;

    // Only open panel if it is the toolbar search (avoid affecting other search links)
    // Your toolbar has .toolicons, so restrict to that area:
    if (!t.closest('.toolicons')) return;

    e.preventDefault();
    e.stopImmediatePropagation(); // prevents ui-actions.js navigation/toast for this click
    openPanel();
  }, true);

  // Panel internal events
  document.addEventListener('click', (e) => {
    const panel = document.getElementById('searchPanel');
    if (!panel || !panel.classList.contains('is-open')) return;

    if (e.target && e.target.getAttribute('data-close') === '1') closePanel();
  });

  document.addEventListener('keydown', (e) => {
    const panel = document.getElementById('searchPanel');
    if (!panel || !panel.classList.contains('is-open')) return;

    if (e.key === 'Escape') closePanel();

    if (e.key === 'Enter') {
      const input = document.getElementById('searchInput');
      const q = input.value || '';
      const r = matchItems(q)[0];
      if (r) {
        saveRecent(q);
        closePanel();
        toast('Opening: ' + r.t);
        window.location.assign(r.href);
      }
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'searchInput') {
      renderResults(e.target.value);
    }
  });
})();