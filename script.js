import '@material/web/all.js';
import { styles as typeScaleStyles } from '@material/web/typography/md-typescale-styles.js';

document.adoptedStyleSheets.push(typeScaleStyles.styleSheet);

const root = document.documentElement;
const themeToggle = document.querySelector('#theme-toggle');
const themeIcon = document.querySelector('#theme-icon');
const year = document.querySelector('#year');
const toast = document.querySelector('#toast');

const savedTheme = localStorage.getItem('salunar-theme');
const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
let currentTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');

function applyTheme(theme) {
  currentTheme = theme;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  themeIcon.textContent = theme === 'dark' ? 'light_mode' : 'dark_mode';
  themeToggle.setAttribute('aria-label', theme === 'dark' ? '切换到浅色模式' : '切换到深色模式');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#141319' : '#f7f6fc');
}

applyTheme(currentTheme);
themeToggle.addEventListener('click', () => {
  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('salunar-theme', nextTheme);
  applyTheme(nextTheme);
});

year.textContent = new Date().getFullYear();

// Follow system appearance until the visitor explicitly chooses a theme.
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
  if (!localStorage.getItem('salunar-theme')) applyTheme(event.matches ? 'dark' : 'light');
});

// Smoothly reveal sections as they enter the viewport.
const revealTargets = document.querySelectorAll('.section, .hero-copy, .hero-art');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  revealTargets.forEach((element) => observer.observe(element));
}

// Profile-specific destinations are intentionally left as editable placeholders.
document.querySelectorAll('[data-placeholder-link]').forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    toast.textContent = `请在 index.html 中填写${link.dataset.placeholderLink}。`;
    toast.classList.add('show');
    window.setTimeout(() => toast.classList.remove('show'), 2400);
  });
});
