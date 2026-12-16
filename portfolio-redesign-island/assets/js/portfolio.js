(() => {
  const root = document.documentElement;
  const theme = document.querySelector('.theme');
  function updateLabel() {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    theme.setAttribute('aria-label', 'Switch to ' + next + ' mode');
  }
  updateLabel();
  theme.addEventListener('click', updateLabel);

  const menu = document.querySelector('.nav');
  const toggle = document.querySelector('.nav-toggle');
  if (menu) {
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.dataset.open === 'true') {
        toggle.click();
        toggle.focus();
      }
    });
    document.addEventListener('click', e => {
      if (menu.dataset.open === 'true' && !e.target.closest('.masthead')) toggle.click();
    });
  }
})();
