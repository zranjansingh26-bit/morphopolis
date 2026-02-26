(() => {
  function toast(msg){
    if (window.appToast) return window.appToast(msg);
    console.log(msg);
  }

  function ensureOverlay(){
    let el = document.getElementById('procOverlay');
    if (!el){
      el = document.createElement('div');
      el.id = 'procOverlay';
      el.className = 'procOverlay';
      el.innerHTML = `
        <div class="procOverlay__card" role="status" aria-live="polite" aria-atomic="true">
          <div class="procOverlay__title" id="procTitle">Processing…</div>
          <div class="procOverlay__sub" id="procSub">Please wait</div>
        </div>
      `;
      document.body.appendChild(el);
    }
    return el;
  }

  function showOverlay(title, sub){
    const el = ensureOverlay();
    el.querySelector('#procTitle').textContent = title || 'Processing…';
    el.querySelector('#procSub').textContent = sub || 'Please wait';
    el.classList.add('is-show');
  }

  function hideOverlay(){
    const el = document.getElementById('procOverlay');
    if (el) el.classList.remove('is-show');
  }

  // Convert slider value (6..30) to bar width %
  function barPct(val, min, max){
    return ((val - min) / (max - min)) * 100;
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Elements (only if section exists on the page)
    const range = document.getElementById('minRoomRange');
    const valueEl = document.getElementById('minRoomValue');
    const barFill = document.getElementById('minRoomBar');
    const barWrap = document.querySelector('.bar-wrap');

    const ada = document.getElementById('ada');
    const solar = document.getElementById('solar');

    const modifyBtn = document.getElementById('modify2dBtn');
    const regenBtn = document.getElementById('regen2dBtn');
    const gen3dBtn = document.getElementById('generate3dBtn');

    // If this page doesn't have the constraints section, do nothing
    if (!range || !valueEl || !barFill || !barWrap) return;

    const min = parseFloat(range.min);
    const max = parseFloat(range.max);

    // Restore saved values
    const savedMinRoom = localStorage.getItem('minRoomSize');
    if (savedMinRoom) range.value = savedMinRoom;

    const savedAda = localStorage.getItem('constraint_ada');
    if (savedAda !== null) ada.checked = (savedAda === 'true');

    const savedSolar = localStorage.getItem('constraint_solar');
    if (savedSolar !== null) solar.checked = (savedSolar === 'true');

    function render(){
      const v = parseFloat(range.value);
      valueEl.textContent = (Math.round(v * 10) / 10).toString().replace(/\.0$/, '');
      barFill.style.width = `${barPct(v, min, max)}%`;
      barWrap.setAttribute('aria-valuenow', String(v));
      localStorage.setItem('minRoomSize', String(v));
    }

    // Live slider response
    range.addEventListener('input', () => {
      render();
      toast(`Minimum Room Size: ${valueEl.textContent}m²`);
    });

    // Checkbox responses + persist
    ada.addEventListener('change', () => {
      localStorage.setItem('constraint_ada', String(ada.checked));
      toast(`ADA Compliance: ${ada.checked ? 'ON' : 'OFF'}`);
    });

    solar.addEventListener('change', () => {
      localStorage.setItem('constraint_solar', String(solar.checked));
      toast(`Max Solar Gain: ${solar.checked ? 'ON' : 'OFF'}`);
    });

    // Modify 2D
    if (modifyBtn){
      modifyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const ok = confirm('Open Modify 2D Plan?');
        if (!ok) { toast('Modify cancelled'); return; }

        localStorage.setItem('lastAction', 'modify-2d');
        toast('Opening Modify 2D Plan…');
        setTimeout(() => window.location.assign(modifyBtn.href), 250);
      });
    }

    // Regenerate 2D
    if (regenBtn){
      regenBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const ok = confirm('Regenerate 2D Plan now?');
        if (!ok) { toast('Regenerate cancelled'); return; }

        localStorage.setItem('lastAction', 'regenerate-2d');
        showOverlay('Regenerating 2D plan…', 'Applying constraints and recalculating layout');
        toast('Regenerating 2D Plan…');

        setTimeout(() => {
          hideOverlay();
          window.location.assign(regenBtn.href);
        }, 900);
      });
    }

    // Generate 3D
    if (gen3dBtn){
      gen3dBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const ok = confirm('Approve constraints and generate 3D model?');
        if (!ok) { toast('3D generation cancelled'); return; }

        localStorage.setItem('lastAction', 'generate-3d');
        localStorage.setItem('generate3dAt', new Date().toISOString());

        showOverlay('Generating 3D model…', 'Estimated time: ~12–15 seconds');
        toast('Generating 3D model…');

        setTimeout(() => {
          hideOverlay();
          window.location.assign(gen3dBtn.href);
        }, 1100);
      });
    }

    // Initial render
    render();
  });
})();