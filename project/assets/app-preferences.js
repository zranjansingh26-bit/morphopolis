(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const reduce = localStorage.getItem('reduceMotion') === 'true';
    document.body.classList.toggle('reduce-motion', reduce);
  });
})();