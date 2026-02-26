(() => {
  document.addEventListener('DOMContentLoaded', () => {
    // avoid duplicates
    if (document.querySelector('[data-support-btn="1"]')) return;

    const a = document.createElement('a');
    a.href = '/project/support.html';
    a.className = 'supportBtn';
    a.setAttribute('aria-label', 'Support');
    a.setAttribute('data-support-btn', '1');
    a.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 18h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <path d="M9.5 9.5a2.5 2.5 0 1 1 3.8 2.1c-.9.55-1.3 1.1-1.3 2.4v.5"
              stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <path d="M12 22a10 10 0 1 0-10-10 10 10 0 0 0 10 10Z"
              stroke="currentColor" stroke-width="1.6" opacity=".8"/>
      </svg>
      Support
    `;

    // Try common top-right containers (your pages use different layouts)
    const slot =
      document.querySelector('.top-actions') ||
      document.querySelector('.topRight') ||
      document.querySelector('.actions') ||
      document.querySelector('.topbar');

    if (slot) {
      // add at the right end
      slot.appendChild(a);
    } else {
      // fallback: fixed top-right
      a.style.position = 'fixed';
      a.style.top = '12px';
      a.style.right = '12px';
      a.style.zIndex = '9999';
      document.body.appendChild(a);
    }
  });
})();