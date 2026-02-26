(() => {
  async function loadTopbar(){
    const host = document.getElementById('appTopbar');
    if (!host) return;

    const res = await fetch('/project/components/topbar.html', { cache: 'no-cache' });
    host.innerHTML = await res.text();

    // set active link based on current page
    const p = (location.pathname || '').toLowerCase();

    let active = '';
    if (p.includes('/support')) active = 'support';
    else if (p.includes('/library')) active = 'library';
    else if (p.includes('/projects')) active = 'projects';
    else active = 'dashboard';

    host.querySelectorAll('.uNav a').forEach(a => {
      a.classList.toggle('is-active', a.getAttribute('data-nav') === active);
    });
  }

  document.addEventListener('DOMContentLoaded', loadTopbar);
})();