(() => {
  const toast = (m) => (window.appToast ? window.appToast(m) : console.log(m));

  const LS = {
    layers: 'tool_layers_v1',
    measure: 'tool_measure_v1',
    ruler: 'tool_ruler_v1'
  };

  function read(key, fallback){
    try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); }
    catch { return fallback; }
  }
  function write(key, val){
    localStorage.setItem(key, JSON.stringify(val));
  }

  function ensurePanel(){
    let el = document.getElementById('toolPanel');
    if (el) return el;

    el = document.createElement('div');
    el.id = 'toolPanel';
    el.className = 'toolPanel';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="toolPanel__backdrop" data-close="1"></div>
      <div class="toolPanel__dialog" role="dialog" aria-modal="true" aria-labelledby="toolTitle">
        <div class="toolPanel__head">
          <div class="toolPanel__title" id="toolTitle">Tool</div>
          <button class="toolPanel__close" type="button" data-close="1" aria-label="Close">×</button>
        </div>

        <div class="toolPanel__box" id="toolBody"></div>
      </div>
    `;
    document.body.appendChild(el);

    // close on backdrop / close btn
    el.addEventListener('click', (e) => {
      if (e.target && e.target.getAttribute('data-close') === '1') closePanel();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.classList.contains('is-open')) closePanel();
    });

    return el;
  }

  function openPanel(title, html){
    const panel = ensurePanel();
    panel.querySelector('#toolTitle').textContent = title;
    panel.querySelector('#toolBody').innerHTML = html;
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
  }

  function closePanel(){
    const panel = document.getElementById('toolPanel');
    if (!panel) return;
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
  }

  // ====== Canvas overlay helpers ======
  function getPlanCard(){
    return document.querySelector('.plan-card');
  }

  function ensureOverlay(){
    const card = getPlanCard();
    if (!card) return null;

    let wrap = card.querySelector('.planOverlay');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'planOverlay';
      card.appendChild(wrap);
    }
    return wrap;
  }

  function ensureRulerGrid(){
    const wrap = ensureOverlay();
    if (!wrap) return null;

    let grid = wrap.querySelector('.rulerGrid');
    if (!grid) {
      grid = document.createElement('div');
      grid.className = 'rulerGrid';
      wrap.appendChild(grid);
    }
    return grid;
  }

  function ensureMeasureSvg(){
    const wrap = ensureOverlay();
    if (!wrap) return null;

    let svg = wrap.querySelector('svg.measureSvg');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'measureSvg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('preserveAspectRatio', 'none');
      wrap.appendChild(svg);
    }
    return svg;
  }

  // ====== Layers Panel ======
  function layersPanel(){
    const state = read(LS.layers, {
      walls:true, doors:true, windows:true, furniture:true, annotations:true, opacity: 100
    });

    openPanel('Layers', `
      <div style="font-size:11px;color:rgba(233,238,246,.65);line-height:1.4">
        Toggle layers (demo). Settings are saved in localStorage.
      </div>

      ${layerRow('Walls', 'walls', state.walls)}
      ${layerRow('Doors', 'doors', state.doors)}
      ${layerRow('Windows', 'windows', state.windows)}
      ${layerRow('Furniture', 'furniture', state.furniture)}
      ${layerRow('Annotations', 'annotations', state.annotations)}

      <div class="toolRow">
        <div class="left">
          <div class="t">Plan Opacity</div>
          <div class="m">Affects the displayed plan image</div>
        </div>
        <input id="layerOpacity" type="range" min="35" max="100" value="${state.opacity}">
      </div>

      <div class="toolActions">
        <button class="toolBtn" id="layersReset" type="button">Reset</button>
        <button class="toolBtn yellow" id="layersApply" type="button">Apply</button>
      </div>
    `);

    function layerRow(name, key, checked){
      return `
        <div class="toolRow">
          <div class="left">
            <div class="t">${name}</div>
            <div class="m">${checked ? 'Visible' : 'Hidden'} (demo response)</div>
          </div>
          <input id="layer_${key}" type="checkbox" ${checked ? 'checked' : ''}>
        </div>
      `;
    }

    // bind
    const body = document.getElementById('toolBody');

    body.querySelector('#layersApply').addEventListener('click', () => {
      const next = {
        walls: body.querySelector('#layer_walls').checked,
        doors: body.querySelector('#layer_doors').checked,
        windows: body.querySelector('#layer_windows').checked,
        furniture: body.querySelector('#layer_furniture').checked,
        annotations: body.querySelector('#layer_annotations').checked,
        opacity: parseInt(body.querySelector('#layerOpacity').value, 10)
      };
      write(LS.layers, next);

      // "Real effect": opacity changes on plan image (since it's a static image)
      const planImg = document.getElementById('planImg');
      if (planImg) planImg.style.opacity = String(next.opacity / 100);

      toast('Layers applied');
      closePanel();
    });

    body.querySelector('#layersReset').addEventListener('click', () => {
      write(LS.layers, { walls:true, doors:true, windows:true, furniture:true, annotations:true, opacity:100 });
      toast('Layers reset');
      closePanel();
    });
  }

  // ====== Measure Panel ======
  let measureMode = false;
  let p1 = null; // {x,y} in % of card
  let p2 = null;

  function measurePanel(){
    const state = read(LS.measure, { unit: 'm', metersPer100: 6 }); // calibration
    openPanel('Measure', `
      <div style="font-size:11px;color:rgba(233,238,246,.65);line-height:1.4">
        Click <b>Start Measuring</b>, then click two points on the plan. Result is shown as a real measurement (calibrated).
      </div>

      <div class="toolRow">
        <div class="left">
          <div class="t">Unit</div>
          <div class="m">Display unit</div>
        </div>
        <select id="measureUnit" style="height:36px;border-radius:12px;border:1px solid rgba(255,255,255,.10);background:rgba(255,255,255,.06);color:rgba(233,238,246,.92);padding:0 10px;font-weight:900;">
          <option value="m" ${state.unit === 'm' ? 'selected' : ''}>Meters (m)</option>
          <option value="ft" ${state.unit === 'ft' ? 'selected' : ''}>Feet (ft)</option>
        </select>
      </div>

      <div class="toolRow">
        <div class="left">
          <div class="t">Calibration</div>
          <div class="m">Meters per 100% width (approx)</div>
        </div>
        <input id="calib" type="range" min="2" max="20" step="0.5" value="${state.metersPer100}">
      </div>

      <div class="toolRow">
        <div class="left">
          <div class="t">Result</div>
          <div class="m" id="measureResult">No measurement yet</div>
        </div>
      </div>

      <div class="toolActions">
        <button class="toolBtn" id="measureClear" type="button">Clear</button>
        <button class="toolBtn yellow" id="measureStart" type="button">Start Measuring</button>
      </div>
    `);

    const body = document.getElementById('toolBody');
    const unitSel = body.querySelector('#measureUnit');
    const calib = body.querySelector('#calib');
    const resultEl = body.querySelector('#measureResult');

    unitSel.addEventListener('change', () => {
      const s = read(LS.measure, { unit:'m', metersPer100: 6 });
      s.unit = unitSel.value;
      write(LS.measure, s);
      toast('Measure unit: ' + (s.unit === 'm' ? 'Meters' : 'Feet'));
      updateResultText();
    });

    calib.addEventListener('input', () => {
      const s = read(LS.measure, { unit:'m', metersPer100: 6 });
      s.metersPer100 = parseFloat(calib.value);
      write(LS.measure, s);
      toast('Calibration updated');
      updateResultText();
    });

    body.querySelector('#measureStart').addEventListener('click', () => {
      measureMode = true;
      p1 = null; p2 = null;
      drawMeasure(null);
      toast('Measure mode: click 2 points on plan');
      closePanel();
    });

    body.querySelector('#measureClear').addEventListener('click', () => {
      measureMode = false;
      p1 = null; p2 = null;
      drawMeasure(null);
      toast('Measurement cleared');
      closePanel();
    });

    function updateResultText(){
      if (!p1 || !p2) { resultEl.textContent = 'No measurement yet'; return; }
      const dist = computeDistance();
      resultEl.textContent = dist;
    }

    // preload existing measure if present
    updateResultText();
  }

  function computeDistance(){
    const state = read(LS.measure, { unit:'m', metersPer100: 6 });
    // distance in "percent units" (0..100)
    const dx = (p2.x - p1.x);
    const dy = (p2.y - p1.y);
    const d = Math.sqrt(dx*dx + dy*dy);

    // map 100% width to metersPer100
    const meters = (d / 100) * state.metersPer100;

    if (state.unit === 'ft') {
      const ft = meters * 3.28084;
      return ft.toFixed(2) + ' ft';
    }
    return meters.toFixed(2) + ' m';
  }

  function drawMeasure(){
    const card = getPlanCard();
    if (!card) return;
    const svg = ensureMeasureSvg();
    if (!svg) return;

    svg.innerHTML = '';
    if (!p1 || !p2) return;

    // Use percent coordinates in viewBox 0..100
    svg.setAttribute('viewBox', '0 0 100 100');

    const line = document.createElementNS('http://www.w3.org/2000/svg','line');
    line.setAttribute('x1', p1.x); line.setAttribute('y1', p1.y);
    line.setAttribute('x2', p2.x); line.setAttribute('y2', p2.y);
    line.setAttribute('stroke', 'rgba(240,207,26,.95)');
    line.setAttribute('stroke-width', '0.7');
    line.setAttribute('stroke-linecap','round');

    const c1 = document.createElementNS('http://www.w3.org/2000/svg','circle');
    c1.setAttribute('cx', p1.x); c1.setAttribute('cy', p1.y);
    c1.setAttribute('r', '1.2');
    c1.setAttribute('fill', 'rgba(240,207,26,.95)');

    const c2 = document.createElementNS('http://www.w3.org/2000/svg','circle');
    c2.setAttribute('cx', p2.x); c2.setAttribute('cy', p2.y);
    c2.setAttribute('r', '1.2');
    c2.setAttribute('fill', 'rgba(240,207,26,.95)');

    const text = document.createElementNS('http://www.w3.org/2000/svg','text');
    text.setAttribute('x', (p1.x + p2.x)/2);
    text.setAttribute('y', (p1.y + p2.y)/2);
    text.setAttribute('fill', 'rgba(240,207,26,.98)');
    text.setAttribute('font-size', '3.2');
    text.setAttribute('font-weight', '900');
    text.setAttribute('text-anchor', 'middle');
    text.textContent = computeDistance();

    svg.appendChild(line);
    svg.appendChild(c1);
    svg.appendChild(c2);
    svg.appendChild(text);

    toast('Measured: ' + text.textContent);
  }

  // Capture clicks on plan when measure mode is on
  document.addEventListener('click', (e) => {
    if (!measureMode) return;

    const card = getPlanCard();
    if (!card) return;

    // Only clicks inside the plan card (not on buttons)
    if (!e.target.closest('.plan-card')) return;
    if (e.target.closest('button, a')) return;

    const rect = card.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    if (!p1) {
      p1 = { x: +x.toFixed(2), y: +y.toFixed(2) };
      toast('Point 1 set');
      return;
    }
    if (!p2) {
      p2 = { x: +x.toFixed(2), y: +y.toFixed(2) };
      measureMode = false; // done after 2 points
      drawMeasure();
      return;
    }
  });

  // ====== Ruler Panel ======
  function rulerPanel(){
    const state = read(LS.ruler, { grid: false, gridSize: 24 });
    openPanel('Ruler', `
      <div style="font-size:11px;color:rgba(233,238,246,.65);line-height:1.4">
        Toggle a grid overlay on the plan (real visible effect).
      </div>

      <div class="toolRow">
        <div class="left">
          <div class="t">Grid Overlay</div>
          <div class="m">Show grid on the plan card</div>
        </div>
        <input id="gridToggle" type="checkbox" ${state.grid ? 'checked' : ''}>
      </div>

      <div class="toolRow">
        <div class="left">
          <div class="t">Grid Size</div>
          <div class="m">Spacing (px). Saved</div>
        </div>
        <input id="gridSize" type="range" min="12" max="60" step="2" value="${state.gridSize}">
      </div>

      <div class="toolActions">
        <button class="toolBtn" id="rulerReset" type="button">Reset</button>
        <button class="toolBtn yellow" id="rulerApply" type="button">Apply</button>
      </div>
    `);

    const body = document.getElementById('toolBody');

    body.querySelector('#rulerApply').addEventListener('click', () => {
      const next = {
        grid: body.querySelector('#gridToggle').checked,
        gridSize: parseInt(body.querySelector('#gridSize').value, 10)
      };
      write(LS.ruler, next);
      applyRuler(next);
      toast('Ruler applied');
      closePanel();
    });

    body.querySelector('#rulerReset').addEventListener('click', () => {
      const next = { grid:false, gridSize:24 };
      write(LS.ruler, next);
      applyRuler(next);
      toast('Ruler reset');
      closePanel();
    });
  }

  function applyRuler(state){
    const grid = ensureRulerGrid();
    if (!grid) return;

    grid.style.background =
      `repeating-linear-gradient(0deg, rgba(80,210,220,.10) 0, rgba(80,210,220,.10) 1px, transparent 1px, transparent ${state.gridSize}px),
       repeating-linear-gradient(90deg, rgba(80,210,220,.10) 0, rgba(80,210,220,.10) 1px, transparent 1px, transparent ${state.gridSize}px)`;

    grid.classList.toggle('is-on', !!state.grid);
  }

  // Apply stored ruler state on load
  document.addEventListener('DOMContentLoaded', () => {
    applyRuler(read(LS.ruler, { grid:false, gridSize:24 }));

    // Apply stored layer opacity on load
    const layers = read(LS.layers, { opacity:100 });
    const planImg = document.getElementById('planImg');
    if (planImg && layers.opacity) planImg.style.opacity = String(layers.opacity / 100);
  });

  // ====== Intercept toolbar icon clicks (Layers / Measure / Ruler) ======
  document.addEventListener('click', (e) => {
    const t = e.target.closest('a[aria-label="Layers"], a[aria-label="Measure"], a[aria-label="Ruler"], button[aria-label="Layers"], button[aria-label="Measure"], button[aria-label="Ruler"]');
    if (!t) return;

    // Only target the 5 toolbar icons area
    if (!t.closest('.toolicons')) return;

    e.preventDefault();
    e.stopImmediatePropagation(); // stop ui-actions.js navigation/toast for this click

    const label = t.getAttribute('aria-label');
    if (label === 'Layers') { toast('Layers opened'); layersPanel(); return; }
    if (label === 'Measure') { toast('Measure opened'); measurePanel(); return; }
    if (label === 'Ruler') { toast('Ruler opened'); rulerPanel(); return; }
  }, true);

})();