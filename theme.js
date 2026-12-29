(() => {
  const root = document.documentElement;
  const selector = document.querySelector('.appearance select');
  selector.value = root.dataset.theme || 'system';
  selector.addEventListener('change', () => {
    root.dataset.theme = selector.value;
    try { localStorage.setItem('compi-appearance', selector.value); } catch { /* Storage is optional. */ }
  });
  root.classList.add('enhanced');
})();
