const root = document.querySelector('#portfolio');
const tabs = [...document.querySelectorAll('[data-theme-choice]')];
const dialog = document.querySelector('.image-dialog');
const dialogImage = dialog.querySelector('img');
const dialogCaption = dialog.querySelector('p');
const compareBar = document.querySelector('.compare-bar');
let observedHeader = null;
let navigationLinks = [];
let anchorOffset = 175;
let scrollFrame = 0;

function updateNavigation() {
  let current = navigationLinks[0];
  let nearestTop = -Infinity;
  for (const item of navigationLinks) {
    const top = item.section.getBoundingClientRect().top;
    if (top <= anchorOffset + 4 && top > nearestTop) {
      current = item;
      nearestTop = top;
    }
  }
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    current = navigationLinks.find((item) => item.section.id === 'contact') || current;
  }
  for (const item of navigationLinks) {
    if (item === current) item.link.setAttribute('aria-current', 'location');
    else item.link.removeAttribute('aria-current');
  }
}

function refreshLayout() {
  if (!observedHeader) return;
  const compareHeight = Math.ceil(compareBar.getBoundingClientRect().height);
  anchorOffset = compareHeight + Math.ceil(observedHeader.getBoundingClientRect().height) + 22;
  document.documentElement.style.setProperty('--compare-height', `${compareHeight}px`);
  document.documentElement.style.setProperty('--anchor-offset', `${anchorOffset}px`);
  updateNavigation();
}

const layoutObserver = new ResizeObserver(refreshLayout);
layoutObserver.observe(compareBar);
window.addEventListener('resize', refreshLayout, {passive: true});
window.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    updateNavigation();
  });
}, {passive: true});
document.fonts.ready.then(refreshLayout);

function setTheme(theme, {remember = true, keepAnchor = false} = {}) {
  const template = document.querySelector(`#${theme}-template`);
  if (!template) return;
  document.body.dataset.theme = theme;
  root.replaceChildren(template.content.cloneNode(true));
  if (observedHeader) layoutObserver.unobserve(observedHeader);
  observedHeader = root.querySelector('[data-site-header]');
  navigationLinks = [...root.querySelectorAll('[data-section-link]')].map((link) => ({
    link, section: root.querySelector(link.getAttribute('href'))
  })).filter((item) => item.section);
  layoutObserver.observe(observedHeader);
  refreshLayout();
  root.setAttribute('aria-labelledby', `tab-${theme}`);
  tabs.forEach((tab) => {
    const selected = tab.dataset.themeChoice === theme;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  if (remember) {
    try { localStorage.setItem('portfolio-theme', theme); } catch {}
  }
  const url = new URL(location.href);
  url.searchParams.set('view', theme);
  if (!keepAnchor || ['#rowan', '#plenary'].includes(url.hash)) url.hash = '';
  try { history.replaceState(null, '', url); } catch {}
  if (keepAnchor && url.hash) {
    document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView({behavior: 'instant'});
  } else {
    window.scrollTo({top: 0, behavior: 'instant'});
  }
  updateNavigation();
}

tabs.forEach((tab) => tab.addEventListener('click', () => setTheme(tab.dataset.themeChoice)));
document.querySelector('.theme-switch').addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const current = tabs.indexOf(document.activeElement);
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
    : (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
  tabs[index].focus();
  setTheme(tabs[index].dataset.themeChoice);
});
root.addEventListener('click', (event) => {
  const button = event.target.closest('[data-lightbox]');
  if (!button) return;
  dialogImage.src = button.dataset.lightbox;
  dialogImage.alt = button.querySelector('img')?.alt || button.dataset.caption || '';
  dialogCaption.textContent = button.dataset.caption || '';
  dialog.showModal();
});

dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  const bounds = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right
    || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
});
dialog.addEventListener('close', () => {
  dialogImage.removeAttribute('src');
  dialogImage.alt = '';
  dialogCaption.textContent = '';
});

let savedTheme = null;
try { savedTheme = localStorage.getItem('portfolio-theme'); } catch {}
const requestedTheme = new URLSearchParams(location.search).get('view') || location.hash.slice(1);
setTheme(['rowan', 'plenary'].includes(requestedTheme) ? requestedTheme : ['rowan', 'plenary'].includes(savedTheme) ? savedTheme : 'rowan', {remember: false, keepAnchor: true});
