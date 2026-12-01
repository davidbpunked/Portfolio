(function () {
  // === 1. DARKMODE-LOGIK (Immer Darkmode als Standard-Startmodus) ===
  const root = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');
  const savedTheme = localStorage.getItem('portfolio-theme');

  // Immer im Darkmode starten, sofern der Besucher nicht manuell auf 'light' gewechselt hat
  const initialTheme = savedTheme || 'dark';

  function applyTheme(theme) {
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
      if (themeBtn) {
        themeBtn.textContent = '☀';
        themeBtn.setAttribute('aria-label', 'Zum hellen Design wechseln');
        themeBtn.setAttribute('title', 'Helles Design aktivieren');
      }
    } else {
      root.removeAttribute('data-theme');
      if (themeBtn) {
        themeBtn.textContent = '🌙';
        themeBtn.setAttribute('aria-label', 'Zum dunklen Design wechseln');
        themeBtn.setAttribute('title', 'Darkmode aktivieren');
      }
    }
  }

  applyTheme(initialTheme);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem('portfolio-theme', next);
      applyTheme(next);
    });
  }

  // === 2. MOBILES HAMBURGER-MENÜ ===
  const toggleBtn = document.getElementById('menuToggle');
  const navMenu = document.getElementById('navMenu');

  if (toggleBtn && navMenu) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('is-open');
      toggleBtn.classList.toggle('is-active');
      toggleBtn.setAttribute('aria-expanded', isOpen);
    });
  }
})();