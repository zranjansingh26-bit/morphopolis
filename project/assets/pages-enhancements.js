(() => {
  // Run after DOM is ready
  document.addEventListener('DOMContentLoaded', () => {
    const toast = (msg) => (window.appToast ? window.appToast(msg) : null);

    // ===== SETTINGS: Reset confirmation =====
    const resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
      // Capture phase so we can cancel the original handler if user clicks "Cancel"
      resetBtn.addEventListener('click', (e) => {
        const ok = window.confirm('Reset local preferences?\n\nThis will clear demo preferences and approval state.');
        if (!ok) {
          e.preventDefault();
          e.stopImmediatePropagation();
          toast('Reset cancelled');
          return;
        }
        // Let the page's existing reset logic run, then show response
        setTimeout(() => toast('Preferences reset'), 50);
      }, true);
    }

    // ===== PROFILE: Logout confirmation + controlled redirect =====
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        const ok = window.confirm('Logout now?');
        if (!ok) {
          e.preventDefault();
          e.stopImmediatePropagation();
          toast('Logout cancelled');
          return;
        }

        // Prevent any existing logout handler so we control response + redirect timing
        e.preventDefault();
        e.stopImmediatePropagation();

        // Real action
        localStorage.removeItem('planApproved');
        localStorage.removeItem('approvedAt');

        toast('Logged out');
        setTimeout(() => { window.location.href = 'home.html'; }, 350);
      }, true);
    }
  });
})();