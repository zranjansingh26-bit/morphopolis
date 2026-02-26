(() => {
  // ===== Config =====
  const LINK_DELAY_MS = 180;
  const EXPORT_MODE = 'download';   // 'download' | 'navigate'
  const SHARE_MODE  = 'clipboard';  // 'clipboard' | 'navigate'

  // ===== Toast =====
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
  function showToast(msg){
    const el = ensureToast();
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 1400);
  }

  // allow other scripts to use toast
  window.appToast = showToast;

  // ===== Helpers =====
  function labelOf(el){
    const aria = el.getAttribute('aria-label');
    if (aria) return aria.trim();
    const txt = (el.textContent || '').replace(/\s+/g,' ').trim();
    return txt || 'Action';
  }

  function isModifiedClick(e){
    return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1;
  }

  function isExternalLink(href){
    try{
      const u = new URL(href, window.location.href);
      return u.origin !== window.location.origin;
    } catch {
      return false;
    }
  }

  function navigateWithToast(e, href, label){
    const a = e.target.closest('a');
    const target = a?.getAttribute('target');
    if (isModifiedClick(e) || target === '_blank' || isExternalLink(href)) return;

    e.preventDefault();
    showToast(`Opening: ${label}`);
    setTimeout(() => window.location.assign(href), LINK_DELAY_MS);
  }

  // ===== Real actions =====
  function exportPlanImageOrGoExport(){
    const img = document.getElementById('planImg');
    const src = img && (img.currentSrc || img.src);

    if (!src) {
      showToast('Opening Export…');
      setTimeout(() => window.location.assign('export.html'), 250);
      return;
    }

    const a = document.createElement('a');
    a.href = src;
    a.download = 'floorplan.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('Exported: floorplan downloaded');
  }

  async function shareCurrentUrl(){
    const url = window.location.href;
    try{
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
        showToast('Shared successfully');
        return;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        showToast('Link copied to clipboard');
        return;
      }
      window.prompt('Copy this link:', url);
      showToast('Copy the link from the prompt');
    } catch {
      showToast('Share cancelled');
    }
  }

  function markActiveRoom(link){
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;
    const rooms = sidebar.querySelectorAll('.rooms a.room');
    rooms.forEach(r => r.classList.remove('active'));
    link.classList.add('active');
  }

  function markActiveVariation(link){
    const vars = document.querySelectorAll('.var-row a.var-card');
    vars.forEach(v => v.classList.remove('primary'));
    link.classList.add('primary');
  }

  // ===== Global click handler =====
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    const link = e.target.closest('a');

    // Buttons: show response, don't block button logic
    if (btn) {
      showToast(labelOf(btn));
      return;
    }

    if (!link) return;

    const href = link.getAttribute('href') || '#';
    const label = labelOf(link);

    // Export
    if (href.endsWith('export.html')) {
      if (EXPORT_MODE === 'download') {
        e.preventDefault();
        exportPlanImageOrGoExport();
      } else {
        navigateWithToast(e, href, label);
      }
      return;
    }

    // Share
    if (href.endsWith('share.html')) {
      if (SHARE_MODE === 'clipboard') {
        e.preventDefault();
        showToast('Preparing share…');
        await shareCurrentUrl();
      } else {
        navigateWithToast(e, href, label);
      }
      return;
    }

    // IMPORTANT: allow Generating to navigate to generating.html
    if (link.classList.contains('generating')) {
      if (!href || href === '#') {
        e.preventDefault();
        showToast('Generating…');
      } else {
        navigateWithToast(e, href, 'Generating');
      }
      return;
    }

    // Sidebar rooms
    if (link.classList.contains('room') && link.closest('.sidebar')) {
      markActiveRoom(link);
      if (!href || href === '#') {
        e.preventDefault();
        showToast(label);
      } else {
        navigateWithToast(e, href, label);
      }
      return;
    }

    // Variation cards A/B/C
    if (link.classList.contains('var-card')) {
      markActiveVariation(link);
      if (!href || href === '#') {
        e.preventDefault();
        showToast(label);
      } else {
        navigateWithToast(e, href, label);
      }
      return;
    }

    // Generate 3D links
    if (href.includes('generate-3d')) {
      if (!isModifiedClick(e)) {
        e.preventDefault();
        showToast('Generating 3D model…');
        setTimeout(() => window.location.assign(href), 650);
      }
      return;
    }

    // Default links
    if (!href || href === '#') {
      e.preventDefault();
      showToast(label);
      return;
    }

    navigateWithToast(e, href, label);
  }, { passive: false });

  // Checkbox feedback
  document.addEventListener('change', (e) => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.type !== 'checkbox') return;

    const id = input.id || 'checkbox';
    showToast(`${id.toUpperCase()} : ${input.checked ? 'ON' : 'OFF'}`);
  });
})();