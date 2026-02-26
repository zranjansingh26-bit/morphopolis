const fs = require("fs");

const pages = [
  "approve-generate-3d.html",
  "home.html",
  "settings.html",
  "profile.html",
  "search.html",
  "layers.html",
  "measure.html",
  "ruler.html",
  "export.html",
  "share.html",
  "plan-detail.html",
  "navigate.html",
  "variation-a.html",
  "variation-b.html",
  "variation-c.html",
  "generating.html",
  "total-area.html",
  "rooms.html",
  "room-master-bedroom.html",
  "room-living-lounge.html",
  "room-dining-area.html",
  "room-guest-suite.html",
  "modify-2d.html",
  "regenerate-2d.html",
  "generate-3d-model.html",
];

function niceTitle(file){
  return file
    .replace(".html","")
    .replace(/[-_]/g," ")
    .replace(/\b\w/g, c => c.toUpperCase());
}

function pageHtml(title){
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    body{margin:0;font-family:Inter,system-ui,Segoe UI,Roboto,Arial;background:linear-gradient(#2c2e34,#2a2c32);color:#e9eef6;}
    .topbar{height:56px;background:linear-gradient(#213447,#1f3041);border-bottom:1px solid rgba(255,255,255,.08);display:flex;align-items:center;justify-content:space-between;padding:0 14px;gap:12px;}
    .brand{display:flex;align-items:center;gap:10px;font-weight:800;}
    .logo{width:28px;height:28px;border-radius:8px;background:#f0cf1a;display:grid;place-items:center;color:#1b1b1b;font-weight:900;}
    .btn{display:inline-flex;align-items:center;justify-content:center;height:34px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.10);background:rgba(255,255,255,.06);color:#e9eef6;text-decoration:none;font-weight:800;}
    .btn-yellow{background:#f0cf1a;color:#1b1b1b;border:1px solid rgba(0,0,0,.10);}
    main{max-width:980px;margin:0 auto;padding:22px 14px;}
    .card{margin-top:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);border-radius:14px;padding:16px;}
    .muted{opacity:.75}
  </style>
</head>
<body>
  <header class="topbar">
    <div class="brand"><span class="logo">A</span> Morphopolis</div>
    <a class="btn btn-yellow" href="index.html">Back to Floor Plan Review</a>
  </header>

  <main>
    <h1 style="margin:0 0 8px;font-size:20px;">${title}</h1>
    <p class="muted" style="margin:0 0 12px;">This page is generated to make every button/link on the main UI open a real destination.</p>
    <div class="card">
      <p style="margin:0 0 12px;">Replace this content with your real screen.</p>
      <a class="btn" href="index.html">Return to Review</a>
    </div>
  </main>
</body>
</html>`;
}

for (const file of pages){
  if (fs.existsSync(file)) continue; // don't overwrite your real pages
  fs.writeFileSync(file, pageHtml(niceTitle(file)), "utf8");
}

console.log("Done. Placeholder pages created (only missing ones).");