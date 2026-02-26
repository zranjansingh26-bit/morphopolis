(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const toast = (m) => (window.appToast ? window.appToast(m) : console.log(m));

    const importBtn = document.getElementById('importBtn');
    const importFile = document.getElementById('importFile');
    const planImg = document.getElementById('planImg');

    if (!importBtn || !importFile || !planImg) {
      console.error('IMPORT not wired:', { importBtn, importFile, planImg });
      return;
    }

    // Capture-phase click so nothing else can block it
    importBtn.addEventListener('click', (e) => {
      // stop other click interceptors (if any)
      e.preventDefault();
      e.stopImmediatePropagation();

      // allow selecting same file again
      importFile.value = '';
      importFile.click();
      toast('Select a floorplan image…');
    }, true);

    importFile.addEventListener('change', () => {
      const file = importFile.files && importFile.files[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        toast('Please select an image file');
        return;
      }

      const url = URL.createObjectURL(file);

      // Set main floorplan
      planImg.src = url;

      // Set variation thumbs to same image (optional but requested)
      document.querySelectorAll('.var-thumb').forEach(img => img.src = url);

      // Save last filename (demo persistence)
      localStorage.setItem('lastImportedFloorplanName', file.name);

      toast('Imported: ' + file.name);
    });
  });
})();