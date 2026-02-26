(() => {
  const toast = (m) => (window.appToast ? window.appToast(m) : console.log(m));

  // ---------- Helpers: find sidebar and update values without needing HTML changes ----------
  function updateStat(label, valueHTML){
    // Finds a .stat where .k matches label
    const stats = document.querySelectorAll('.sidebar .stat');
    for (const s of stats){
      const k = s.querySelector('.k');
      const v = s.querySelector('.v');
      if (k && v && k.textContent.trim().toUpperCase() === label.toUpperCase()){
        v.innerHTML = valueHTML;
        return true;
      }
    }
    return false;
  }

  function updateTotalArea(m2){
    const val = (Math.round(m2 * 10) / 10).toString().replace(/\.0$/, '');
    updateStat('TOTAL AREA', `${val} <small>m²</small>`);
    localStorage.setItem('fp_totalArea_m2', String(m2));
  }

  function updateRoomsCount(n){
    updateStat('ROOMS', String(n));
  }

  function replaceRoomSchedule(rooms){
    // Find the room schedule container on the sidebar
    const sections = document.querySelectorAll('.sidebar .side-section');
    let container = null;
    for (const sec of sections){
      const head = sec.querySelector('.section-head .h');
      if (head && head.textContent.toUpperCase().includes('ROOM SCHEDULE')){
        container = sec.querySelector('.rooms');
        break;
      }
    }
    if (!container) return;

    container.innerHTML = rooms.map((r, i) => {
      const area = (Math.round(r.area * 10) / 10).toString().replace(/\.0$/, '');
      return `
        <a class="room ${i === 0 ? 'active' : ''}" href="/project/rooms.html" aria-label="${r.name}">
          <div>
            <div class="name">${r.name}</div>
            <div class="meta">Imported • Auto</div>
          </div>
          <div class="area">${area} m²</div>
        </a>
      `;
    }).join('');

    updateRoomsCount(rooms.length);
  }

  // ---------- IndexedDB store for imported image ----------
  const DB_NAME = 'morphopolis_files';
  const STORE = 'blobs';
  const DB_KEY = 'floorplanImage';

  function openDB(){
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function dbSet(blob){
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(blob, DB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  async function dbGet(){
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(DB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  // ---------- Modal ----------
  function ensureModal(){
    let el = document.getElementById('fpSmartModal');
    if (el) return el;

    el = document.createElement('div');
    el.id = 'fpSmartModal';
    el.className = 'fpSmartModal';
    el.innerHTML = `
      <div class="fpSmartModal__back" data-close="1"></div>
      <div class="fpSmartModal__card" role="dialog" aria-modal="true" aria-labelledby="fpSmartTitle">
        <div class="fpSmartModal__head">
          <div class="fpSmartModal__title" id="fpSmartTitle">Smart Import</div>
          <button class="fpSmartModal__close" type="button" data-close="1">×</button>
        </div>

        <div class="fpSmartModal__info">
          Workflow: <b>Import</b> → <b>Calibrate</b> → <b>Trace Area</b> → (optional) <b>OCR Rooms</b>.
        </div>

        <div class="fpSmartModal__grid">
          <div class="fpBox">
            <div class="fpBoxTitle">SCALE & AREA</div>
            <div id="fpScaleInfo" style="font-size:12px;color:rgba(233,238,246,.75);line-height:1.45;">
              Scale: <b id="fpScaleVal">Not calibrated</b><br>
              Total Area: <b id="fpAreaVal">—</b>
            </div>

            <div class="fpActions" style="justify-content:flex-start;margin-top:10px;">
              <button class="fpBtn" id="fpCalibBtn" type="button">Calibrate Scale</button>
              <button class="fpBtn yellow" id="fpTraceBtn" type="button">Trace Total Area</button>
            </div>

            <div class="fpHint">Calibration: click 2 points on the plan, enter real distance in meters.</div>
            <div class="fpHint">Tracing: click boundary points, double‑click to finish.</div>
          </div>

          <div class="fpBox">
            <div class="fpBoxTitle">ROOM SCHEDULE (OCR)</div>
            <div style="font-size:12px;color:rgba(233,238,246,.75);line-height:1.45;">
              OCR tries to find room names + “m²” values. You can edit before applying.
            </div>

            <div class="fpActions" style="justify-content:flex-start;margin-top:10px;">
              <button class="fpBtn yellow" id="fpOcrBtn" type="button">Run OCR</button>
              <button class="fpBtn" id="fpApplyRoomsBtn" type="button">Apply Rooms</button>
            </div>

            <div class="fpRooms" id="fpRooms"></div>
            <div class="fpHint" id="fpOcrHint">No OCR results yet.</div>
          </div>
        </div>

        <div class="fpActions">
          <button class="fpBtn" type="button" data-close="1">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(el);

    el.addEventListener('click', (e) => {
      if (e.target && e.target.getAttribute('data-close') === '1') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.classList.contains('is-open')) closeModal();
    });

    return el;
  }

  function openModal(){
    const el = ensureModal();
    el.classList.add('is-open');
  }
  function closeModal(){
    const el = document.getElementById('fpSmartModal');
    if (!el) return;
    el.classList.remove('is-open');
  }

  // ---------- Overlay canvas + coordinate mapping ----------
  let mode = null; // 'calib' | 'trace'
  let pts = [];    // {cx,cy, ix,iy}
  let mPerImgPx = parseFloat(localStorage.getItem('fp_mPerImgPx') || '0'); // meters per image pixel
  let lastRooms = [];

  function ensureOverlay(){
    const card = document.querySelector('.plan-card');
    if (!card) return null;

    let c = document.getElementById('fpOverlayCanvas');
    if (c) return c;

    c = document.createElement('canvas');
    c.id = 'fpOverlayCanvas';
    c.className = 'fpOverlayCanvas';
    card.appendChild(c);

    const resize = () => {
      const r = card.getBoundingClientRect();
      c.width = Math.round(r.width);
      c.height = Math.round(r.height);
      draw();
    };
    new ResizeObserver(resize).observe(card);
    resize();
    return c;
  }

  function enableOverlayClicks(on){
    const c = ensureOverlay();
    if (!c) return;
    c.style.pointerEvents = on ? 'auto' : 'none';
    c.style.cursor = on ? 'crosshair' : 'default';
  }

  function getImageRect(){
    const img = document.getElementById('planImg');
    return img ? img.getBoundingClientRect() : null;
  }

  function mapClickToImage(e){
    const overlay = document.getElementById('fpOverlayCanvas');
    const cardRect = overlay.getBoundingClientRect();
    const cx = e.clientX - cardRect.left;
    const cy = e.clientY - cardRect.top;

    const img = document.getElementById('planImg');
    const ir = getImageRect();
    if (!img || !ir) return null;

    // Only accept clicks inside the visible image box
    if (e.clientX < ir.left || e.clientX > ir.right || e.clientY < ir.top || e.clientY > ir.bottom) {
      toast('Click inside the plan image');
      return null;
    }

    const rx = (e.clientX - ir.left) / ir.width;
    const ry = (e.clientY - ir.top) / ir.height;

    const ix = rx * img.naturalWidth;
    const iy = ry * img.naturalHeight;

    return { cx, cy, ix, iy };
  }

  function draw(){
    const c = document.getElementById('fpOverlayCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0,0,c.width,c.height);
    if (!pts.length) return;

    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(240,207,26,.95)';
    ctx.fillStyle = 'rgba(240,207,26,.95)';

    pts.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, 4, 0, Math.PI*2);
      ctx.fill();
    });

    ctx.beginPath();
    ctx.moveTo(pts[0].cx, pts[0].cy);
    for (let i=1;i<pts.length;i++) ctx.lineTo(pts[i].cx, pts[i].cy);

    if (mode === 'trace' && pts.length > 2) ctx.lineTo(pts[0].cx, pts[0].cy);
    ctx.stroke();
  }

  function distImgPx(a,b){
    const dx = a.ix-b.ix, dy = a.iy-b.iy;
    return Math.sqrt(dx*dx + dy*dy);
  }

  function polygonAreaPx2(points){
    let area = 0;
    for (let i=0;i<points.length;i++){
      const j = (i+1) % points.length;
      area += points[i].ix * points[j].iy - points[j].ix * points[i].iy;
    }
    return Math.abs(area)/2;
  }

  function updateModalScaleArea(){
    const scaleEl = document.getElementById('fpScaleVal');
    const areaEl = document.getElementById('fpAreaVal');
    if (!scaleEl || !areaEl) return;

    if (mPerImgPx > 0) scaleEl.textContent = `${mPerImgPx.toFixed(6)} m/px`;
    else scaleEl.textContent = 'Not calibrated';

    const savedArea = parseFloat(localStorage.getItem('fp_totalArea_m2') || '');
    if (!Number.isNaN(savedArea)) areaEl.textContent = `${(Math.round(savedArea*10)/10)} m²`;
    else areaEl.textContent = '—';
  }

  // ---------- OCR ----------
  async function loadTesseract(){
    if (window.Tesseract) return window.Tesseract;
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://unpkg.com/tesseract.js@5.0.5/dist/tesseract.min.js';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return window.Tesseract;
  }

  function parseRoomsFromText(text){
    const cleaned = text.replace(/\s+/g, ' ').trim();

    // grab patterns like "BEDROOM 12.5 m²"
    const rx = /([A-Z][A-Z \-]{3,30})\s*[:\-]?\s*(\d{1,4}(?:\.\d+)?)\s*(m2|m²)/g;
    const rooms = [];
    let m;
    while ((m = rx.exec(cleaned)) !== null) {
      const name = m[1].trim().replace(/\s{2,}/g,' ');
      const area = parseFloat(m[2]);
      if (!Number.isNaN(area)) rooms.push({ name, area });
    }

    if (rooms.length) return rooms;

    // fallback: if only areas exist, make Room 1..N
    const areas = [...cleaned.matchAll(/(\d{1,4}(?:\.\d+)?)\s*(m2|m²)/g)]
      .map(x => parseFloat(x[1]))
      .filter(n => !Number.isNaN(n))
      .slice(0, 12);

    return areas.map((a,i) => ({ name: `ROOM ${i+1}`, area: a }));
  }

  function renderRoomsEditor(rooms){
    const wrap = document.getElementById('fpRooms');
    const hint = document.getElementById('fpOcrHint');
    if (!wrap || !hint) return;

    wrap.innerHTML = '';
    if (!rooms.length){
      hint.textContent = 'No rooms detected. Try a clearer image or run calibration + trace area.';
      return;
    }

    hint.textContent = `Detected ${rooms.length} item(s). You can edit before applying.`;

    rooms.forEach((r, idx) => {
      const row = document.createElement('div');
      row.className = 'fpRoomRow';
      row.innerHTML = `
        <input type="text" value="${r.name.replaceAll('"','&quot;')}" data-room-name="${idx}">
        <input type="text" value="${r.area}" data-room-area="${idx}">
      `;
      wrap.appendChild(row);
    });
  }

  function readRoomsEditor(){
    const wrap = document.getElementById('fpRooms');
    if (!wrap) return [];
    const names = wrap.querySelectorAll('input[data-room-name]');
    const areas = wrap.querySelectorAll('input[data-room-area]');

    const out = [];
    for (let i=0;i<names.length;i++){
      const name = names[i].value.trim() || `ROOM ${i+1}`;
      const area = parseFloat(areas[i].value);
      if (!Number.isNaN(area)) out.push({ name, area });
    }
    return out;
  }

  async function runOCR(){
    const img = document.getElementById('planImg');
    if (!img) { toast('No plan image'); return; }

    toast('OCR running… (can take time)');
    const Tesseract = await loadTesseract();

    const res = await Tesseract.recognize(img.src, 'eng');
    const text = (res.data && res.data.text) ? res.data.text : '';

    const rooms = parseRoomsFromText(text);
    lastRooms = rooms;

    // Best effort: set total area as largest m² found
    const maxArea = rooms.map(r => r.area).reduce((a,b) => Math.max(a,b), 0);
    if (maxArea > 0) updateTotalArea(maxArea);

    renderRoomsEditor(rooms);
    updateModalScaleArea();
    toast('OCR finished');
  }

  // ---------- Import image ----------
  async function applyImportedBlob(blob){
    const url = URL.createObjectURL(blob);

    const img = document.getElementById('planImg');
    if (img) img.src = url;

    // update variation thumbnails to match import (optional)
    document.querySelectorAll('.var-thumb').forEach(t => t.src = url);

    await dbSet(blob);

    toast('Floorplan imported');
    openModal();
    updateModalScaleArea();
  }

  async function restoreOnLoad(){
    const blob = await dbGet();
    if (!blob) return;
    const url = URL.createObjectURL(blob);

    const img = document.getElementById('planImg');
    if (img) img.src = url;

    // restore computed total area
    const a = parseFloat(localStorage.getItem('fp_totalArea_m2') || '');
    if (!Number.isNaN(a)) updateTotalArea(a);
  }

  // ---------- Calibration + Tracing ----------
  function startCalib(){
    mode = 'calib';
    pts = [];
    ensureOverlay();
    enableOverlayClicks(true);
    toast('Calibration: click 2 points');
  }

  function startTrace(){
    if (!(mPerImgPx > 0)){
      toast('Calibrate scale first');
      return;
    }
    mode = 'trace';
    pts = [];
    ensureOverlay();
    enableOverlayClicks(true);
    toast('Trace boundary: click points, double-click to finish');
  }

  function finishCalib(){
    const px = distImgPx(pts[0], pts[1]);
    const metersStr = prompt('Enter real distance between the two points (meters):', '5');
    if (!metersStr) { toast('Calibration cancelled'); return; }
    const meters = parseFloat(metersStr);
    if (Number.isNaN(meters) || meters <= 0) { toast('Invalid distance'); return; }

    mPerImgPx = meters / px;
    localStorage.setItem('fp_mPerImgPx', String(mPerImgPx));

    enableOverlayClicks(false);
    updateModalScaleArea();
    toast('Scale calibrated');
  }

  function finishTrace(){
    const areaPx2 = polygonAreaPx2(pts);
    const areaM2 = areaPx2 * (mPerImgPx * mPerImgPx);

    updateTotalArea(areaM2);
    enableOverlayClicks(false);
    updateModalScaleArea();

    toast(`Total area computed: ${areaM2.toFixed(1)} m²`);
  }

  // ---------- Wiring ----------
  document.addEventListener('DOMContentLoaded', async () => {
    // restore imported plan if exists
    restoreOnLoad().catch(console.error);

    const importBtn = document.getElementById('importBtn');
    const importFile = document.getElementById('importFile');

    if (!importBtn || !importFile){
      console.warn('Smart import: missing importBtn/importFile');
      return;
    }

    // Capture-phase so other listeners can't block it
    importBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      importFile.value = '';
      importFile.click();
    }, true);

    importFile.addEventListener('change', async () => {
      const file = importFile.files && importFile.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { toast('Select an image'); return; }
      await applyImportedBlob(file);
    });

    // modal buttons
    const modal = ensureModal();
    modal.querySelector('#fpCalibBtn').addEventListener('click', startCalib);
    modal.querySelector('#fpTraceBtn').addEventListener('click', startTrace);
    modal.querySelector('#fpOcrBtn').addEventListener('click', runOCR);

    modal.querySelector('#fpApplyRoomsBtn').addEventListener('click', () => {
      const rooms = readRoomsEditor();
      if (!rooms.length) { toast('No rooms to apply'); return; }
      replaceRoomSchedule(rooms);

      // If total area not traced/calibrated, set it as sum of rooms (best effort)
      const sum = rooms.reduce((s,r) => s + r.area, 0);
      if (!Number.isNaN(sum) && sum > 0) updateTotalArea(sum);

      toast('Room schedule applied');
    });

    // overlay click handling
    document.addEventListener('click', (e) => {
      const c = document.getElementById('fpOverlayCanvas');
      if (!c || c.style.pointerEvents !== 'auto') return;
      if (!e.target.closest('#fpOverlayCanvas')) return;

      const p = mapClickToImage(e);
      if (!p) return;

      pts.push(p);
      draw();

      if (mode === 'calib' && pts.length === 2) finishCalib();
    });

    document.addEventListener('dblclick', (e) => {
      const c = document.getElementById('fpOverlayCanvas');
      if (!c || c.style.pointerEvents !== 'auto') return;
      if (!e.target.closest('#fpOverlayCanvas')) return;

      if (mode === 'trace' && pts.length >= 3) finishTrace();
    });

    // show saved calibration if any
    const savedScale = parseFloat(localStorage.getItem('fp_mPerImgPx') || '');
    if (!Number.isNaN(savedScale) && savedScale > 0) mPerImgPx = savedScale;
  });
})();