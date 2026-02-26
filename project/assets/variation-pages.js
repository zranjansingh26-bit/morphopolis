(() => {
  const toast = (msg) => (window.appToast ? window.appToast(msg) : null);

  function setVariation(v){
    localStorage.setItem('activeVariation', v);
    localStorage.setItem('activeVariationAt', new Date().toISOString());
  }

  function initVariationPage(){
    const root = document.documentElement;
    const variation = root.getAttribute('data-variation'); // A/B/C
    if (!variation) return;

    // Show current variation label (if placeholders exist)
    const vEls = document.querySelectorAll('[data-bind="variation"]');
    vEls.forEach(el => el.textContent = variation);

    // Apply button
    const applyBtn = document.getElementById('applyVariationBtn');
    if (applyBtn) {
      applyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        setVariation(variation);
        toast && toast(`Applied: Variation ${variation}`);
        setTimeout(() => { window.location.href = 'index.html'; }, 300);
      });
    }

    // Mark as viewed
    localStorage.setItem(`variationViewed_${variation}`, 'true');
  }

  function initGeneratingPage(){
    if (!document.body.classList.contains('page-generating')) return;

    const bar = document.getElementById('genBarFill');
    const pct = document.getElementById('genPct');
    const step = document.getElementById('genStep');
    const doneBox = document.getElementById('genDoneBox');
    const cancelBtn = document.getElementById('cancelGenBtn');

    const steps = [
      { at: 10, text: 'Initializing model pipeline…' },
      { at: 28, text: 'Analyzing circulation + zoning…' },
      { at: 52, text: 'Optimizing adjacency + daylight…' },
      { at: 76, text: 'Refining layout constraints…' },
      { at: 92, text: 'Finalizing generated variation…' },
    ];

    let value = 0;
    let stepIndex = 0;

    toast && toast('Generation started…');

    const timer = setInterval(() => {
      value = Math.min(100, value + 2);

      if (bar) bar.style.width = value + '%';
      if (pct) pct.textContent = value + '%';

      if (step && stepIndex < steps.length && value >= steps[stepIndex].at) {
        step.textContent = steps[stepIndex].text;
        stepIndex++;
      }

      if (value >= 100) {
        clearInterval(timer);

        localStorage.setItem('lastGenerationStatus', 'done');
        localStorage.setItem('lastGenerationAt', new Date().toISOString());

        if (step) step.textContent = 'Done. A new variation is ready to review.';
        if (doneBox) doneBox.style.display = '';

        toast && toast('Generation complete');
      }
    }, 120);

    if (cancelBtn) {
      cancelBtn.addEventListener('click', (e) => {
        e.preventDefault();
        clearInterval(timer);
        localStorage.setItem('lastGenerationStatus', 'cancelled');
        toast && toast('Generation cancelled');
        setTimeout(() => { window.location.href = 'index.html'; }, 250);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initVariationPage();
    initGeneratingPage();
  });
})();