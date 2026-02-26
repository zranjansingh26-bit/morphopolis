(() => {
  // Capture-phase handler so it runs BEFORE other click handlers (important)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;

    // Only apply to topbar right actions
    if (!a.closest('.top-actions')) return;

    const href = a.getAttribute('href') || '';
    if (!href) return;

    const isApprove = href.endsWith('approve-generate-3d.html');
    const isHome    = href.endsWith('home.html');
    const isSettings= href.endsWith('settings.html');
    const isProfile = href.endsWith('profile.html');

    if (!(isApprove || isHome || isSettings || isProfile)) return;

    // Stop default navigation + stop other listeners (so you get the modal/action)
    e.preventDefault();
    e.stopImmediatePropagation();

    if (isApprove) return openApproveFlow(href);
    if (isHome) return openHomeFlow(href);
    if (isSettings) return openSettingsFlow(href);
    if (isProfile) return openProfileFlow(href);
  }, true);

  /* ---------- Toast (uses same element if you already have it) ---------- */
  function ensureToast(){
    let el = document.getElementById('appToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'appToast';
      el.className = 'appToast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  let toastTimer = null;
  function toast(msg){
    const el = ensureToast();
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 1400);
  }

  /* ---------- Overlay ---------- */
  function ensureOverlay(){
    let el = document.getElementById('appOverlay');
    if (!el){
      el = document.createElement('div');
      el.id = 'appOverlay';
      el.className = 'appOverlay';
      el.innerHTML = `
        <div class="appOverlay__card" role="status" aria-live="polite" aria-atomic="true">
          <div class="appOverlay__title" id="appOverlayTitle">Working…</div>
          <div class="appOverlay__sub" id="appOverlaySub">Please wait</div>
        </div>`;
      document.body.appendChild(el);
    }
    return el;
  }
  function showOverlay(title, sub){
    const el = ensureOverlay();
    el.querySelector('#appOverlayTitle').textContent = title || 'Working…';
    el.querySelector('#appOverlaySub').textContent = sub || 'Please wait';
    el.classList.add('is-show');
  }
  function hideOverlay(){
    const el = document.getElementById('appOverlay');
    if (el) el.classList.remove('is-show');
  }

  /* ---------- Modal ---------- */
  function ensureModal(){
    let el = document.getElementById('appModal');
    if (!el){
      el = document.createElement('div');
      el.id = 'appModal';
      el.className = 'appModal';
      el.innerHTML = `
        <div class="appModal__backdrop" data-close="1"></div>
        <div class="appModal__dialog" role="dialog" aria-modal="true" aria-labelledby="appModalTitle">
          <h3 class="appModal__title" id="appModalTitle"></h3>
          <p class="appModal__desc" id="appModalDesc"></p>
          <div class="appModal__content" id="appModalContent" style="display:none"></div>
          <div class="appModal__actions" id="appModalActions"></div>
        </div>`;
      document.body.appendChild(el);

      // close on backdrop click
      el.addEventListener('click', (ev) => {
        if (ev.target && ev.target.getAttribute('data-close') === '1') closeModal();
      });

      // close on ESC
      document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && el.classList.contains('is-open')) closeModal();
      });
    }
    return el;
  }

  let lastFocusEl = null;

  function openModal({ title, desc, contentHTML, actions }){
    const el = ensureModal();
    lastFocusEl = document.activeElement;

    el.querySelector('#appModalTitle').textContent = title || '';
    el.querySelector('#appModalDesc').textContent = desc || '';

    const content = el.querySelector('#appModalContent');
    if (contentHTML){
      content.style.display = '';
      content.innerHTML = contentHTML;
    } else {
      content.style.display = 'none';
      content.innerHTML = '';
    }

    const actionsWrap = el.querySelector('#appModalActions');
    actionsWrap.innerHTML = '';

    (actions || []).forEach((a) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `appModal__btn ${a.variant === 'yellow' ? 'appModal__btn--yellow' : ''}`;
      btn.textContent = a.text;
      btn.addEventListener('click', () => a.onClick && a.onClick());
      actionsWrap.appendChild(btn);
    });

    el.classList.add('is-open');

    // focus first action
    setTimeout(() => {
      const first = actionsWrap.querySelector('button');
      first && first.focus();
    }, 0);
  }

  function closeModal(){
    const el = document.getElementById('appModal');
    if (el) el.classList.remove('is-open');
    if (lastFocusEl && lastFocusEl.focus) lastFocusEl.focus();
  }

  function goTo(href){
    window.location.href = href;
  }

  /* ---------- Topbar Flows ---------- */

  // Approve & Generate 3D
  function openApproveFlow(href){
    openModal({
      title: 'Approve Floor Plan',
      desc: 'This will approve the current plan version and start the 3D generation process.',
      contentHTML: `
        <div class="appModal__row">
          <div>Plan status</div>
          <div style="font-weight:900;color: rgba(240,207,26,.95);">Ready to approve</div>
        </div>
        <div class="appModal__row">
          <div>Output</div>
          <div style="font-weight:900;">3D Model</div>
        </div>
      `,
      actions: [
        { text: 'Cancel', onClick: () => { closeModal(); toast('Approval cancelled'); } },
        {
          text: 'Approve & Generate',
          variant: 'yellow',
          onClick: () => {
            closeModal();
            // Real response: store state + show progress overlay
            localStorage.setItem('planApproved', 'true');
            localStorage.setItem('approvedAt', new Date().toISOString());
            toast('Approved. Starting 3D generation…');
            showOverlay('Generating 3D model…', 'Processing will take a few seconds');

            setTimeout(() => {
              hideOverlay();
              goTo(href); // keep your existing target
            }, 900);
          }
        }
      ]
    });
  }

  // Home
  function openHomeFlow(href){
    openModal({
      title: 'Go to Home',
      desc: 'Do you want to return to Home now?',
      actions: [
        { text: 'Stay', onClick: () => { closeModal(); toast('Stayed on current page'); } },
        {
          text: 'Go Home',
          variant: 'yellow',
          onClick: () => {
            closeModal();
            localStorage.setItem('lastVisited', 'floor-plan-review');
            toast('Going to Home…');
            setTimeout(() => goTo(href), 250);
          }
        }
      ]
    });
  }

  // Settings (real in-page modal + optional open settings page)
  function openSettingsFlow(href){
    const reduceMotionSaved = localStorage.getItem('reduceMotion') === 'true';

    openModal({
      title: 'Quick Settings',
      desc: 'Change common preferences. (You can also open the full Settings page.)',
      contentHTML: `
        <div class="appModal__row">
          <div>Reduce Motion</div>
          <label style="display:flex;align-items:center;gap:10px;font-weight:900;">
            <input id="reduceMotionToggle" type="checkbox" ${reduceMotionSaved ? 'checked' : ''} />
            <span>${reduceMotionSaved ? 'ON' : 'OFF'}</span>
          </label>
        </div>
      `,
      actions: [
        {
          text: 'Close',
          onClick: () => {
            closeModal();
            toast('Settings closed');
          }
        },
        {
          text: 'Open Settings Page',
          variant: 'yellow',
          onClick: () => {
            closeModal();
            toast('Opening Settings…');
            setTimeout(() => goTo(href), 250);
          }
        }
      ]
    });

    // Bind toggle
    setTimeout(() => {
      const toggle = document.getElementById('reduceMotionToggle');
      if (!toggle) return;

      const apply = (on) => {
        document.body.classList.toggle('reduce-motion', on);
        localStorage.setItem('reduceMotion', String(on));
        toast(`Reduce Motion: ${on ? 'ON' : 'OFF'}`);
        const label = toggle.parentElement?.querySelector('span');
        if (label) label.textContent = on ? 'ON' : 'OFF';
      };

      // Apply immediately on open
      apply(reduceMotionSaved);

      toggle.addEventListener('change', () => apply(toggle.checked));
    }, 0);
  }

  // Profile (real modal with actions)
  function openProfileFlow(href){
    openModal({
      title: 'Profile',
      desc: 'Choose an action for the current user session.',
      contentHTML: `
        <div class="appModal__row">
          <div>User</div>
          <div style="font-weight:900;">Architect</div>
        </div>
        <div class="appModal__row">
          <div>Status</div>
          <div style="font-weight:900;color: rgba(240,207,26,.95);">Active</div>
        </div>
      `,
      actions: [
        { text: 'Close', onClick: () => { closeModal(); toast('Profile closed'); } },
        {
          text: 'Logout',
          onClick: () => {
            closeModal();
            localStorage.removeItem('planApproved');
            localStorage.removeItem('approvedAt');
            toast('Logged out');
            // optional redirect
            setTimeout(() => goTo('home.html'), 300);
          }
        },
        {
          text: 'View Profile Page',
          variant: 'yellow',
          onClick: () => {
            closeModal();
            toast('Opening Profile…');
            setTimeout(() => goTo(href), 250);
          }
        }
      ]
    });
  }

})();