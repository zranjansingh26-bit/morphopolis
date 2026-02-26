(async () => {
  // Order of pages in your product flow (edit as you want)
  const ORDER = [
    "/project/home.html",
    "/project/index.html",
    "/project/plan-detail.html",
    "/project/modify-2d.html",
    "/project/regenerate-2d.html",
    "/project/variation-a.html",
    "/project/variation-b.html",
    "/project/variation-c.html",
    "/project/generating.html",
    "/project/generate-3d-model.html",
    "/project/viewer.html",
    "/project/support.html",
    "/project/account-settings.html"
  ];

  async function include(selector, url){
    const el = document.querySelector(selector);
    if (!el) return null;
    const res = await fetch(url, { cache: "no-cache" });
    el.innerHTML = await res.text();
    return el;
  }

  // inject pager
  const host = await include("#pagerSlot", "/project/components/pager.html");
  if (!host) return;

  const prevBtn = document.getElementById("prevPage");
  const nextBtn = document.getElementById("nextPage");

  // normalize path
  const path = (location.pathname || "").replace(/\/+$/, "");
  const idx = ORDER.indexOf(path);

  // If page is not in ORDER, disable both
  if (idx === -1) {
    prevBtn.href = "#";
    nextBtn.href = "#";
    prevBtn.classList.add("is-disabled");
    nextBtn.classList.add("is-disabled");
    return;
  }

  const prev = ORDER[idx - 1] || null;
  const next = ORDER[idx + 1] || null;

  if (prev) prevBtn.href = prev;
  else {
    prevBtn.href = "#";
    prevBtn.classList.add("is-disabled");
  }

  if (next) nextBtn.href = next;
  else {
    nextBtn.href = "#";
    nextBtn.classList.add("is-disabled");
  }
})();