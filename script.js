/* ============================================================
   个人引导页交互
   - 深浅主题切换（基于 mdui.setTheme）
   - 滚动入场动画
   - 导航高亮
   - 复制邮箱
   - 年份更新
   ============================================================ */

// 仅在 JS 可用时启用入场动画，避免无脚本环境下内容不可见
document.documentElement.classList.add('js');

const THEME_KEY = 'personal-page-theme';
const mduiApi = window.mdui;

/* -------------------- 主题切换 -------------------- */

const themeToggle = document.getElementById('theme-toggle');

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (error) {
    // 隐私模式下 localStorage 可能不可用，回退到系统偏好
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  if (mduiApi && typeof mduiApi.setTheme === 'function') {
    mduiApi.setTheme(theme);
  } else {
    // 降级：直接操作 html 上的主题类
    document.documentElement.classList.remove(
      'mdui-theme-auto',
      'mdui-theme-light',
      'mdui-theme-dark'
    );
    document.documentElement.classList.add(`mdui-theme-${theme}`);
  }

  if (themeToggle) {
    const nextIcon = theme === 'dark' ? 'light_mode' : 'dark_mode';
    themeToggle.setAttribute('icon', nextIcon);
    themeToggle.setAttribute('aria-label', theme === 'dark' ? '切换到浅色模式' : '切换到深色模式');
    themeToggle.setAttribute('title', theme === 'dark' ? '切换到浅色模式' : '切换到深色模式');
  }
}

let currentTheme = getInitialTheme();
applyTheme(currentTheme);

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(currentTheme);
    try {
      localStorage.setItem(THEME_KEY, currentTheme);
    } catch (error) {
      // 忽略存储失败
    }
  });
}

/* -------------------- 头像图片支持 -------------------- */

// 在 index.html 中通过 data-avatar-src 为任意 mdui-avatar 配置图片地址；
// 地址为空时保持原有文字 / 图标回退；图片不可用时同样回退，不出现破图。
const avatarElements = Array.from(document.querySelectorAll('mdui-avatar[data-avatar-src]'));

avatarElements.forEach((avatar) => {
  const src = (avatar.getAttribute('data-avatar-src') || '').trim();
  if (!src) return;

  // 先离屏预检，确认图片可加载后再写入 src
  const probe = new Image();
  probe.decoding = 'async';
  probe.onload = () => {
    avatar.setAttribute('src', src);
    // 图标型头像启用图片时移除 icon，避免图标与图片同时渲染
    if (avatar.hasAttribute('icon')) {
      avatar.removeAttribute('icon');
    }
  };
  probe.onerror = () => {
    // 加载失败：保留原有文字 / 图标回退
  };
  probe.src = src;
});

/* -------------------- 滚动入场动画 -------------------- */

const revealTargets = Array.from(document.querySelectorAll('[data-reveal]'));

// 同一容器内的元素依次出现，形成轻微错落感
revealTargets.forEach((element) => {
  const siblings = Array.from(element.parentElement.children).filter(
    (child) => child.hasAttribute('data-reveal')
  );
  const index = siblings.indexOf(element);
  element.style.setProperty('--reveal-delay', `${Math.max(0, index) * 70}ms`);
});

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  revealTargets.forEach((element) => revealObserver.observe(element));
} else {
  revealTargets.forEach((element) => element.classList.add('is-visible'));
}

/* -------------------- 导航高亮 -------------------- */

const sectionIds = ['about', 'skills', 'projects', 'contact'];
const navButtons = Array.from(document.querySelectorAll('.top-nav mdui-button'));

if ('IntersectionObserver' in window && navButtons.length) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navButtons.forEach((button) => {
          button.classList.toggle('is-active', button.getAttribute('href') === `#${entry.target.id}`);
        });
      });
    },
    { rootMargin: '-30% 0px -60% 0px' }
  );

  sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean)
    .forEach((section) => sectionObserver.observe(section));
}

/* -------------------- 复制邮箱 -------------------- */

function showToast(message) {
  if (mduiApi && typeof mduiApi.snackbar === 'function') {
    try {
      mduiApi.snackbar({ message });
      return;
    } catch (error) {
      // 全局 API 不可用时，回退到简易提示
    }
  }

  const toast = document.createElement('div');
  toast.textContent = message;
  toast.style.cssText =
    'position:fixed;left:50%;bottom:2rem;transform:translateX(-50%);' +
    'padding:0.75rem 1.25rem;border-radius:8px;z-index:9999;' +
    'background:rgb(var(--mdui-color-inverse-surface));' +
    'color:rgb(var(--mdui-color-inverse-on-surface));' +
    'box-shadow:var(--mdui-elevation-level3);';
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2500);
}

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }

  // 本地 file:// 环境下的降级方案
  return new Promise((resolve, reject) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.cssText = 'position:fixed;opacity:0;';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const ok = document.execCommand('copy');
      ok ? resolve() : reject(new Error('copy failed'));
    } catch (error) {
      reject(error);
    } finally {
      textarea.remove();
    }
  });
}

const copyEmailButton = document.getElementById('copy-email');
if (copyEmailButton) {
  copyEmailButton.addEventListener('click', async () => {
    try {
      await copyText('hello@example.com');
      showToast('邮箱已复制到剪贴板');
    } catch (error) {
      showToast('复制失败，请手动选择邮箱地址');
    }
  });
}

/* -------------------- 年份更新 -------------------- */

const yearElement = document.getElementById('year');
if (yearElement) {
  yearElement.textContent = String(new Date().getFullYear());
}
